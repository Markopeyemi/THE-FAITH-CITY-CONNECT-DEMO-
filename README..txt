# Faith City Connect — Demo Prototype

This is a browser-based demonstration prototype for RCCG Faith City Assembly.

## Run the demo
- Open `index.html` in a modern browser, or publish the folder as a static website.
- Internet is needed for the QR-code and camera-scanning libraries loaded from CDNs.
- The demo includes fictional sample members, sessions and attendance records.
- Use the role selector to switch between Administrator, Attendance Officer and Member views.
- Demo changes are saved in the current browser using localStorage. Use **Reset demo** to restore the original sample data.

## Important
- This prototype is not connected to Supabase or any live church database.
- Do not enter real member information.
- The QR scanner requires camera permission and normally works only on HTTPS or localhost.
- Excel/PDF export and QR scanning use third-party CDN libraries.
- For production use, connect an approved backend, add real authentication, server-side access controls, consent/privacy notices, backups and deployment configuration.
