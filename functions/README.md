# TAA mail relay (Firebase Cloud Function)

Sends only three e-mails: registration approved, account created by admin, birth certificate rejected.
Registration confirmation and password reset come from Firebase itself (Authentication -> Templates).

- Code: `index.js` (function `taaMail`, plus `drainMailQueue` every hour for mails waiting after the daily limit)
- Sender: no-reply@telanganaathletics.in through Brevo (domain authenticated in Brevo)
- Secret: Brevo API key kept in Google Cloud Secret Manager as `BREVO_KEY` (never in the code)
- Limits: 280 mails a day, 20 requests per person per hour, repeats blocked for some hours
- Region: asia-south1. Logs: Firebase console -> Functions -> Logs
- Deploy: `firebase deploy --only functions --project taa-portal-v3`
