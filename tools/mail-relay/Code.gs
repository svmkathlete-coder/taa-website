/**
 * TAA mail relay (Google Apps Script web app).
 *
 * The website asks this script to send an e-mail. The script never trusts the website about WHO gets the mail:
 *   1. it checks the caller's Firebase sign-in token with Google (accounts:lookup);
 *   2. it reads the caller's and the person's records from the database AS THE CALLER, so the database's own
 *      security rules decide what the caller may see;
 *   3. the recipient is always an address taken from the database or from the verified sign-in, never from the request.
 * Every message type has fixed wording written here; the website can only fill in a few names and numbers from the database.
 */
var CFG = {
  PROJECT: 'taa-portal-v3',
  API_KEY: 'AIzaSyAfCxCbBdEXGZYWpmDN-8Q7-LxyrWJqqZE',          // public web key of the Firebase project (also in the website code)
  FROM_NAME: 'Telangana Athletics Association',
  FROM_EMAIL: 'no-reply@telanganaathletics.in',                 // used when a Brevo key is set (the domain must be authenticated in Brevo)
  DAILY_LIMIT_BREVO: 280,                                         // Brevo free plan allows 300 a day; keep a margin
  REPLY_TO: 'telanganaathletics@gmail.com',
  SITE: 'https://telanganaathletics.in',
  PER_PERSON_PER_HOUR: 20,
  KEEP_DAILY_QUOTA: 5                                            // stop before the Gmail daily limit is completely used
};

function doGet() { return out_({ ok: true, service: 'TAA mail relay' }); }

function doPost(e) {
  try {
    var req = JSON.parse(e.postData.contents);
    var kind = String(req.kind || '');
    var who = verify_(String(req.idToken || ''));
    if (!who) return out_({ ok: false, error: 'not signed in' });
    if (!allow_('rate:' + who.uid, CFG.PER_PERSON_PER_HOUR, 3600)) return out_({ ok: false, error: 'too many requests' });

    var me = getDoc_('users/' + who.uid, req.idToken);
    if (!me) return out_({ ok: false, error: 'no profile' });

    var msg;
    if (kind === 'welcome') {
      if (!once_('welcome:' + who.uid, 60 * 60 * 24 * 30)) return out_({ ok: true, skipped: 'already sent' });
      msg = welcome_(me, who.email);
    } else if (kind === 'profile_updated') {
      msg = { to: who.email, subject: 'Your TAA profile was updated', body: 'Hello ' + nm_(me) + ',\n\nYour contact details on the TAA website were just updated. If this was not you, please contact the TAA office at ' + CFG.REPLY_TO + ' right away.' };
    } else if (kind === 'approved' || kind === 'dob_rejected' || kind === 'account_created') {
      // Sent on behalf of an Admin or a District secretary, about someone else.
      if (me.role !== 'Admin' && !(me.role === 'District' && kind === 'approved')) return out_({ ok: false, error: 'not allowed' });
      var target = getDoc_('users/' + String(req.targetUid || ''), req.idToken);   // the database rules decide if the caller may read this
      if (!target || !validEmail_(target.email)) return out_({ ok: false, error: 'no such person' });
      if (kind === 'approved') {
        if (['Approved', 'Rejected', 'Verified'].indexOf(target.status) < 0) return out_({ ok: false, error: 'status not final' });
        if (!once_('approved:' + req.targetUid + ':' + target.status, 60 * 60 * 6)) return out_({ ok: true, skipped: 'already sent' });
        msg = approved_(target);
      } else if (kind === 'dob_rejected') {
        if (target.dob_status !== 'Rejected') return out_({ ok: false, error: 'not rejected' });
        if (!once_('dob:' + req.targetUid + ':' + String(target.dob_reject_reason).slice(0, 40), 60 * 60 * 6)) return out_({ ok: true, skipped: 'already sent' });
        msg = { to: target.email, subject: 'Please re-upload your birth certificate',
                body: 'Hello ' + nm_(target) + ',\n\nTAA could not verify your date of birth from the document you sent.\n\nReason: ' + clean_(target.dob_reject_reason, 300) + '\n\nPlease sign in at ' + CFG.SITE + '/login, open your dashboard and upload a clear copy of your birth certificate.' };
      } else {
        if (!once_('created:' + req.targetUid, 60 * 60 * 24)) return out_({ ok: true, skipped: 'already sent' });
        msg = { to: target.email, subject: 'Your TAA portal account is ready',
                body: 'Hello ' + nm_(target) + ',\n\nTAA has created a ' + clean_(target.role, 40) + ' account for you on the Telangana Athletics Association website.\n\nLogin e-mail: ' + target.email + '\n\nYou will receive a separate e-mail from Firebase with a link to choose your own password. If you do not see it, open ' + CFG.SITE + '/login and use "Forgot password".\n\nSign in: ' + CFG.SITE + '/login' };
      }
    } else {
      return out_({ ok: false, error: 'unknown message' });
    }
    if (!deliver_(msg)) { enqueue_(msg); return out_({ ok: true, queued: true }); }   // over today's limit: sent tomorrow, never lost
    return out_({ ok: true });
  } catch (err) {
    return out_({ ok: false, error: String(err && err.message || err) });
  }
}

function welcome_(u, authEmail) {
  var role = u.role === 'Athlete' ? 'athlete' : (u.role === 'Coach' ? 'coach' : 'technical official');
  var lines = ['Hello ' + nm_(u) + ',', '', 'Thank you for registering as a ' + role + ' with the Telangana Athletics Association.', ''];
  if (u.afi_uid) lines.push('Your ID: ' + clean_(u.afi_uid, 40), '');
  if (u.role === 'Athlete') lines.push('TAA will check your birth certificate and approve your registration. You can sign in at any time to see where it stands.');
  else lines.push('TAA will verify your details and approve your registration. You will get an e-mail when that is done.');
  lines.push('', 'Sign in: ' + CFG.SITE + '/login');
  return { to: authEmail, subject: 'Welcome to the Telangana Athletics Association', body: lines.join('\n') };
}

function approved_(u) {
  var ok = u.status === 'Approved' || u.status === 'Verified';
  return { to: u.email,
    subject: ok ? 'Your TAA registration is approved' : 'Your TAA registration needs attention',
    body: 'Hello ' + nm_(u) + ',\n\n' + (ok
      ? 'Your registration with the Telangana Athletics Association has been approved. You can now sign in and use your dashboard.'
      : 'Your registration with the Telangana Athletics Association could not be approved yet. Please contact your district association or the TAA office.') + '\n\nSign in: ' + CFG.SITE + '/login' };
}

/* ---------- helpers ---------- */
function signature_() { return '\n\n--\nTelangana Athletics Association\n' + CFG.SITE + '\nThis message was sent automatically. For help write to ' + CFG.REPLY_TO + '.'; }
function nm_(u) { return clean_(((u.first_name || '') + ' ' + (u.last_name || '')).trim() || u.full_name || 'there', 80); }
function clean_(s, n) { return String(s == null ? '' : s).replace(/[\r\n\t]+/g, ' ').slice(0, n || 100); }
function validEmail_(s) { return typeof s === 'string' && s.length < 200 && /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(s); }
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function verify_(idToken) {
  if (!idToken) return null;
  var r = UrlFetchApp.fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + CFG.API_KEY,
    { method: 'post', contentType: 'application/json', payload: JSON.stringify({ idToken: idToken }), muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) return null;
  var u = (JSON.parse(r.getContentText()).users || [])[0];
  return u && u.localId && validEmail_(u.email) ? { uid: u.localId, email: u.email } : null;
}

function getDoc_(path, idToken) {
  var r = UrlFetchApp.fetch('https://firestore.googleapis.com/v1/projects/' + CFG.PROJECT + '/databases/(default)/documents/' + path.replace(/[^A-Za-z0-9_\/.-]/g, ''),
    { headers: { Authorization: 'Bearer ' + idToken }, muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) return null;
  var f = JSON.parse(r.getContentText()).fields || {}, o = {};
  Object.keys(f).forEach(function (k) {
    var v = f[k];
    o[k] = v.stringValue !== undefined ? v.stringValue : (v.integerValue !== undefined ? v.integerValue : (v.booleanValue !== undefined ? v.booleanValue : null));
  });
  return o;
}

// Allows at most `max` calls per key per window.
function allow_(key, max, seconds) {
  var c = CacheService.getScriptCache(), n = Number(c.get(key) || 0);
  if (n >= max) return false;
  c.put(key, String(n + 1), Math.min(seconds, 21600));
  return true;
}
// True the first time, false while the same message was already sent (so double clicks do not mail twice).
function once_(key, seconds) {
  var p = PropertiesService.getScriptProperties(), now = Date.now(), t = Number(p.getProperty(key) || 0);
  if (t && now - t < seconds * 1000) return false;
  p.setProperty(key, String(now));
  return true;
}

/* ---------- sending, daily limit and waiting line ---------- */
function hasBrevo_() { return !!PropertiesService.getScriptProperties().getProperty('BREVO_KEY'); }
function today_() { return Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyy-MM-dd'); }
function capacityLeft_() {
  if (hasBrevo_()) return CFG.DAILY_LIMIT_BREVO - Number(PropertiesService.getScriptProperties().getProperty('sent:' + today_()) || 0);
  return MailApp.getRemainingDailyQuota() - CFG.KEEP_DAILY_QUOTA;
}
// Sends one message if today's limit allows. Returns false when the limit is used up (the caller queues it).
function deliver_(msg) {
  if (capacityLeft_() <= 0) return false;
  var p = PropertiesService.getScriptProperties();
  if (hasBrevo_()) {
    var r = UrlFetchApp.fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'post', contentType: 'application/json', headers: { 'api-key': p.getProperty('BREVO_KEY') }, muteHttpExceptions: true,
      payload: JSON.stringify({ sender: { name: CFG.FROM_NAME, email: CFG.FROM_EMAIL }, to: [{ email: msg.to }], replyTo: { email: CFG.REPLY_TO },
                                subject: msg.subject, textContent: msg.body + signature_() })
    });
    var code = r.getResponseCode();
    if (code === 429) return false;
    if (code < 200 || code >= 300) throw new Error('mail provider answered ' + code + ': ' + r.getContentText().slice(0, 120));
    p.setProperty('sent:' + today_(), String(Number(p.getProperty('sent:' + today_()) || 0) + 1));
  } else {
    MailApp.sendEmail({ to: msg.to, subject: msg.subject, body: msg.body + signature_(), name: CFG.FROM_NAME, replyTo: CFG.REPLY_TO });
  }
  return true;
}
function enqueue_(msg) {
  PropertiesService.getScriptProperties().setProperty('q:' + Date.now() + ':' + Math.floor(Math.random() * 1e6), JSON.stringify(msg));
}
// Run by an hourly timer (see setup): sends waiting messages, oldest first, while today's limit allows.
function drainQueue() {
  var p = PropertiesService.getScriptProperties(), all = p.getProperties();
  Object.keys(all).filter(function (k) { return k.indexOf('q:') === 0; }).sort().forEach(function (k) {
    if (capacityLeft_() <= 0) return;
    try { if (deliver_(JSON.parse(all[k]))) p.deleteProperty(k); } catch (e) { /* keep it and try again next hour */ }
  });
  // tidy old daily counters
  Object.keys(all).filter(function (k) { return k.indexOf('sent:') === 0 && k !== 'sent:' + today_(); }).forEach(function (k) { p.deleteProperty(k); });
}
// Run this ONCE by hand after deploying: it sets the hourly timer and asks Google for the permissions it needs.
function setup() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'drainQueue') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('drainQueue').timeBased().everyHours(1).create();
  MailApp.getRemainingDailyQuota();
  UrlFetchApp.fetch('https://identitytoolkit.googleapis.com/', { muteHttpExceptions: true });
}
