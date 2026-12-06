// auth.js — TAA Portal Shared Authentication Module
//
// Include on every page AFTER firebase-init.js:
//   <script type="module" src="firebase-init.js"></script>
//   <script type="module" src="auth.js"></script>
//
// This is the ONLY place login/logout/session logic should live. Real
// Firebase Authentication (hashed passwords, server-verified sessions) —
// nothing here trusts a URL parameter, localStorage value, or a
// hardcoded password the way the old pages did.

import {
    signInWithEmailAndPassword,
    onAuthStateChanged,
    signOut,
    sendPasswordResetEmail
} from "https://www.gstatic.com/firebasejs/10.8.1/firebase-auth.js";
import { doc, getDoc, getDocs, collection, query, where } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-firestore.js";

const DASHBOARD_BY_ROLE = {
    "Admin": "taa-admin.html",
    "Technical Chairman": "technical-chairman.html",
    "District": "district-dashboard.html",
    "Academy": "district-dashboard.html",
    "Coach": "coach-dashboard.html",
    "Official": "official-dashboard.html",
    "Athlete": "athlete-dashboard.html"
};

function dashboardFor(role) {
    return DASHBOARD_BY_ROLE[role] || "athlete-dashboard.html";
}

// ---- several roles on one account ------------------------------------------------------------------
// `users/{uid}` is the account's first role. Extra roles live in `role_profiles/{uid}_{Role}` (Pending until TAA
// approves). If that collection cannot be read (for example before it is set up), the account simply has its one role.
const ACTIVE_ROLE_KEY = "taa_active_role";
const OK_STATUS = ["Approved", "Verified"];
const ADDABLE_ROLES = ["Coach", "Official"];   // roles the "Add another role" page can add

function rememberRole(role) { try { localStorage.setItem(ACTIVE_ROLE_KEY, role); } catch (_) {} }
function rememberedRole() { try { return localStorage.getItem(ACTIVE_ROLE_KEY) || ""; } catch (_) { return ""; } }

async function loadAddedRoles(uid) {
    try {
        const snap = await getDocs(query(collection(window.db, "role_profiles"), where("uid", "==", uid)));
        return snap.docs.map(d => ({ _roleDocId: d.id, ...d.data() }));
    } catch (e) { return []; }
}

// The roles this person can use right now: the first role plus every approved added role.
function usableRoles(primary, added) {
    return [{ role: primary.role }, ...added.filter(a => OK_STATUS.includes(a.status)).map(a => ({ role: a.role, doc: a }))];
}

// The profile a dashboard works with when an added role is active: shared details from the account,
// role details (AFI ID, level, status ...) from the role profile.
function profileForRole(primary, entry) {
    if (!entry.doc) return primary;
    const { _roleDocId, ...rest } = entry.doc;
    return { ...primary, ...rest, uid: primary.uid, role: entry.doc.role, status: entry.doc.status, _primaryRole: primary.role, _roleDocId };
}

function addMenuNeeded(primary, added) {
    const held = [primary.role, ...added.map(a => a.role)];
    return ADDABLE_ROLES.some(r => !held.includes(r)) && OK_STATUS.includes(primary.status);
}

function showRoleSwitcher(usable, active, canAdd) {
    if (usable.length < 2 && !canAdd) return;
    if (document.getElementById("taa-role-switch")) return;
    const box = document.createElement("div");
    box.id = "taa-role-switch";
    box.style.cssText = "position:fixed;top:10px;right:10px;z-index:100000;font-family:'Open Sans',sans-serif;font-size:13px;";
    if (!document.getElementById("taa-role-switch-css")) {   // on phones and tablets the dashboards keep a Log out button at the top right; sit below it
        const st = document.createElement("style"); st.id = "taa-role-switch-css";
        st.textContent = "@media (max-width:900px){#taa-role-switch{top:64px!important}}";
        document.head.appendChild(st);
    }
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = "Role: " + active + "  \u25BE";
    btn.style.cssText = "background:#0056b3;color:#fff;border:none;border-radius:20px;padding:8px 14px;font-weight:700;cursor:pointer;box-shadow:0 4px 12px rgba(0,0,0,.25);";
    const menu = document.createElement("div");
    menu.style.cssText = "display:none;margin-top:6px;background:#fff;border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,.25);overflow:hidden;min-width:180px;";
    const item = (label, onClick) => {
        const a = document.createElement("a");
        a.textContent = label; a.href = "#";
        a.style.cssText = "display:block;padding:10px 14px;color:#0f172a;text-decoration:none;font-weight:600;border-bottom:1px solid #f1f5f9;";
        a.addEventListener("click", e => { e.preventDefault(); onClick(); });
        menu.appendChild(a);
    };
    usable.forEach(r => { if (r.role !== active) item("Switch to " + r.role, () => { rememberRole(r.role); window.location.href = dashboardFor(r.role); }); });
    if (canAdd) item("Add another role", () => { window.location.href = "add-role.html"; });
    btn.addEventListener("click", () => { menu.style.display = menu.style.display === "none" ? "block" : "none"; });
    box.appendChild(btn); box.appendChild(menu);
    document.body.appendChild(box);
}

// firebase-init.js is also a deferred module script; this just guards
// against it not having finished setting window.auth/window.db yet.
function waitForFirebase() {
    return new Promise((resolve, reject) => {
        let tries = 0;
        const check = () => {
            if (window.auth && window.db) return resolve();
            if (++tries > 60) return reject(new Error("Could not connect to TAA secure servers. Please refresh the page."));
            setTimeout(check, 50);
        };
        check();
    });
}

function friendlyError(err) {
    const code = err && err.code;
    if (code === "auth/invalid-credential" || code === "auth/wrong-password" || code === "auth/user-not-found") {
        return "Incorrect email or password.";
    }
    if (code === "auth/too-many-requests") {
        return "Too many failed attempts. Please wait a few minutes and try again.";
    }
    if (code === "auth/invalid-email") {
        return "Please enter a valid email address.";
    }
    return err && err.message ? err.message : "Something went wrong. Please try again.";
}

window.TAA_AUTH = {
    dashboardFor,
    friendlyError,

    // The dashboard to open right after sign-in: the role used last time if it is still usable, else the first role.
    async landingFor(profile) {
        const want = rememberedRole();
        if (!want || want === profile.role) return dashboardFor(profile.role);
        const added = await loadAddedRoles(profile.uid);
        return usableRoles(profile, added).some(r => r.role === want) ? dashboardFor(want) : dashboardFor(profile.role);
    },

    // Where role-specific details are saved: the role profile when an added role is active, else the account itself.
    roleDocRef(profile) {
        return profile && profile._roleDocId ? doc(window.db, "role_profiles", profile._roleDocId) : doc(window.db, "users", profile.uid);
    },

    // Returns { uid, ...profileFields } on success, throws on failure.
    async login(email, password) {
        await waitForFirebase();
        const cred = await signInWithEmailAndPassword(window.auth, email, password);
        const snap = await getDoc(doc(window.db, "users", cred.user.uid));
        if (!snap.exists()) {
            await signOut(window.auth);
            throw new Error("No profile is linked to this account. Please contact the TAA office.");
        }
        return { uid: cred.user.uid, ...snap.data() };
    },

    async logout() {
        if (window.auth) await signOut(window.auth);
        window.location.href = "login";
    },

    async resetPassword(email) {
        await waitForFirebase();
        await sendPasswordResetEmail(window.auth, email);
    },

    // Call at the top of every protected dashboard page:
    //   TAA_AUTH.guard(["Athlete"], (profile) => { ...render page using profile... });
    // Redirects to login if not signed in, or to the correct dashboard if
    // signed in under a different role than this page is for.
    guard(allowedRoles, onReady) {
        waitForFirebase().then(() => {
            onAuthStateChanged(window.auth, async (user) => {
                if (!user) {
                    window.location.href = "login";
                    return;
                }
                try {
                    const snap = await getDoc(doc(window.db, "users", user.uid));
                    if (!snap.exists()) {
                        await signOut(window.auth);
                        window.location.href = "login";
                        return;
                    }
                    const profile = { uid: user.uid, ...snap.data() };
                    if (profile.status === "Rejected" || profile.status === "Suspended" || (profile.status === "Pending" && profile.role !== "Athlete")) {
                        await signOut(window.auth);
                        window.location.href = "login";
                        return;
                    }
                    const added = await loadAddedRoles(user.uid);
                    const usable = usableRoles(profile, added);
                    const fits = usable.filter(r => allowedRoles.includes(r.role));
                    if (!fits.length) {
                        const back = usable.some(r => r.role === rememberedRole()) ? rememberedRole() : profile.role;
                        window.location.href = dashboardFor(back);
                        return;
                    }
                    const entry = fits.find(r => r.role === rememberedRole()) || fits[0];
                    rememberRole(entry.role);
                    onReady(profileForRole(profile, entry));
                    showRoleSwitcher(usable, entry.role, addMenuNeeded(profile, added));
                } catch (err) {
                    console.error("Auth guard error:", err);
                    window.location.href = "login";
                }
            });
        }).catch((err) => {
            alert(err.message);
            window.location.href = "login";
        });
    }
};
