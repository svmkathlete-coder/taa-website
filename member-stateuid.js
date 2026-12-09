/* Official dashboard: officials registered with a TAA state ID (TGTO......) add their AFI official ID here once AFI gives it. */
const URL_ = 'https://asia-south1-taa-portal-v3.cloudfunctions.net/replaceStateUid';
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function render(p) {
  const card = document.getElementById('stateUidCard'), box = document.getElementById('stateUidMount');
  if (!card || !box || p.uid_type !== 'state') return;
  card.style.display = '';
  box.innerHTML = `
    <p style="margin:0 0 6px;">Your TAA state ID is <b style="font-family:var(--tx-mono,monospace);letter-spacing:.06em;">${esc(p.state_uid || p.afi_uid)}</b>. TAA shares the list of officials without an AFI ID with AFI, so you can get one.</p>
    <p style="margin:0 0 12px;color:#5A6682;font-size:.92em;">When AFI gives you your official ID, type it here. It will become your ID on the TAA website. Your state ID stays in your record.</p>
    <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;">
      <input id="newAfi" type="text" maxlength="10" placeholder="e.g. ATSM123456" autocomplete="off" style="text-transform:uppercase;max-width:220px;">
      <button type="button" class="btn btn-primary" id="saveAfi">Save my AFI ID</button>
    </div>
    <p id="afiMsg" style="margin:10px 0 0;font-weight:600;"></p>`;
  const msg = box.querySelector('#afiMsg'), btn = box.querySelector('#saveAfi');
  btn.onclick = async () => {
    const v = box.querySelector('#newAfi').value.trim().toUpperCase();
    if (!/^[A-Z]{4}\d{6}$/.test(v)) { msg.style.color = '#B45309'; msg.textContent = 'An AFI official ID is 4 letters and 6 numbers, for example ATSM123456.'; return; }
    btn.disabled = true; msg.style.color = '#5A6682'; msg.textContent = 'Saving…';
    try {
      const r = await (await fetch(URL_, { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: await window.auth.currentUser.getIdToken(), afiUid: v }) })).json();
      if (r && r.ok) {
        p.uid_type = 'afi'; p.afi_uid = r.afiUid;
        box.innerHTML = `<p style="margin:0;color:#05603F;font-weight:600;">Saved. Your ID on the TAA website is now ${esc(r.afiUid)}. TAA will check it.</p>`;
      } else { msg.style.color = '#B45309'; msg.textContent = (r && r.error) || 'Could not save now. Please try again later.'; btn.disabled = false; }
    } catch (e) { msg.style.color = '#B45309'; msg.textContent = 'Could not reach TAA. Please try again later.'; btn.disabled = false; }
  };
}

const t0 = Date.now();
(function wait() {
  if (window.currentUser) return render(window.currentUser);
  if (Date.now() - t0 < 30000) setTimeout(wait, 300);
})();
