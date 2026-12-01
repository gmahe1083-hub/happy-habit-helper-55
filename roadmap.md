# Roadmap
- [x] Correct rental extension and check-in period selection so unpaid periods are billed before later periods; verify saved amounts match entered amounts.
- [ ] Confirm whether the saved Dec 27–Jan 26 ₹8,000 row is the same transaction entered as ₹4,000 before correcting settled history.
- [x] Update rental details with rent received by month, rent-only totals, current-month value/due, and chronological payment history; remove next-period summary lines.
- [x] Add period-by-period rental payment history with edit/delete controls; verify balances, saved rates, cancellation and repeat payments.
- [x] Fix rental extensions: show next-period due and status, confirm repeat payments, avoid duplicate month entries, and verify with tests and the live form.
- [x] Confirm the reported button-handler TypeScript mismatch is not in this project; `src/lib/utils.ts` only contains the class-name helper.
- [x] Confirm the reported React.onSelect TypeScript error points to missing `src/pages/NotFound.tsx`, outside this app.
- [x] Apply uploaded dashboard/header styling, separate outstanding and rental values, and sold-device price/location displays; verified phone/desktop, notes saving, informational top lines and sale details; 20 tests passed.

- [x] Enable notes in sold-device editing; verified saved notes, contact details and prices refresh immediately and survive reopening

- [x] Merge v33-2, preserving Settings & Backup, cloud backup/restore, automatic shared updates, smooth transitions, and full uncropped logos; verified monthly summaries, return to sale, persistence and isolated two-device sharing

- [x] Merge v31 (manual Amount Due at Checkout override, text SAVE buttons, button styling), preserving Settings & Backup, cloud backup, shared updates, and the full uncropped logo
- [x] Merge v30 (device-card Check Out shortcut, quick-customer ID proofs, card layout tweaks), preserving Settings & Backup, cloud backup, shared updates, and the full uncropped logo

- [x] Merge v29, preserve backups, shared updates and uncropped logos, and verify smooth transitions

- [x] Merge v26, preserving Settings & Backup, cloud backup, automatic shared updates, and full uncropped logos

- [x] Merge v25, preserving Settings & Backup, cloud backup, and full uncropped logos
- [x] Add manual upload with automatic shared updates on other devices, protecting unpublished local entries

- [x] Merge uploaded v24 (after v22, v20), preserving Settings & Backup, shared cloud update/restore, and the full uncropped logo

- [x] Merge uploaded v19 (supersedes v17), preserve Settings & Backup and the full logo, and add Cloud backup (update/restore) in Settings & Backup

- [x] Merge uploaded v15, preserve Settings & Backup, and verify the complete logo, rental check-in, saved records, and unified backup

- [x] Merge uploaded v14, preserve Settings & Backup, and verify the full logo and rental-history navigation

- [x] Merge uploaded v13, preserve Settings & Backup, and verify full-logo sizing and updated reports

- [x] Merge uploaded v12 (supersedes v11), preserve Settings & Backup, and retain the full uncropped logo and padded icons
- [x] Merge uploaded v9 update, preserve Settings & Backup, and fit the full supplied logo in all app icons
- [x] Merge the uploaded v7 final tracker while preserving Settings & Backup, logo, storage, security, and native features
- [x] Setup: Capacitor config + packages (Android Studio & signing keys done on your PC)
- [x] Phase 1: existing app wrapped, runs in preview
- [x] Phase 2: exports -> share sheet, Back button, Maps opener, PDF ID proofs, tap-to-call
- [x] Phase 3: durable storage, migration, unified backup (tap logo)
- [ ] Phase 3 extra: compress ID-proof photos on capture
- [x] Phase 4: PIN app lock + rent reminders (in Settings & Backup)
- [ ] Phase 4 extra: fingerprint unlock (optional)
- [ ] Phase 5: device testing, APK/AAB build, distribution choice (needs your phones/keys)
- [x] Merge v34 (bottom menu, month line) keeping Settings & Backup, cloud sync, full logo
- [x] Merge v35 (floating menu on all screens, Sold button) keeping Settings & Backup, cloud sync, full logo

- [x] Merge v38 receipt artwork and receipt shortcuts, preserving Settings & Backup, cloud backup, shared updates, receipt theme, smooth transitions and full logos (receipt download check still pending)
- [x] Merge v39 (grouped Customers screen, refreshed expenses views), preserving Settings & Backup, cloud backup, shared updates, receipt theme, smooth transitions and full logo; fixed duplicate-function bugs in the upload and the preview's index.html redirect
