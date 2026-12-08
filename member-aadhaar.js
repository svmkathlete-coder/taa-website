/* "Verify your Aadhaar" card on the athlete, coach and official dashboards, for members who registered before the QR check. */
import { attachAadhaarCheck } from './aadhaar-qr-check.js';

function fmt(iso) { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); return m ? `${m[3]}-${m[2]}-${m[1]}` : (iso || ''); }

function render(profile) {
  const card = document.getElementById('aadhaarCard'), mount = document.getElementById('aadhaarMount');
  if (!card || !mount) return;
  const c = profile.aadhaar_check;
  card.style.display = '';
  if (c && c.status === 'verified') {
    mount.innerHTML = `<p style="margin:0;color:#05603F;font-weight:600;">Your Aadhaar is verified with UIDAI's digital signature.</p>` +
      `<p style="margin:6px 0 0;color:#5A6682;font-size:.9em;">Checked on ${new Date(c.checkedAt).toLocaleDateString('en-IN', { dateStyle: 'medium' })}${c.card_dob ? ', date of birth on the card ' + fmt(c.card_dob) : ''}.</p>`;
    return;
  }
  mount.innerHTML = '<p style="margin:0 0 4px;">TAA now checks every Aadhaar with UIDAI\'s digital signature. It takes a minute: upload a photo of your Aadhaar card (the side with the QR code), an e-Aadhaar screenshot or the QR from the Aadhaar app.</p>';
  attachAadhaarCheck({
    mount,
    member: {
      getToken: () => window.auth.currentUser.getIdToken(),
      onVerified: r => { profile.aadhaar_check = { status: 'verified', checkedAt: new Date().toISOString(), card_dob: r.card_dob }; }
    }
  });
}

// the dashboard sets window.currentUser once the sign-in check has passed
const t0 = Date.now();
(function wait() {
  if (window.currentUser) return render(window.currentUser);
  if (Date.now() - t0 < 30000) setTimeout(wait, 300);
})();
