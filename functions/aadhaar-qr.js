/**
 * Aadhaar Secure QR: read and check UIDAI's digital signature (offline verification, no UIDAI licence needed).
 *  - The QR holds a long decimal number. As bytes it is a gzip file; inside are fields separated by byte 255,
 *    then a small photo, then (old layout) e-mail/mobile hashes, and the last 256 bytes are UIDAI's RSA signature.
 *  - We check the signature against UIDAI's own published public certificates (uidai-certs.json, downloaded
 *    from uidai.gov.in on 8 Dec 2026). A QR that verifies cannot have been edited.
 *  - Only the name, date of birth, gender and the last 4 Aadhaar digits are read. Address and photo are ignored
 *    and nothing from the QR is stored except the result of the comparison.
 */
'use strict';
const zlib = require('zlib');
const crypto = require('crypto');
const CERTS = require('./uidai-certs.json');
const KEYS = Object.entries(CERTS).map(([name, pem]) => ({ name, key: crypto.createPublicKey(pem) }));

const FIELDS = ['email_mobile', 'reference_id', 'name', 'dob', 'gender'];

function digitsToBytes(s) {
  let hex = BigInt(s).toString(16);
  if (hex.length % 2) hex = '0' + hex;
  return Buffer.from(hex, 'hex');
}

function parse(qr) {
  qr = String(qr || '').trim();
  if (qr.startsWith('<?xml') || qr.startsWith('<PrintLetterBarcodeData')) return { kind: 'old' };   // old unsigned QR
  if (!/^\d{200,8000}$/.test(qr)) return { kind: 'unknown' };
  const raw = digitsToBytes(qr);
  if (raw[0] !== 0x1f || raw[1] !== 0x8b) return { kind: 'unknown' };
  const bytes = zlib.gunzipSync(raw, { maxOutputLength: 64 * 1024 });
  if (bytes.length <= 300) return { kind: 'unknown' };
  const signed = bytes.subarray(0, bytes.length - 256), signature = bytes.subarray(bytes.length - 256);
  let off = 0; const f = {};
  const m = /^V(\d+)$/.exec(signed.subarray(0, Math.max(0, signed.indexOf(255))).toString('latin1'));
  const names = m ? ['version', ...FIELDS] : FIELDS;
  for (const n of names) {
    const end = signed.indexOf(255, off);
    if (end < 0) return { kind: 'unknown' };
    f[n] = signed.subarray(off, end).toString('latin1').trim();
    off = end + 1;
  }
  let signedBy = null;
  for (const k of KEYS) {
    try { if (crypto.verify('sha256', signed, k.key, signature)) { signedBy = k.name; break; } } catch (e) { /* try the next key */ }
  }
  return {
    kind: 'secure', version: f.version || 'V1', genuine: !!signedBy, signedBy,
    last4: /^\d{4}/.test(f.reference_id) ? f.reference_id.slice(0, 4) : '',
    name: f.name, dob: f.dob, gender: f.gender
  };
}

/* ---- comparisons with what the person typed ---- */
const norm = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
function lev(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
// 'match': every typed word is on the card (or close, or an initial); 'close': most words; 'no': otherwise.
function nameMatch(typed, card) {
  const t = norm(typed).split(' ').filter(Boolean), c = norm(card).split(' ').filter(Boolean);
  if (!t.length || !c.length) return 'no';
  const hit = w => c.some(x => x === w || (w.length === 1 && x[0] === w) || (x.length === 1 && w[0] === x) ||
    (w.length > 3 && lev(w, x) <= (w.length > 6 ? 2 : 1)));
  const n = t.filter(hit).length;
  if (n === t.length) return 'match';
  if (n >= Math.ceil(t.length / 2) && n >= 1) return 'close';
  return lev(t.join(''), c.join('')) <= 2 ? 'close' : 'no';
}
// typed: YYYY-MM-DD from the form. card: DD-MM-YYYY, DD/MM/YYYY or just YYYY.
function dobMatch(typed, card) {
  const t = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(typed || ''));
  const s = String(card || '').trim();
  if (!t) return 'no';
  let m = /^(\d{2})[-/](\d{2})[-/](\d{4})$/.exec(s);
  if (m) return (m[3] === t[1] && m[2] === t[2] && m[1] === t[3]) ? 'match' : 'no';
  m = /^(\d{4})[-/](\d{2})[-/](\d{2})$/.exec(s);
  if (m) return (m[1] === t[1] && m[2] === t[2] && m[3] === t[3]) ? 'match' : 'no';
  if (/^\d{4}$/.test(s)) return s === t[1] ? 'year' : 'no';
  return 'no';
}
function cardDobIso(card) {
  const s = String(card || '').trim(); let m = /^(\d{2})[-/](\d{2})[-/](\d{4})$/.exec(s);
  if (m) return `${m[3]}-${m[2]}-${m[1]}`;
  m = /^(\d{4})[-/](\d{2})[-/](\d{2})$/.exec(s); if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  return /^\d{4}$/.test(s) ? s : '';
}

/** Full check. typed = { name, dob (YYYY-MM-DD), last4 }. Returns a small, storable result (no address, no photo). */
function check(qr, typed) {
  let p;
  try { p = parse(qr); } catch (e) { p = { kind: 'unknown' }; }
  if (p.kind === 'old') return { status: 'old_qr', note: 'This card has the old QR code without UIDAI signature. Use e-Aadhaar or the Aadhaar app.' };
  if (p.kind !== 'secure') return { status: 'unreadable', note: 'This is not an Aadhaar Secure QR code.' };
  if (!p.genuine) return { status: 'not_genuine', note: 'The QR code did not pass UIDAI\'s signature check.' };
  const r = {
    genuine: true, qr_version: p.version, signed_by: p.signedBy,
    last4: p.last4 && typed.last4 ? (p.last4 === typed.last4 ? 'match' : 'no') : 'missing',
    name: nameMatch(typed.name, p.name), dob: dobMatch(typed.dob, p.dob),
    card_name: String(p.name || '').slice(0, 80), card_dob: cardDobIso(p.dob)
  };
  r.status = (r.last4 === 'match' && r.name !== 'no' && (r.dob === 'match' || r.dob === 'year')) ? 'verified' : 'mismatch';
  return r;
}

module.exports = { parse, check, nameMatch, dobMatch };
