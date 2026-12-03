# TAA mail relay

Sends e-mails to people (approval notices, account notices, welcome note) without letting the website choose the recipient.
See the header of Code.gs for how it stays safe. Nothing is sent until the web-app link is pasted into
`window.TAA_MAIL_URL` in firebase-init.js.

Limits to plan for: a normal Gmail account can send 100 recipients a day through Apps Script (Google Workspace: 1,500).
Firebase's own confirmation e-mail (sent at registration) is separate and allows far more (100,000 a day on the Blaze plan).
