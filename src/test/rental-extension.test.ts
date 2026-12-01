import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';

type HistoryEntry = { month: number; amount: number };
type Payment = {
  id: string;
  rentalId: string;
  date: string;
  amount: number;
  rentalAmount: number;
  method: string;
  periodFrom: string;
  periodDue: string;
};
type Rental = { id: string; startDate: string; monthly: number; monthlyHistory: HistoryEntry[]; equipmentId?: string; status?: string };
type FormFields = Record<string, string>;
type FormLike = { values: FormFields };
type Cycle = { months: number };
type ReceivedPeriod = { from: string; due: string; amount: number };
type PaymentTarget = { cycle: { from: string; due: string; months: number }; month: number; isCurrent: boolean; due: number };
type NextPeriodStatus = { balance: number; label: string; cls: string };
type Runtime = {
  monthlyForCycle?: (r: Rental, month: number) => number;
  rentalPaymentTarget?: (r: Rental) => PaymentTarget;
  cycleAmount?: (r: Rental, cycle: Cycle & { from: string; due: string }) => number;
  rentalMonthForPeriod?: (r: Rental, from: string, due: string) => number | null;
  rentalPaymentsForHistory?: (r: Rental) => Payment[];
  rentalReceivedByMonth?: (r: Rental) => ReceivedPeriod[];
  nextPeriodStatus?: (r: Rental, current: Cycle) => NextPeriodStatus | null;
  updateExtensionDue?: (form: DueForm, source: string) => void;
  recordPayment?: (event: { preventDefault: () => void; target: FormLike }, id: string) => void;
  checkin?: (event: { preventDefault: () => void; target: FormLike }, id: string) => void;
  saveRentalPayment?: (event: { preventDefault: () => void; target: FormLike }, rentalId: string, paymentId: string) => void;
  deleteRentalPayment?: (rentalId: string, paymentId: string) => void;
};
type DueForm = {
  dataset: { existingPaid: string };
  querySelector: (selector: string) => { value: string } | null;
};

function rentalApp() {
  const source = readFileSync('public/app/trackers.js', 'utf8');
  const bundle = JSON.parse(source.slice(source.indexOf('{')).trim().replace(/;$/, '')) as {
    rental: { app: string };
  };
  return bundle.rental.app;
}

function functionSource(source: string, name: string) {
  const start = source.indexOf(`function ${name}(`);
  const end = source.indexOf('\nfunction ', start + 1);
  if (start < 0 || end < 0) throw new Error(`Could not extract ${name}`);
  return source.slice(start, end);
}

function testPeriodFor(start: string, monthsElapsed: number) {
  const addMonth = (offset: number) => {
    const date = new Date(`${start}T00:00:00Z`);
    const day = date.getUTCDate();
    date.setUTCDate(1);
    date.setUTCMonth(date.getUTCMonth() + offset);
    const lastDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
    date.setUTCDate(Math.min(day, lastDay));
    return date.toISOString().slice(0, 10);
  };
  const from = addMonth(monthsElapsed);
  const dueDate = new Date(`${addMonth(monthsElapsed + 1)}T00:00:00Z`);
  dueDate.setUTCDate(dueDate.getUTCDate() - 1);
  return { from, due: dueDate.toISOString().slice(0, 10) };
}

function harness(initialPayments: Payment[] = [], confirmValue = true, currentMonths = 1, startDate = '2026-10-01') {
  const app = rentalApp();
  const rental: Rental = {
    id: 'r1',
    startDate,
    equipmentId: 'e1',
    status: 'active',
    monthly: 1000,
    monthlyHistory: [{ month: 1, amount: 1000 }],
  };
  const state = { rentals: [rental], payments: initialPayments };
  let saveCount = 0;
  let confirmationCount = 0;
  let openedRental = '';
  const testEquipment = { status: 'rented' };
  const context = {
    state,
    FormData: class {
      private readonly values: FormFields;
      constructor(form: FormLike) {
        this.values = form.values;
      }
      get(name: string) {
        return this.values[name] ?? null;
      }
    },
    currentCycle: (r: Rental) => ({
      ...testPeriodFor(r.startDate, currentMonths - 1),
      months: currentMonths,
    }),
    periodFor: (start: string, monthsElapsed: number) => testPeriodFor(start, monthsElapsed),
    currentStatus: () => ({ due: 0 }),
    cycleAt: () => ({ months: currentMonths }),
    equipment: () => testEquipment,
    rentalPaid: (r: Rental) => state.payments.filter(payment => payment.rentalId === r.id).reduce((sum, payment) => sum + Number(payment.amount || 0), 0),
    money: (amount: number) => `₹${amount}`,
    fmt: (value: string) => value || '-',
    confirm: () => {
      confirmationCount += 1;
      return confirmValue;
    },
    alert: () => undefined,
    save: () => {
      saveCount += 1;
    },
    closeModal: () => undefined,
    render: () => undefined,
    openRental: (id: string) => {
      openedRental = id;
    },
  };
  const extracted = [
    functionSource(app, 'monthlyForCycle'),
    functionSource(app, 'cycleAmount'),
    functionSource(app, 'rentalPaymentTarget'),
    functionSource(app, 'rentalMonthForPeriod'),
    functionSource(app, 'paymentRentalAmount'),
    functionSource(app, 'rentalPaymentsForHistory'),
    functionSource(app, 'rentalReceivedByMonth'),
    functionSource(app, 'rentalPaidForCycle'),
    functionSource(app, 'nextPeriodStatus'),
    functionSource(app, 'updateExtensionDue'),
    functionSource(app, 'saveRentalPayment'),
    functionSource(app, 'deleteRentalPayment'),
    functionSource(app, 'recordPayment'),
    functionSource(app, 'checkin'),
  ].join('\n');
  runInNewContext(extracted, context);
  const runtime = context as Runtime;
  return {
    state,
    runtime,
    submit(values: FormFields) {
      const event = { preventDefault: () => undefined, target: { values } };
      runtime.recordPayment?.(event, 'r1');
    },
    checkIn(values: FormFields) {
      const event = { preventDefault: () => undefined, target: { values } };
      runtime.checkin?.(event, 'r1');
    },
    edit(paymentId: string, values: FormFields) {
      const event = { preventDefault: () => undefined, target: { values } };
      runtime.saveRentalPayment?.(event, 'r1', paymentId);
    },
    remove(paymentId: string) {
      runtime.deleteRentalPayment?.('r1', paymentId);
    },
    get saveCount() {
      return saveCount;
    },
    get confirmationCount() {
      return confirmationCount;
    },
    get openedRental() {
      return openedRental;
    },
  };
}

const freshPayment = (amount: number, rentalAmount: number): Payment => ({
  id: 'p1',
  rentalId: 'r1',
  date: '2026-11-01',
  amount,
  rentalAmount,
  method: 'Cash',
  periodFrom: '2026-11-01',
  periodDue: '2026-11-30',
});

const checkoutPayment = (start = '2026-10-01', amount = 1000, rentalAmount = 1000): Payment => {
  const period = testPeriodFor(start, 0);
  return {
    id: 'checkout',
    rentalId: 'r1',
    date: start,
    amount,
    rentalAmount,
    method: 'Cash',
    periodFrom: period.from,
    periodDue: period.due,
  };
};

function skippedPeriodScenario() {
  const checkout = checkoutPayment('2026-10-27', 8000, 4000);
  const futurePayment: Payment = {
    id: 'future',
    rentalId: 'r1',
    date: '2026-12-01',
    amount: 8000,
    rentalAmount: 4000,
    method: 'Cash',
    periodFrom: '2026-12-27',
    periodDue: '2027-01-26',
  };
  const app = harness([checkout, futurePayment], true, 2, '2026-10-27');
  const rental = app.state.rentals[0];
  if (!rental) throw new Error('Expected the test rental');
  rental.monthly = 4000;
  rental.monthlyHistory[0] = { month: 1, amount: 4000 };
  rental.monthlyHistory.push({ month: 3, amount: 4000 });
  return { app, checkout, futurePayment };
}

const paymentForm = (amount: number, due: number): FormFields => ({
  date: '2026-11-01',
  nextMonthly: '1000',
  amount: String(amount),
  due: String(due),
  method: 'Cash',
});

describe('rental extension periods and balances', () => {
  it('records a partial next-period payment with the matching due balance', () => {
    const app = harness([checkoutPayment()]);
    app.submit(paymentForm(700, 300));

    expect(app.state.payments).toHaveLength(2);
    expect(app.state.payments[1]?.periodFrom).toBe('2026-11-01');
    expect(app.state.payments[1]?.amount).toBe(700);
    expect(app.state.rentals[0]?.monthlyHistory).toEqual([
      { month: 1, amount: 1000 },
      { month: 2, amount: 1000 },
    ]);
  });

  it('asks before another entry for a period and leaves data unchanged when cancelled', () => {
    const app = harness([checkoutPayment(), freshPayment(400, 400)], false, 2);
    app.state.rentals[0]?.monthlyHistory.push({ month: 2, amount: 1000 });
    app.submit(paymentForm(300, 300));

    expect(app.confirmationCount).toBe(1);
    expect(app.saveCount).toBe(0);
    expect(app.state.payments).toHaveLength(2);
    expect(app.state.rentals[0]?.monthlyHistory).toHaveLength(2);
  });

  it('allows a confirmed additional payment without adding another rental month', () => {
    const app = harness([checkoutPayment(), freshPayment(400, 400)], true, 2);
    app.state.rentals[0]?.monthlyHistory.push({ month: 2, amount: 1000 });
    app.submit(paymentForm(300, 300));

    expect(app.confirmationCount).toBe(1);
    expect(app.state.payments).toHaveLength(3);
    expect(app.state.rentals[0]?.monthlyHistory).toHaveLength(2);
    expect(app.state.rentals[0]?.monthlyHistory.filter(entry => entry.month === 2)).toHaveLength(1);
    expect(app.state.rentals).toHaveLength(1);
    expect(app.state.payments[2]?.rentalAmount).toBe(300);
  });

  it('records the unpaid November 27–December 26 period before an existing December 27–January 26 payment', () => {
    const { app } = skippedPeriodScenario();
    app.submit({ date: '2026-12-01', nextMonthly: '4000', amount: '4000', due: '0', method: 'Cash' });

    expect(app.state.payments[2]).toMatchObject({
      periodFrom: '2026-11-27',
      periodDue: '2026-12-26',
    });
  });

  it('keeps the entered ₹4,000 receipt unchanged and preserves the existing ₹8,000 later payment', () => {
    const { app, checkout, futurePayment } = skippedPeriodScenario();
    app.submit({ date: '2026-12-01', nextMonthly: '4000', amount: '4000', due: '0', method: 'Cash' });

    expect(app.state.payments[0]).toEqual(checkout);
    expect(app.state.payments[1]).toEqual(futurePayment);
    expect(app.state.payments[2]?.amount).toBe(4000);
  });

  it('records a check-in payment against the earliest unpaid cycle instead of a later saved period', () => {
    const { app } = skippedPeriodScenario();
    app.checkIn({ date: '2026-12-01', amount: '4000', method: 'Cash', condition: 'Excellent', notes: '' });

    expect(app.state.payments[2]).toMatchObject({
      amount: 4000,
      periodFrom: '2026-11-27',
      periodDue: '2026-12-26',
    });
  });

  it('shows the remaining next-period balance and switches to paid when it is covered', () => {
    const app = harness([checkoutPayment()]);
    app.submit(paymentForm(700, 300));
    expect(app.runtime.nextPeriodStatus?.(app.state.rentals[0] as Rental, { months: 1 })).toMatchObject({
      balance: 300,
      label: 'DUE',
    });

    app.submit(paymentForm(300, 0));
    expect(app.runtime.nextPeriodStatus?.(app.state.rentals[0] as Rental, { months: 1 })).toMatchObject({
      balance: 0,
      label: 'PAID',
    });
  });

  it('uses the latest saved rate when legacy data has repeated month entries', () => {
    const app = harness();
    app.state.rentals[0]?.monthlyHistory.push(
      { month: 2, amount: 800 },
      { month: 2, amount: 1000 },
    );

    expect(app.runtime.monthlyForCycle?.(app.state.rentals[0] as Rental, 2)).toBe(1000);
  });

  it('maps a saved payment period to its rental month', () => {
    const app = harness();

    expect(app.runtime.rentalMonthForPeriod?.(app.state.rentals[0] as Rental, '2026-11-01', '2026-11-30')).toBe(2);
    expect(app.runtime.rentalMonthForPeriod?.(app.state.rentals[0] as Rental, '2026-12-01', '2026-12-31')).toBe(3);
  });

  it('shows rent received by month and keeps the original rental period first in history', () => {
    const first = { ...freshPayment(4000, 4000), id: 'first', date: '2026-10-01', periodFrom: '2026-10-01', periodDue: '2026-10-31' };
    const secondFirstPeriodPayment = { ...freshPayment(1000, 900), id: 'first-extra', date: '2026-10-12', periodFrom: '2026-10-01', periodDue: '2026-10-31' };
    const extension = { ...freshPayment(6000, 5500), id: 'extension', date: '2026-11-01', periodFrom: '2026-11-01', periodDue: '2026-11-30' };
    const app = harness([extension, secondFirstPeriodPayment, first]);
    const rental = app.state.rentals[0];
    if (!rental) throw new Error('Expected the test rental');

    expect(app.runtime.rentalReceivedByMonth?.(rental)).toEqual([
      { from: '2026-10-01', due: '2026-10-31', amount: 4900 },
      { from: '2026-11-01', due: '2026-11-30', amount: 5500 },
    ]);
    expect(app.runtime.rentalPaymentsForHistory?.(rental).map(payment => payment.id)).toEqual([
      'first', 'first-extra', 'extension',
    ]);
  });

  it('lets the due entry calculate the remaining amount received', () => {
    const app = harness();
    const fields: Record<string, { value: string }> = {
      nextMonthly: { value: '1000' },
      amount: { value: '0' },
      due: { value: '600' },
    };
    const form: DueForm = {
      dataset: { existingPaid: '400' },
      querySelector: selector => {
        const match = selector.match(/name="([^"]+)"/);
        return match?.[1] ? fields[match[1]] ?? null : null;
      },
    };
    app.runtime.updateExtensionDue?.(form, 'due');

    expect(fields['amount']?.value).toBe('0');
    expect(fields['due']?.value).toBe('600');
  });

  it('updates a saved period payment and its monthly rate while recalculating the balance', () => {
    const app = harness([freshPayment(400, 400)]);
    app.edit('p1', {
      date: '2026-11-02',
      nextMonthly: '1200',
      amount: '700',
      due: '500',
      method: 'Online',
    });

    expect(app.state.payments[0]).toMatchObject({
      date: '2026-11-02',
      amount: 700,
      rentalAmount: 700,
      method: 'Online',
    });
    expect(app.state.rentals[0]?.monthly).toBe(1200);
    expect(app.state.rentals[0]?.monthlyHistory).toEqual([
      { month: 1, amount: 1000 },
      { month: 2, amount: 1200 },
    ]);
    expect(app.runtime.nextPeriodStatus?.(app.state.rentals[0] as Rental, { months: 1 })).toMatchObject({
      balance: 500,
      label: 'DUE',
    });
    expect(app.saveCount).toBe(1);
    expect(app.openedRental).toBe('r1');
  });

  it('does not save an edited payment when the entered due is incorrect', () => {
    const app = harness([freshPayment(400, 400)]);
    app.edit('p1', paymentForm(700, 299));

    expect(app.state.payments[0]?.amount).toBe(400);
    expect(app.state.rentals[0]?.monthlyHistory).toEqual([{ month: 1, amount: 1000 }]);
    expect(app.saveCount).toBe(0);
  });

  it('keeps other payments in the same period when editing one entry', () => {
    const second = { ...freshPayment(200, 200), id: 'p2' };
    const app = harness([freshPayment(400, 400), second]);
    app.edit('p1', paymentForm(500, 300));

    expect(app.state.payments[0]?.amount).toBe(500);
    expect(app.runtime.nextPeriodStatus?.(app.state.rentals[0] as Rental, { months: 1 })).toMatchObject({
      balance: 300,
      label: 'DUE',
    });
  });

  it('removes the saved extension rate when deleting the only payment for a period', () => {
    const app = harness([freshPayment(500, 500)]);
    const rental = app.state.rentals[0];
    if (!rental) throw new Error('Expected the test rental');
    rental.monthly = 1200;
    rental.monthlyHistory.push({ month: 2, amount: 1200 });

    app.remove('p1');

    expect(app.state.payments).toHaveLength(0);
    expect(rental.monthly).toBe(1000);
    expect(rental.monthlyHistory).toEqual([{ month: 1, amount: 1000 }]);
    expect(app.runtime.nextPeriodStatus?.(rental, { months: 1 })).toBeNull();
    expect(app.saveCount).toBe(1);
    expect(app.openedRental).toBe('r1');
  });

  it('preserves the period rate and remaining balance when another payment remains', () => {
    const second = { ...freshPayment(300, 300), id: 'p2' };
    const app = harness([freshPayment(400, 400), second]);
    const rental = app.state.rentals[0];
    if (!rental) throw new Error('Expected the test rental');
    rental.monthlyHistory.push({ month: 2, amount: 1000 });

    app.remove('p1');

    expect(app.state.payments).toEqual([second]);
    expect(rental.monthlyHistory).toHaveLength(2);
    expect(app.runtime.nextPeriodStatus?.(rental, { months: 1 })).toMatchObject({
      balance: 700,
      label: 'DUE',
    });
  });

  it('keeps the active month rate when deleting its payment', () => {
    const app = harness([freshPayment(400, 400)], true, 2);
    const rental = app.state.rentals[0];
    if (!rental) throw new Error('Expected the test rental');
    rental.monthly = 1200;
    rental.monthlyHistory.push({ month: 2, amount: 1200 });

    app.remove('p1');

    expect(app.state.payments).toHaveLength(0);
    expect(rental.monthly).toBe(1200);
    expect(rental.monthlyHistory).toEqual([{ month: 1, amount: 1000 }]);
    expect(app.runtime.monthlyForCycle?.(rental, 2)).toBe(1200);
  });

  it('leaves payment and extension data unchanged when deletion is cancelled', () => {
    const app = harness([freshPayment(500, 500)], false);
    const rental = app.state.rentals[0];
    if (!rental) throw new Error('Expected the test rental');
    rental.monthlyHistory.push({ month: 2, amount: 1000 });
    const historyBefore = [...rental.monthlyHistory];

    app.remove('p1');

    expect(app.confirmationCount).toBe(1);
    expect(app.saveCount).toBe(0);
    expect(app.state.payments).toHaveLength(1);
    expect(rental.monthlyHistory).toEqual(historyBefore);
  });
});