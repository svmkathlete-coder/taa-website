// firebase-init.js - Master Cloud, Storage & Communication Hub

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-auth.js";
import { getStorage } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-storage.js";
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-app-check.js";

// NEW TAA-Portal-v3 Configuration
const firebaseConfig = {
  apiKey: "AIzaSyAfCxCbBdEXGZYWpmDN-8Q7-LxyrWJqqZE",
  authDomain: "taa-portal-v3.firebaseapp.com",
  projectId: "taa-portal-v3",
  storageBucket: "taa-portal-v3.firebasestorage.app",
  messagingSenderId: "50340039911",
  appId: "1:50340039911:web:e3a7667105605042136642"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// App Check: each request carries a short-lived token that Google issues only to this website (Google Cloud Fraud
// Defense, score based, no puzzle shown to visitors). Once "Enforce" is switched on in the Firebase console, scripts
// and copies of the site that are not ours are refused by the database. The site key is public by design.
// A failure here must never stop the site, so it is wrapped; until Enforce is on, nothing depends on it.
try {
    initializeAppCheck(app, {
        provider: new ReCaptchaEnterpriseProvider("6LeoXj4uAAAAANLi7p0356pzcJHMeamRntRYiGvH"),
        isTokenAutoRefreshEnabled: true
    });
} catch (e) { console.warn("App Check not started:", e && e.message); }
const db = getFirestore(app);
const auth = getAuth(app);
const storage = getStorage(app);

// --- EmailJS Setup ---
// EmailJS is served from our own site (vendor/), not a third-party CDN, so a change or compromise
// there cannot touch our visitors. The library is a plain script that defines a global `emailjs`, so it is
// loaded as a script (importing it as a module gives an empty object). Callers keep using
// window.emailjs.send(...) exactly as before; the call waits until the library has loaded.
const emailjsReady = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = new URL('./vendor/emailjs-4.4.1.min.js', import.meta.url).href;
    s.onload = () => {
        const lib = window.__emailjsLib || window.emailjs;
        resolve(lib);
    };
    s.onerror = () => reject(new Error('Email library could not be loaded'));
    document.head.appendChild(s);
});
const emailjs = {
    init: (key) => emailjsReady.then(lib => lib.init(key)),
    send: (...args) => emailjsReady.then(lib => lib.send(...args))
};
emailjs.init("X5jGzmGAoZ_0pnws8").catch(() => {});

// Global Exposure for use across all portal pages
window.db = db;
window.auth = auth;
window.storage = storage;
window.emailjs = emailjs;

// Exposed so Admin pages can spin up a *second*, throwaway Firebase App
// instance when they need to create another person's Auth account without
// hijacking the admin's own signed-in session (see taa-admin.html).
window.firebaseConfig = firebaseConfig;

// Restored your specific EmailJS Keys
window.EMAIL_SERVICE_ID = "service_ah6bf6m";
window.EMAIL_TEMPLATE_ID = "template_j1rld3s";

// The few important e-mails to PEOPLE (approved, account created, birth certificate rejected) go through the TAA mail
// relay: a Firebase Cloud Function (functions/index.js). It checks the caller's sign-in and takes the recipient from the
// database, so the website cannot make it mail anyone else. Until a link is set, no mail is sent.
window.TAA_MAIL_URL = "https://asia-south1-taa-portal-v3.cloudfunctions.net/taaMail";
window.taaMail = async function (kind, extra) {
    try {
        if (!window.TAA_MAIL_URL || !window.auth || !window.auth.currentUser) return false;
        const idToken = await window.auth.currentUser.getIdToken();
        const res = await fetch(window.TAA_MAIL_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },   // plain text keeps this a simple request (no preflight)
            body: JSON.stringify(Object.assign({ kind: kind, idToken: idToken }, extra || {}))
        });
        const out = await res.json();
        if (!out.ok) console.warn('Mail not sent:', out.error);
        return !!out.ok;
    } catch (e) { console.warn('Mail not sent:', e && e.message); return false; }
};

console.log("🔥 TAA Portal v3: Cloud Database, Storage & Email Engine Online!");