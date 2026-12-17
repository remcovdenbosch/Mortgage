# Our House

A small home-screen web app that tracks a mortgage and home ownership over time.

- All data stays on the phone, encrypted (AES-GCM) with a key derived from your 6-digit code. Nothing is sent anywhere; the page makes no network requests besides loading itself.
- Works offline after the first visit.
- Advances by itself each month, assuming every instalment is paid on the last day of the month.
- Sliders for yearly house value growth and for the variable rate after each revision.
- Backup: an encrypted .json file you save to iCloud Drive or Files and can restore later.

This repository holds only the app code. Loan details are imported on the phone from a setup file that is not stored here.

## Install on iPhone
1. Open the GitHub Pages address in Safari.
2. Share button → Add to Home Screen.
3. Open it from the Home Screen, choose a code, import your setup file.
