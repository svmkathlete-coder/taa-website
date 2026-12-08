/**
 * TAA mail relay (Firebase Cloud Function, Mumbai region).
 *
 * The website asks this function to send an e-mail. It never trusts the website about WHO gets the mail:
 *   1. it checks the caller's Firebase sign-in token with Google (accounts:lookup);
 *   2. it reads the people's records from the database AS THE CALLER, so the database's own security rules decide what the caller may see;
 *   3. the recipient is always an address taken from the database, never from the request.
 * Every message has fixed wording written here; the website can only choose which message and which person.
 *
 * Messages (kept few on purpose): approved, account_created, dob_rejected, role_approved, and the removal notice sent by removeMember.
 * Limits: 20 requests per person per hour, no repeat of the same message within hours, at most DAILY_LIMIT mails per day;
 * anything over the daily limit waits in the "mail_queue" collection and goes out the next day (never lost).
 * The Brevo key is stored in Secret Manager under the name BREVO_KEY (never in the code).
 */
const functions = require('firebase-functions/v1');
const admin = require('firebase-admin');
admin.initializeApp();
const db = admin.firestore();

const CFG = {
  PROJECT: 'taa-portal-v3',
  API_KEY: 'AIzaSyAfCxCbBdEXGZYWpmDN-8Q7-LxyrWJqqZE', // public web key of the Firebase project (also in the website code)
  FROM_NAME: 'Telangana Athletics Association',
  FROM_EMAIL: 'no-reply@telanganaathletics.in',          // the domain is authenticated in Brevo
  REPLY_TO: 'telanganaathletics@gmail.com',
  SITE: 'https://telanganaathletics.in',
  DAILY_LIMIT: 280,                                       // Brevo free plan allows 300 a day; keep a margin
  PER_PERSON_PER_HOUR: 20
};

const RUN = { secrets: ['BREVO_KEY'], maxInstances: 5, timeoutSeconds: 30, memory: '256MB' };

exports.taaMail = functions.region('asia-south1').runWith(RUN).https.onRequest(async (req, res) => {
  res.set('Access-Control-Allow-Origin', '*');
  if (req.method === 'OPTIONS') { res.set('Access-Control-Allow-Methods', 'POST'); res.set('Access-Control-Allow-Headers', 'Content-Type'); return res.status(204).send(''); }
  if (req.method === 'GET') return res.json({ ok: true, service: 'TAA mail relay' });
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'method' });
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const kind = String(body.kind || '');
    const idToken = String(body.idToken || '');
    const who = await verify(idToken);
    if (!who) return res.json({ ok: false, error: 'not signed in' });
    if (!(await allow('rate_' + who.uid, CFG.PER_PERSON_PER_HOUR, 3600))) return res.json({ ok: false, error: 'too many requests' });

    const me = await getDoc('users/' + who.uid, idToken);
    if (!me) return res.json({ ok: false, error: 'no profile' });
    if (['approved', 'dob_rejected', 'account_created', 'role_approved'].indexOf(kind) < 0) return res.json({ ok: false, error: 'unknown message' });
    // Sent on behalf of an Admin or a District secretary, about someone else.
    if (me.role !== 'Admin' && !(me.role === 'District' && kind === 'approved')) return res.json({ ok: false, error: 'not allowed' });
    if (kind === 'role_approved' && me.role !== 'Admin') return res.json({ ok: false, error: 'not allowed' });

    const targetUid = String(body.targetUid || '');
    const target = await getDoc('users/' + targetUid, idToken); // the database rules decide if the caller may read this
    if (!target || !validEmail(target.email)) return res.json({ ok: false, error: 'no such person' });

    let msg;
    if (kind === 'role_approved') {
      const addedRole = String(body.role || '');
      if (['Athlete', 'Coach', 'Official'].indexOf(addedRole) < 0) return res.json({ ok: false, error: 'unknown role' });
      const rp = await getDoc('role_profiles/' + targetUid + '_' + addedRole, idToken); // admin only: the database rules decide
      if (!rp || rp.uid !== targetUid || rp.role !== addedRole) return res.json({ ok: false, error: 'no such role' });
      if (['Approved', 'Rejected', 'Verified'].indexOf(rp.status) < 0) return res.json({ ok: false, error: 'status not final' });
      if (!(await once('role_' + targetUid + '_' + addedRole + '_' + rp.status, 6 * 3600))) return res.json({ ok: true, skipped: 'already sent' });
      const ok = rp.status === 'Approved' || rp.status === 'Verified';
      const label = addedRole === 'Athlete' ? 'athlete' : (addedRole === 'Coach' ? 'coach' : 'official');
      msg = { to: target.email, subject: ok ? 'Your TAA ' + label + ' role is approved' : 'Your TAA ' + label + ' role needs attention',
        body: 'Hello ' + nm(target) + ',\n\n' + (ok
          ? 'Your ' + label + ' role with the Telangana Athletics Association has been approved. Sign in and use the "Role" menu at the top of your dashboard to switch to it.'
          : 'Your ' + label + ' role could not be approved yet. Please contact the TAA office.') + '\n\nSign in: ' + CFG.SITE + '/login' };
    } else if (kind === 'approved') {
      if (['Approved', 'Rejected', 'Verified'].indexOf(target.status) < 0) return res.json({ ok: false, error: 'status not final' });
      if (!(await once('approved_' + targetUid + '_' + target.status, 6 * 3600))) return res.json({ ok: true, skipped: 'already sent' });
      msg = approved(target);
    } else if (kind === 'dob_rejected') {
      if (target.dob_status !== 'Rejected') return res.json({ ok: false, error: 'not rejected' });
      if (!(await once('dob_' + targetUid + '_' + clean(target.dob_reject_reason, 40).replace(/[^A-Za-z0-9]/g, ''), 6 * 3600))) return res.json({ ok: true, skipped: 'already sent' });
      msg = { to: target.email, subject: 'Please re-upload your birth certificate',
        body: 'Hello ' + nm(target) + ',\n\nTAA could not verify your date of birth from the document you sent.\n\nReason: ' + clean(target.dob_reject_reason, 300) + '\n\nPlease sign in at ' + CFG.SITE + '/login, open your dashboard and upload a clear copy of your birth certificate.' };
    } else {
      if (!(await once('created_' + targetUid, 24 * 3600))) return res.json({ ok: true, skipped: 'already sent' });
      msg = { to: target.email, subject: 'Your TAA portal account is ready',
        body: 'Hello ' + nm(target) + ',\n\nTAA has created a ' + clean(target.role, 40) + ' account for you on the Telangana Athletics Association website.\n\nLogin e-mail: ' + target.email + '\n\nYou will receive a separate e-mail from Firebase with a link to choose your own password. If you do not see it, open ' + CFG.SITE + '/login and use "Forgot password".\n\nSign in: ' + CFG.SITE + '/login' };
    }
    const sent = await deliver(msg);
    if (!sent) { await db.collection('mail_queue').add({ msg, at: Date.now() }); return res.json({ ok: true, queued: true }); } // over today's limit: sent later, never lost
    return res.json({ ok: true });
  } catch (err) {
    functions.logger.error('taaMail failed', String(err && err.message || err));
    return res.json({ ok: false, error: 'could not send' });
  }
});

// Every hour: send waiting messages, oldest first, while today's limit allows.
exports.drainMailQueue = functions.region('asia-south1').runWith({ secrets: ['BREVO_KEY'], maxInstances: 1, timeoutSeconds: 120 })
  .pubsub.schedule('every 60 minutes').timeZone('Asia/Kolkata').onRun(async () => {
    const snap = await db.collection('mail_queue').orderBy('at').limit(100).get();
    for (const d of snap.docs) {
      if ((await capacityLeft()) <= 0) break;
      try { if (await deliver(d.data().msg)) await d.ref.delete(); } catch (e) { functions.logger.warn('queued mail kept', String(e && e.message || e)); }
    }
  });

// Every week: a harmless read with the Brevo key, so Brevo never treats the key as unused (it deletes keys unused for 90 days).
exports.keepKeyAlive = functions.region('asia-south1').runWith({ secrets: ['BREVO_KEY'], maxInstances: 1, timeoutSeconds: 30 })
  .pubsub.schedule('every monday 06:00').timeZone('Asia/Kolkata').onRun(async () => {
    const r = await fetch('https://api.brevo.com/v3/smtp/blockedContacts?limit=1', { headers: { 'api-key': process.env.BREVO_KEY, accept: 'application/json' } });
    if (!r.ok) functions.logger.error('Brevo key check failed with status ' + r.status + ' - the key may have expired or been deleted');
  });

/* ---------- helpers ---------- */
function approved(u) {
  const ok = u.status === 'Approved' || u.status === 'Verified';
  return { to: u.email,
    subject: ok ? 'Your TAA registration is approved' : 'Your TAA registration needs attention',
    body: 'Hello ' + nm(u) + ',\n\n' + (ok
      ? 'Your registration with the Telangana Athletics Association has been approved. You can now sign in and use your dashboard.'
      : 'Your registration with the Telangana Athletics Association could not be approved yet. Please contact your district association or the TAA office.') + '\n\nSign in: ' + CFG.SITE + '/login' };
}
function signature() { return '\n\n--\nTelangana Athletics Association\n' + CFG.SITE + '\nThis message was sent automatically. For help write to ' + CFG.REPLY_TO + '.'; }
function nm(u) { return clean(((u.first_name || '') + ' ' + (u.last_name || '')).trim() || u.full_name || 'there', 80); }
function clean(s, n) { return String(s == null ? '' : s).replace(/[\r\n\t]+/g, ' ').slice(0, n || 100); }
function validEmail(s) { return typeof s === 'string' && s.length < 200 && /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(s); }
function todayKey() { return new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10); }

async function verify(idToken) {
  if (!idToken || idToken.length > 4000) return null;
  const r = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + CFG.API_KEY,
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken }) });
  if (!r.ok) return null;
  const u = ((await r.json()).users || [])[0];
  return u && u.localId && validEmail(u.email) ? { uid: u.localId, email: u.email } : null;
}

async function getDoc(path, idToken) {
  const safe = path.replace(/[^A-Za-z0-9_\/.-]/g, '');
  const r = await fetch('https://firestore.googleapis.com/v1/projects/' + CFG.PROJECT + '/databases/(default)/documents/' + safe,
    { headers: { Authorization: 'Bearer ' + idToken } });
  if (!r.ok) return null;
  const f = (await r.json()).fields || {}, o = {};
  Object.keys(f).forEach(k => {
    const v = f[k];
    o[k] = v.stringValue !== undefined ? v.stringValue : (v.integerValue !== undefined ? v.integerValue : (v.booleanValue !== undefined ? v.booleanValue : null));
  });
  return o;
}

// At most `max` calls per key per window (stored in the private collection "mail_state"; the website cannot read or write it).
async function allow(key, max, seconds) {
  const ref = db.collection('mail_state').doc(key), now = Date.now();
  return db.runTransaction(async t => {
    const s = await t.get(ref), d = s.exists ? s.data() : { start: now, n: 0 };
    const fresh = now - d.start > seconds * 1000 ? { start: now, n: 0 } : d;
    if (fresh.n >= max) return false;
    t.set(ref, { start: fresh.start, n: fresh.n + 1 });
    return true;
  });
}
// True the first time, false while the same message was already sent (so double clicks do not mail twice).
async function once(key, seconds) {
  const ref = db.collection('mail_state').doc(key), now = Date.now();
  return db.runTransaction(async t => {
    const s = await t.get(ref);
    if (s.exists && now - s.data().t < seconds * 1000) return false;
    t.set(ref, { t: now });
    return true;
  });
}

async function capacityLeft() {
  const s = await db.collection('mail_state').doc('sent_' + todayKey()).get();
  return CFG.DAILY_LIMIT - (s.exists ? s.data().n : 0);
}
// Sends one message if today's limit allows. Returns false when the limit is used up (the caller queues it).
async function deliver(msg) {
  if ((await capacityLeft()) <= 0) return false;
  const r = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST', headers: { 'api-key': process.env.BREVO_KEY, 'Content-Type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ sender: { name: CFG.FROM_NAME, email: CFG.FROM_EMAIL }, to: [{ email: msg.to }], replyTo: { email: CFG.REPLY_TO },
      subject: msg.subject, textContent: msg.body + signature() })
  });
  if (r.status === 429) return false;
  if (!r.ok) throw new Error('mail provider answered ' + r.status);
  await db.collection('mail_state').doc('sent_' + todayKey()).set({ n: admin.firestore.FieldValue.increment(1) }, { merge: true });
  return true;
}

/**
 * removeMember: lets an Admin remove one person from the whole system in one step.
 *   - checks the caller's sign-in with Google and that the caller's own record says Admin (read here with full access);
 *   - removes the private profile, the public profile, extra-role profiles, the AFI UID and Aadhaar claims (so the same
 *     person can register again later), a pending district-change request, and the sign-in account itself;
 *   - never removes yourself or another Admin, and keeps published results and meet entries as history;
 *   - writes a short note to the private collection "removed_members" (who removed whom, when) and nothing personal beyond the name and AFI UID.
 */
exports.removeMember = functions.region('asia-south1').runWith({ secrets: ['BREVO_KEY'], maxInstances: 3, timeoutSeconds: 60, memory: '256MB' }).https.onRequest(async (req, res) => {
  res.set('Access-Control-Allow-Origin', '*');
  if (req.method === 'OPTIONS') { res.set('Access-Control-Allow-Methods', 'POST'); res.set('Access-Control-Allow-Headers', 'Content-Type'); return res.status(204).send(''); }
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'method' });
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const who = await verify(String(body.idToken || ''));
    if (!who) return res.json({ ok: false, error: 'not signed in' });
    if (!(await allow('rm_' + who.uid, 30, 3600))) return res.json({ ok: false, error: 'too many requests' });

    const meSnap = await db.doc('users/' + who.uid).get();
    if (!meSnap.exists || meSnap.get('role') !== 'Admin') return res.json({ ok: false, error: 'not allowed' });

    const targetUid = String(body.targetUid || '');
    if (!/^[A-Za-z0-9]{10,40}$/.test(targetUid)) return res.json({ ok: false, error: 'bad id' });
    if (targetUid === who.uid) return res.json({ ok: false, error: 'You cannot remove your own account.' });
    if (body.confirmed !== true) return res.json({ ok: false, error: 'not confirmed' });

    const tSnap = await db.doc('users/' + targetUid).get();
    const t = tSnap.exists ? tSnap.data() : {};
    if (t.role === 'Admin') return res.json({ ok: false, error: 'An Admin account cannot be removed here.' });

    // Everything that belongs to this person (claims are found by who made them, so nothing is left to block a re-registration).
    const refs = [db.doc('users/' + targetUid), db.doc('public_profiles/' + targetUid), db.doc('district_change_requests/' + targetUid)];
    const lookups = await Promise.all([
      db.collection('role_profiles').where('uid', '==', targetUid).get(),
      db.collection('afi_uid_index').where('claimedBy', '==', targetUid).get(),
      db.collection('aadhaar_index').where('claimedBy', '==', targetUid).get(),
      db.collection('officials').where('uid', '==', targetUid).get()
    ]);
    const counts = { role_profiles: lookups[0].size, afi_claims: lookups[1].size, aadhaar_claims: lookups[2].size, officials: lookups[3].size };
    lookups.forEach(s => s.forEach(d => refs.push(d.ref)));
    if (t.afi_uid) {                                                  // an older claim written without claimedBy: remove it only if it is not someone else's
      const old = await db.doc('afi_uid_index/' + String(t.afi_uid).replace(/[\/]/g, '')).get();
      if (old.exists && (!old.get('claimedBy') || old.get('claimedBy') === targetUid)) refs.push(old.ref);
    }

    const seen = {}, uniq = refs.filter(r => !seen[r.path] && (seen[r.path] = 1));
    for (let i = 0; i < uniq.length; i += 400) {
      const batch = db.batch();
      uniq.slice(i, i + 400).forEach(r => batch.delete(r));
      await batch.commit();
    }

    // The member's e-mail, read before the sign-in account is deleted, so they can be told.
    let toEmail = validEmail(t.email) ? t.email : '';
    if (!toEmail) { try { const au = await admin.auth().getUser(targetUid); if (validEmail(au.email)) toEmail = au.email; } catch (_) {} }

    let authGone = true;
    try { await admin.auth().deleteUser(targetUid); }
    catch (e) { if (!(e && e.code === 'auth/user-not-found')) { authGone = false; functions.logger.error('removeMember auth delete failed', String(e && e.message || e)); } }

    await db.collection('removed_members').add({
      at: admin.firestore.FieldValue.serverTimestamp(),
      by: who.uid, byEmail: who.email, targetUid,
      name: clean(((t.first_name || '') + ' ' + (t.last_name || '')).trim(), 80),
      afi_uid: clean(t.afi_uid, 40), role: clean(t.role, 40), district: clean(t.district, 60),
      removed: counts, signInRemoved: authGone, reason: clean(body.reason, 200)
    });
    // Tell the member. The wording is fixed here; only the Admin's reason is added.
    let mailed = false;
    if (toEmail) {
      const why = clean(body.reason, 300);
      const msg = { to: toEmail, subject: 'Your TAA account has been removed',
        body: 'Hello ' + nm(t) + ',\n\nYour ' + (clean(t.role, 40) || 'member') + ' account on the Telangana Athletics Association website has been removed by TAA.'
          + (t.afi_uid ? '\n\nAFI UID on the account: ' + clean(t.afi_uid, 40) : '')
          + (why ? '\n\nReason: ' + why : '')
          + '\n\nYou can no longer sign in with this account. If you think this is a mistake, or you want to register again with the correct details, write to ' + CFG.REPLY_TO + '.' };
      try { mailed = await deliver(msg); if (!mailed) { await db.collection('mail_queue').add({ msg, at: Date.now() }); mailed = true; } }
      catch (e) { functions.logger.warn('removal mail not sent', String(e && e.message || e)); }
    }
    if (!authGone) return res.json({ ok: false, mailed, error: 'The profile was removed, but the sign-in account could not be deleted. Delete it in Firebase, Authentication.' });
    return res.json({ ok: true, removed: counts, mailed });
  } catch (err) {
    functions.logger.error('removeMember failed', String(err && err.message || err));
    return res.json({ ok: false, error: 'could not remove' });
  }
});

/**
 * checkAfiUid: looks an AFI UID up on the public Indian Athletics athlete search
 * (indianathletics.in/athlete-profiles/?aq=UID) so the registration page can show, while the person types,
 * whether the UID really exists and whose it is. No sign-in needed (it runs before an account exists),
 * so it is rate-limited per visitor and every answer is kept for 3 days to keep traffic to the AFI site small.
 * It only returns what the AFI page itself shows publicly: name, state and age group.
 */
exports.checkAfiUid = functions.region('asia-south1').runWith({ maxInstances: 5, timeoutSeconds: 20, memory: '256MB' }).https.onRequest(async (req, res) => {
  res.set('Access-Control-Allow-Origin', '*');
  if (req.method === 'OPTIONS') { res.set('Access-Control-Allow-Methods', 'POST'); res.set('Access-Control-Allow-Headers', 'Content-Type'); return res.status(204).send(''); }
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'method' });
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const uid = String(body.uid || '').trim().toUpperCase();
    if (!/^[A-Z]{4}\d{6}$/.test(uid)) return res.json({ ok: true, found: false, format: false });
    const ip = String(req.headers['x-forwarded-for'] || req.ip || 'x').split(',')[0].trim().replace(/[^0-9a-fA-F:.]/g, '').slice(0, 45) || 'x';
    if (!(await allow('afi_ip_' + ip.replace(/[:.]/g, '_'), 40, 3600))) return res.json({ ok: false, error: 'too many checks, try again later' });

    const cacheRef = db.collection('afi_uid_checks').doc(uid);
    const cached = await cacheRef.get();
    if (cached.exists && Date.now() - cached.get('at') < 3 * 24 * 3600 * 1000) return res.json(Object.assign({ ok: true }, cached.get('r')));

    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 12000);
    let html;
    try {
      const r = await fetch('https://indianathletics.in/athlete-profiles/?aq=' + encodeURIComponent(uid),
        { headers: { 'User-Agent': 'TAA-registration-check/1.0 (+https://telanganaathletics.in)', Accept: 'text/html' }, signal: ctl.signal });
      if (!r.ok) throw new Error('AFI answered ' + r.status);
      html = await r.text();
    } finally { clearTimeout(timer); }

    const text = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<br\s*\/?>/gi, '\n').replace(/<\/(div|p|li|a|span|h\d)>/gi, '\n').replace(/<[^>]+>/g, ' ')
      .replace(/&amp;/g, '&').replace(/&#183;|&middot;/g, '·').replace(/&#8250;|&rsaquo;/g, '›').replace(/&nbsp;/g, ' ').replace(/[ \t]+/g, ' ');
    let out;
    if (/NO ATHLETES FOUND/i.test(text)) out = { found: false, format: true };
    else {
      const m = text.match(/(\d+)\s*ATHLETES?\s+FOUND\s*\n([\s\S]{0,400})/i);
      if (!m) throw new Error('AFI page layout not recognised');
      const lines = m[2].split('\n').map(s => s.trim()).filter(Boolean);
      const name = lines[0] || '', where = (lines[1] || '').split('·').map(s => s.trim()), masked = lines[2] || '';
      const maskOk = masked.length >= 5 && masked.slice(0, 4).toUpperCase() === uid.slice(0, 4) && masked.slice(-1) === uid.slice(-1);
      out = (+m[1] === 1 && maskOk) ? { found: true, format: true, name: clean(name, 80), state: clean(where[0], 40), group: clean(where[1], 20) } : { found: false, format: true };
    }
    await cacheRef.set({ at: Date.now(), r: out });
    return res.json(Object.assign({ ok: true }, out));
  } catch (err) {
    functions.logger.warn('checkAfiUid failed', String(err && err.message || err));
    return res.json({ ok: false, error: 'AFI site not reachable' });
  }
});
