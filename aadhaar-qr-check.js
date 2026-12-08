/*
 * Aadhaar QR check for the registration forms.
 * Reads the Secure QR printed on every Aadhaar letter, PVC card, e-Aadhaar and the Aadhaar app, and asks the TAA server
 * to check UIDAI's digital signature and compare the card with the name, date of birth and Aadhaar number on the form.
 * The QR is read inside the browser (vendor/zxing). Nothing from the card is kept except the result of the check.
 *
 *   const chk = attachAadhaarCheck({ mount, fileInput, typed: () => ({ name, dob, last4 }) });
 *   chk.verified        -> true when the card is genuine and matches
 *   await chk.save(idToken)   -> after the account exists: stores the result on the profile (server side)
 */
const VERIFY_URL = 'https://asia-south1-taa-portal-v3.cloudfunctions.net/verifyAadhaar';
let zxingReady = null;

function loadZxing() {
  if (zxingReady) return zxingReady;
  zxingReady = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'vendor/zxing/zxing-reader.js';
    s.onload = () => {
      try {
        window.ZXingWASM.prepareZXingModule({ overrides: { locateFile: p => 'vendor/zxing/' + p }, fireImmediately: true });
        resolve(window.ZXingWASM);
      } catch (e) { reject(e); }
    };
    s.onerror = () => reject(new Error('reader not loaded'));
    document.head.appendChild(s);
  });
  return zxingReady;
}

async function readQr(source) {
  const Z = await loadZxing();
  const r = await Z.readBarcodes(source, { formats: ['QRCode'], tryHarder: true, maxNumberOfSymbols: 1 });
  return r && r[0] && r[0].text ? r[0].text.trim() : '';
}

const CSS = `
.aq{margin:10px 0 4px;padding:14px 16px;border:2px solid #0A1428;border-left-width:6px;border-radius:0;background:#f7f9fc;font-size:.92em;line-height:1.45;color:#1d2a44}
.aq b{font-weight:700}.aq-st{display:flex;gap:8px;align-items:flex-start;margin-top:6px}
.aq-dot{flex:0 0 10px;height:10px;margin-top:5px;background:#9aa4b5}
.aq.ok{border-color:#059669;background:#eef9f2}.aq.ok .aq-dot{background:#2e9d5b}
.aq.warn{border-color:#D97706;background:#fff8ea}.aq.warn .aq-dot{background:#d99a1e}
.aq-acts{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
.aq-btn{font:inherit;font-weight:600;padding:8px 14px;border-radius:0;border:2px solid #0A1428;background:#fff;color:#0A1428;cursor:pointer}
.aq-btn:hover{background:#0A1428;color:#fff}
.aq label.aq-btn,.aq .aq-btn{text-transform:none;letter-spacing:normal;font-size:.95em;display:inline-block;margin:0}
.aq-note{margin-top:8px;color:#5b6577;font-size:.88em}
.aq-cam{position:fixed;inset:0;z-index:9999;background:rgba(6,14,30,.92);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:16px}
.aq-cam video{max-width:100%;max-height:70vh;border-radius:8px;background:#000}
.aq-cam p{color:#fff;margin:0;text-align:center;max-width:520px}
`;

export function attachAadhaarCheck({ mount, fileInput, typed, optional, member }) {
  if (!document.getElementById('aq-css')) {
    const st = document.createElement('style'); st.id = 'aq-css'; st.textContent = CSS; document.head.appendChild(st);
  }
  const box = document.createElement('div');
  box.className = 'aq';
  box.innerHTML = `
    <b>Aadhaar QR check</b>${optional ? ' <span style="color:#5b6577">(recommended, speeds up approval)</span>' : ''}
    <div class="aq-st"><span class="aq-dot"></span><span class="aq-msg">${fileInput ? 'Upload a clear photo of your Aadhaar card (the side with the QR code), a screenshot of e-Aadhaar, or the QR from the Aadhaar app. We read the QR code automatically.' : ''}</span></div>
    <div class="aq-acts">
      ${fileInput ? '' : '<label class="aq-btn">Choose photo or screenshot<input type="file" accept="image/*" hidden></label>'}
      <button type="button" class="aq-btn aq-scan">Scan the QR with camera</button>
    </div>
    <div class="aq-note">${member ? 'We read the QR code on your Aadhaar to confirm the card is genuine (UIDAI\'s digital signature) and that it matches the name and date of birth on your TAA profile. We keep only the result, never the Aadhaar number, address or photo from the card. For a child, the parent or guardian is agreeing to this.</div>' : `We read the QR code on the Aadhaar to confirm the card is genuine (UIDAI's digital signature) and that it matches the name, date of birth and Aadhaar number on this form. We keep only the result, never the Aadhaar number, address or photo from the card. For a child, the parent or guardian is agreeing to this. ${optional ? 'If you prefer not to, skip this step and TAA will check your details by hand.' : 'If the QR cannot be checked, TAA checks the card photo by hand instead.'}</div>`}`;
  mount.appendChild(box);
  const msg = box.querySelector('.aq-msg');
  const ownInput = box.querySelector('input[type=file]');
  const state = { qr: '', method: '', result: null, verified: false };

  function show(kind, html) { box.classList.remove('ok', 'warn'); if (kind) box.classList.add(kind); msg.innerHTML = html; }

  function explain(r) {
    if (!r || r.ok === false) return ['warn', (r && r.error) || 'The check could not be completed. TAA will check your Aadhaar by hand.'];
    if (r.status === 'verified') {
      const y = r.dob === 'year' ? ' (the card shows only the year of birth)' : '';
      return ['ok', `<b>Aadhaar verified.</b> The card is genuine (UIDAI signature) and its name, date of birth${y} and last 4 digits match this form.`];
    }
    if (r.status === 'mismatch') {
      const p = [];
      if (r.last4 === 'no') p.push('the Aadhaar number typed on this form is not the number on this card');
      if (r.name === 'no') p.push(`the name on the card${r.card_name ? ` (<b>${esc(r.card_name)}</b>)` : ''} does not match the name on this form`);
      if (r.dob === 'no') p.push(`the date of birth on the card${r.card_dob ? ` (<b>${fmt(r.card_dob)}</b>)` : ''} does not match the date on this form`);
      if (member) return ['warn', `The card is genuine, but ${(p.join('; ') || 'some details do not match').replace(/this form/g, 'your TAA profile').replace('typed on your TAA profile', 'on your TAA profile')}. TAA has been told and will look into it. If your profile has a mistake, contact TAA to correct it.`];
      return ['warn', `The card is genuine, but ${p.join('; ') || 'some details do not match'}. Please check what you typed. If the form is right, you can still submit: TAA will look into it.`];
    }
    if (r.status === 'old_qr') return ['warn', 'This Aadhaar has the older QR code, which cannot be verified. Use e-Aadhaar (downloaded from myaadhaar.uidai.gov.in) or the QR in the Aadhaar app, or submit as it is and TAA will check by hand.'];
    if (r.status === 'not_genuine') return ['warn', 'This QR code did not pass UIDAI\'s signature check. Please use the original card, e-Aadhaar or the Aadhaar app. You can still submit; TAA will check by hand.'];
    return ['warn', 'This is not an Aadhaar Secure QR code. Try another photo, or scan with the camera.'];
  }

  async function precheck() {
    if (!state.qr) return;
    if (member) {   // signed-in member: the server compares with the saved profile and stores the result
      show('', 'Checking with UIDAI\'s signature…');
      let r = null;
      try { r = await api.save(await member.getToken()); } catch (e) { r = null; }
      state.result = r; state.verified = !!(r && r.ok && r.status === 'verified');
      const [k, h] = explain(r); show(k, h);
      if (state.verified && member.onVerified) member.onVerified(r);
      return;
    }
    const t = typed();
    if (!t.name || !t.dob || !t.last4) { show('', 'QR code read. Fill in your name, date of birth and Aadhaar number and we will compare them.'); return; }
    show('', 'Checking with UIDAI\'s signature…');
    try {
      const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 20000);
      const r = await (await fetch(VERIFY_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctl.signal, body: JSON.stringify({ qr: state.qr, name: t.name, dob: t.dob, last4: t.last4 }) })).json();
      clearTimeout(tm);
      state.result = r; state.verified = !!(r.ok && r.status === 'verified');
      const [k, h] = explain(r); show(k, h);
    } catch (e) {
      state.result = null; state.verified = false;
      show('', 'QR code read. It will be checked when you register.');
    }
  }

  async function fromFile(file) {
    if (!file) return;
    if (!/^image\//.test(file.type)) { show('warn', 'Please use a photo or screenshot (JPG or PNG). For e-Aadhaar PDF, take a screenshot of the QR code.'); return; }
    show('', 'Reading the QR code…');
    try {
      const qr = await readQr(file);
      if (!qr) { state.qr = ''; state.verified = false; show('warn', 'Could not find the QR code in this picture. Take a sharper, closer photo of the QR, or scan it with the camera.'); return; }
      state.qr = qr; state.method = 'upload'; await precheck();
    } catch (e) { show('warn', 'The QR reader could not start on this device. Submit as it is; TAA will check by hand.'); }
  }

  async function scan() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { show('warn', 'This browser cannot use the camera here. Upload a photo instead.'); return; }
    const ov = document.createElement('div'); ov.className = 'aq-cam';
    ov.innerHTML = '<p>Hold the Aadhaar QR code inside the frame, about 15 to 20 cm away, in good light.</p><video playsinline muted></video><button type="button" class="aq-btn">Cancel</button>';
    document.body.appendChild(ov);
    const v = ov.querySelector('video'); let stream, stop = false;
    const close = () => { stop = true; if (stream) stream.getTracks().forEach(t => t.stop()); ov.remove(); };
    ov.querySelector('button').onclick = close;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } } });
      v.srcObject = stream; await v.play(); await loadZxing();
      const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
      while (!stop) {
        if (v.videoWidth) {
          c.width = v.videoWidth; c.height = v.videoHeight; x.drawImage(v, 0, 0);
          const qr = await readQr(x.getImageData(0, 0, c.width, c.height)).catch(() => '');
          if (qr) { close(); state.qr = qr; state.method = 'scan'; await precheck(); return; }
        }
        await new Promise(r => setTimeout(r, 250));
      }
    } catch (e) { close(); show('warn', 'The camera could not be opened. Allow camera access, or upload a photo instead.'); }
  }

  (fileInput || ownInput).addEventListener('change', e => fromFile(e.target.files && e.target.files[0]));
  box.querySelector('.aq-scan').addEventListener('click', scan);
  // compare again when the person corrects the form
  ['first_name', 'last_name', 'dob', 'aadhaar'].forEach(n => {
    const el = document.querySelector(`[name="${n}"]`); if (el) el.addEventListener('change', () => { if (state.qr) precheck(); });
  });

  const api = {
    get verified() { return state.verified; },
    get attempted() { return !!state.qr; },
    async save(idToken) {
      // never holds up registration: gives up after 15 seconds (the Admin then checks by hand)
      const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 15000);
      try {
        const r = await fetch(VERIFY_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctl.signal,
          body: JSON.stringify({ idToken, qr: state.qr || '', method: state.method }) });
        return await r.json();
      } catch (e) { return null; } finally { clearTimeout(t); }
    }
  };
  return api;
}

function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function fmt(iso) { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso); return m ? `${m[3]}-${m[2]}-${m[1]}` : esc(iso); }
