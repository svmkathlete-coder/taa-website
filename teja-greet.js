/*
 * Teja on the dashboard home: a short hello with the right pose for where the member stands.
 *  - waiting for TAA (Pending): arms folded, patient;
 *  - something to do (birth certificate, Aadhaar check, or sent back): pointing at it;
 *  - all done: the hero pose, on the first three visits only (then the card stops appearing).
 * Staff dashboards (district, technical chairman) get the hero pose next to their welcome line.
 */
(function () {
  var ST = { pending: 'media/teja/anim/fold.webp', todo: 'media/teja/point.webp', done: 'media/teja/heroic.webp' };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function box(img, title, line) {
    var d = document.createElement('div'); d.className = 'card tj-greet';
    d.innerHTML = '<img class="tj-greet-img" src="' + img + '" alt="" width="120" height="240"><div class="tj-greet-t">' +
      (title ? '<h3>' + esc(title) + '</h3>' : '') + '<p>' + esc(line) + '</p></div>';
    return d;
  }
  function member(u) {
    var home = document.getElementById('tab-home'); if (!home || home.querySelector('.tj-greet')) return;
    var name = u.first_name || 'there', st = u.status || 'Pending', img, line;
    var aad = document.getElementById('aadhaarCard'), aadOpen = aad && aad.style.display !== 'none';
    var dob = (u.role === 'Athlete' || u.regType === 'Athlete') ? (u.dob_status || '') : 'n/a';
    if (st === 'Rejected' || st === 'Suspended') { img = ST.todo; line = 'Your registration needs a correction. Read the note from TAA below, or call the TAA office.'; }
    else if (dob === 'Rejected') { img = ST.todo; line = 'TAA could not accept your birth certificate. Upload a clear copy again in Identity Vault.'; }
    else if (dob === '') { img = ST.todo; line = 'One thing left: upload your birth certificate in Identity Vault.'; }
    else if (aadOpen) { img = ST.todo; line = 'One thing left: check your Aadhaar QR code just below.'; }
    else if (st === 'Pending') {
      img = ST.pending; line = 'TAA is checking your documents. This usually takes 7 to 15 days. We will e-mail you.';
      var pn = document.getElementById('pendingNotice'); if (pn) pn.style.display = 'none';
    }
    else {
      // All done: say so on the first few visits only, then the card stops appearing.
      var k = 'taaHelloDone_' + (u.uid || u.afi_uid || name), n = 0;
      try { n = +localStorage.getItem(k) || 0; localStorage.setItem(k, String(n + 1)); } catch (e) {}
      if (n >= 3) return;
      img = ST.done; line = 'You are all set. See you at the next meet.';
    }
    home.insertBefore(box(img, 'Hello, ' + name, line), home.firstChild);
  }
  function staff() {
    var p = document.getElementById('welcomeLine') || document.getElementById('homeWelcome');
    if (!p || p.closest('.tj-greet')) return;
    var d = box(ST.done, '', ''); d.querySelector('p').replaceWith(p); p.removeAttribute('style'); p.className = '';
    var home = document.getElementById('tab-home'); home.insertBefore(d, home.firstChild);
  }
  var tries = 0;
  (function wait() {
    if (window.currentUser) { setTimeout(function () { member(window.currentUser); }, 400); return; }   // let the page finish its own cards first
    if (document.getElementById('welcomeLine') || document.getElementById('homeWelcome')) { staff(); return; }
    if (tries++ < 80) setTimeout(wait, 250);
  })();
})();
