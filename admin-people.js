// Admin tools for looking at a member in full and for finding possible duplicate registrations.
// Loaded only by taa-admin.html. Admin-only: the database rules already restrict these reads to Admin accounts.
// Nothing here changes data unless the Admin presses a button, and nothing here ever shows a full Aadhaar number
// (the site never stores one: only the last 4 digits and a one-way hash).
import { collection, getDocs, getDoc, doc, query, where, limit, updateDoc } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-firestore.js";

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const isHttps = (u) => /^https:\/\//.test(String(u || ''));
const fullName = (u) => `${u.first_name || ''} ${u.last_name || ''}`.trim() || '(no name)';
const roleOf = (u) => u.role || u.regType || '';

// ---------- duplicate detection (pure functions, no network) ----------
const normName = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean).sort().join(' ');
const normText = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const normMobile = (s) => { const d = String(s || '').replace(/\D/g, ''); return d.length >= 10 ? d.slice(-10) : ''; };
const normEmail = (s) => {
  const e = String(s || '').trim().toLowerCase(); const at = e.lastIndexOf('@'); if (at < 1) return e;
  let local = e.slice(0, at), dom = e.slice(at + 1);
  if (dom === 'googlemail.com') dom = 'gmail.com';
  if (dom === 'gmail.com') local = local.split('+')[0].replace(/\./g, '');
  else local = local.split('+')[0];
  return local + '@' + dom;
};

const STRENGTH = { strong: 3, medium: 2, weak: 1 };

export function findDuplicates(users) {
  const buckets = new Map();
  const add = (key, strength, why, id) => { if (!buckets.has(key)) buckets.set(key, { strength, why, ids: [] }); buckets.get(key).ids.push(id); };
  users.forEach(u => {
    const id = u.id, name = normName(fullName(u)), father = normText(u.father_name), dob = String(u.dob || ''), dist = normText(u.district);
    const mob = normMobile(u.mobile), em = normEmail(u.email), a4 = String(u.aadhaar_last4 || '');
    if (name.length >= 4 && dob) add('n|' + name + '|' + dob, 'strong', 'Same name and date of birth', id);
    if (name.length >= 4 && father && dist) add('nf|' + name + '|' + father + '|' + dist, 'strong', "Same name, father's name and district", id);
    if (dob && father && dist) add('df|' + dob + '|' + father + '|' + dist, 'medium', "Same date of birth, father's name and district (name differs)", id);
    if (em) add('e|' + em, 'medium', 'Same email address once dots and + tags are ignored', id);
    if (a4 && dob) add('a4|' + a4 + '|' + dob, 'medium', 'Same Aadhaar last 4 digits and date of birth', id);
    if (mob) add('m|' + mob, 'weak', 'Same mobile number', id);
  });
  const byId = new Map(users.map(u => [u.id, u]));
  const pairs = new Map();
  buckets.forEach(b => {
    const ids = Array.from(new Set(b.ids)); if (ids.length < 2 || ids.length > 8) return;
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
      const a = ids[i] < ids[j] ? ids[i] : ids[j], c = ids[i] < ids[j] ? ids[j] : ids[i], k = a + '|' + c;
      if (!pairs.has(k)) pairs.set(k, { key: k, a, b: c, score: 0, reasons: [] });
      const p = pairs.get(k);
      if (b.why === 'Same email address once dots and + tags are ignored' && String(byId.get(a).email || '').toLowerCase() === String(byId.get(c).email || '').toLowerCase()) continue;
      if (!p.reasons.includes(b.why)) { p.reasons.push(b.why); p.score += STRENGTH[b.strength]; }
    }
  });
  const out = [];
  pairs.forEach(p => {
    if (!p.reasons.length) return;
    const A = byId.get(p.a), B = byId.get(p.b);
    p.sameRole = roleOf(A) === roleOf(B);
    // People may legitimately hold two roles on two accounts (the fallback before one-account-many-roles), so a match
    // across different roles counts for less than a match between two accounts with the same role.
    if (!p.sameRole) p.score = Math.max(1, p.score - 1);
    p.level = p.score >= 3 ? 'High' : p.score === 2 ? 'Medium' : 'Low';
    out.push(p);
  });
  return out.sort((x, y) => y.score - x.score || x.key.localeCompare(y.key));
}

// ---------- state ----------
let allUsers = [];
let dupPairs = [];
const dismissedKey = 'taa_dup_dismissed';
const dismissed = () => { try { return new Set(JSON.parse(localStorage.getItem(dismissedKey) || '[]')); } catch (e) { return new Set(); } };
const saveDismissed = (s) => { try { localStorage.setItem(dismissedKey, JSON.stringify(Array.from(s))); } catch (e) { /* storage unavailable */ } };

function setUsers(list) {
  allUsers = list.map(u => Object.assign({}, u));
  dupPairs = findDuplicates(allUsers);
}
async function ensureUsers() {
  if (allUsers.length) return;
  const snap = await getDocs(collection(window.db, 'users'));
  const list = []; snap.forEach(d => list.push({ id: d.id, ...d.data() }));
  setUsers(list);
}
const userById = (id) => allUsers.find(u => u.id === id);
const pairsFor = (id) => dupPairs.filter(p => (p.a === id || p.b === id) && !dismissed().has(p.key));

// ---------- styles ----------
const css = `
.pm-overlay{position:fixed;inset:0;background:rgba(10,20,40,.55);z-index:1000;display:none}
.pm-overlay.open{display:block}
.pm-panel{position:absolute;top:0;right:0;bottom:0;width:min(860px,100%);background:#f1f5f9;overflow-y:auto;box-shadow:-8px 0 30px rgba(0,0,0,.25)}
.pm-head{position:sticky;top:0;z-index:2;background:#0A1428;color:#fff;padding:16px 22px;display:flex;gap:14px;align-items:center}
.pm-head h2{font-family:'Montserrat',sans-serif;font-size:1.15em;margin:0}
.pm-head small{opacity:.75;display:block;margin-top:2px}
.pm-close{margin-left:auto;background:transparent;border:1px solid rgba(255,255,255,.5);color:#fff;padding:8px 14px;cursor:pointer;font-weight:700}
.pm-body{padding:20px 22px 60px}
.pm-card{background:#fff;border:1px solid #e2e8f0;border-radius:10px;padding:18px;margin-bottom:16px}
.pm-card h3{margin:0 0 12px;font-family:'Montserrat',sans-serif;font-size:.95em;text-transform:uppercase;letter-spacing:.04em;color:#0A1428;border-left:4px solid #FF8C00;padding-left:10px}
.pm-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px 18px}
.pm-f small{display:block;color:#64748b;font-size:.72em;font-weight:700;text-transform:uppercase;letter-spacing:.04em}
.pm-f b{display:block;color:#0f172a;font-weight:600;word-break:break-word;margin-top:2px}
.pm-top{display:flex;gap:18px;align-items:flex-start;flex-wrap:wrap}
.pm-photo{width:130px;height:160px;object-fit:cover;border:1px solid #cbd5e1;background:#e2e8f0}
.pm-nophoto{width:130px;height:160px;border:1px dashed #94a3b8;color:#64748b;display:flex;align-items:center;justify-content:center;text-align:center;font-size:.8em;padding:8px}
.pm-docs{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px}
.pm-doc{border:1px solid #e2e8f0;padding:8px;background:#f8fafc;font-size:.82em}
.pm-doc img{width:100%;height:110px;object-fit:cover;display:block;margin-bottom:6px;background:#e2e8f0}
.pm-doc a{font-weight:700;color:#0056b3}
.pm-chip{display:inline-block;padding:3px 9px;border-radius:20px;font-size:.72em;font-weight:700;margin:2px 4px 2px 0;background:#e2e8f0;color:#334155}
.pm-chip.red{background:#fee2e2;color:#991b1b}.pm-chip.amber{background:#fef3c7;color:#92400e}.pm-chip.green{background:#dcfce7;color:#166534}
.pm-warn{border-left:4px solid #dc2626;background:#fef2f2}
.pm-row{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
.pm-btn{border:0;padding:9px 14px;font-weight:700;cursor:pointer;background:#0056b3;color:#fff;font-size:.82em}
.pm-btn.alt{background:#fff;color:#0A1428;border:1px solid #0A1428}
.pm-btn.red{background:#dc2626}
.pm-msg{font-size:.85em;font-weight:700;margin-top:8px}
.pm-cmp{display:grid;grid-template-columns:1fr 1fr;gap:14px}
@media(max-width:700px){.pm-cmp{grid-template-columns:1fr}.pm-body{padding:14px 12px 60px}}
.pm-thumb{width:38px;height:46px;object-fit:cover;border:1px solid #cbd5e1;vertical-align:middle;margin-right:8px;background:#e2e8f0}
`;
const style = document.createElement('style'); style.textContent = css; document.head.appendChild(style);

const overlay = document.createElement('div'); overlay.className = 'pm-overlay'; overlay.innerHTML = '<div class="pm-panel" id="pmPanel" role="dialog" aria-modal="true"></div>';
document.addEventListener('DOMContentLoaded', () => document.body.appendChild(overlay));
if (document.body) document.body.appendChild(overlay);
overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
function close() { overlay.classList.remove('open'); }
function show(html) { document.getElementById('pmPanel').innerHTML = html; overlay.classList.add('open'); document.getElementById('pmPanel').scrollTop = 0; }

// ---------- field labelling ----------
const LABELS = {
  first_name: 'First name', last_name: 'Last name', father_name: "Father's name", gender: 'Gender', dob: 'Date of birth', blood_group: 'Blood group',
  district: 'District', academy: 'Academy', afi_uid: 'AFI ID', role: 'Role', regType: 'Registered as', status: 'Status', timestamp: 'Registered on',
  mobile: 'Mobile', email: 'Email', address: 'Address', pincode: 'Pincode', guardian_name: 'Parent / guardian', consent_guardian: 'Guardian agreed',
  aadhaar_last4: 'Aadhaar (last 4 digits only)', dob_status: 'Date of birth check', dob_verified_by: 'Verified by (account ID)', dob_verified_at: 'Verified on',
  dob_reject_reason: 'Sent back because', dob_changed_from: 'Date of birth changed from', dob_changed_at: 'Date of birth changed on', dob_changed_by: 'Changed by (account ID)',
  event: 'Events', specialty: 'Specialisation', level: 'Level', experience: 'Years of experience', coaching_place: 'Coaching place', official_type: 'Official category',
  current_coach_id: 'Coach AFI ID', coaching_start_date: 'Coaching since', school: 'School / college', class: 'Class', pb: 'Personal best',
  photo_url: 'Photograph', aadhaar_proof_url: 'Aadhaar document', dob_proof_url: 'Birth certificate', pending_certification_url: 'Certificate sent for review (not yet checked)',
  pending_certification_uploaded_at: 'Certificate sent on', uid: 'Account ID',
  aadhaar_check: 'Aadhaar QR check (UIDAI signature)',
  afi_check: 'AFI UID check',
  uid_type: 'ID type (afi = AFI ID, state = TAA state ID)',
  state_uid: 'TAA state ID (TGTO)',
  state_uid_at: 'State ID issued',
  afi_added_at: 'AFI ID added after the state ID', afi_name: 'Name on Indian Athletics', afi_state: 'State on Indian Athletics', afi_level: 'Level on Indian Athletics'
};
const label = (k) => LABELS[k] || k.replace(/_/g, ' ').replace(/^./, c => c.toUpperCase());
const HIDE = new Set(['password', 'aadhaar', 'coaching_history', 'id']);
const GROUPS = [
  ['Identity', ['first_name', 'last_name', 'father_name', 'gender', 'dob', 'blood_group', 'district', 'academy', 'school', 'class']],
  ['Contact', ['mobile', 'email', 'address', 'pincode']],
  ['Registration', ['role', 'regType', 'afi_uid', 'afi_check', 'afi_name', 'afi_state', 'afi_level', 'status', 'timestamp', 'event', 'specialty', 'level', 'official_type', 'experience', 'coaching_place', 'pb', 'current_coach_id', 'coaching_start_date']],
  ['Parent or guardian (under 18)', ['guardian_name', 'consent_guardian']],
  ['Aadhaar', ['aadhaar_last4', 'aadhaar_check']],
  ['Date of birth check and history', ['dob_status', 'dob_verified_by', 'dob_verified_at', 'dob_reject_reason', 'dob_changed_from', 'dob_changed_at', 'dob_changed_by']]
];
function val(v) {
  if (v === null || v === undefined || v === '') return '<span style="color:#94a3b8;">Not given</span>';
  if (Array.isArray(v)) return esc(v.join(', ')) || '<span style="color:#94a3b8;">Not given</span>';
  if (typeof v === 'object' && v.status && v.checkedAt) return aadhaarCheckHtml(v);
  if (typeof v === 'object') return esc(JSON.stringify(v));
  if (v === true) return 'Yes'; if (v === false) return 'No';
  return esc(v);
}
// Aadhaar QR check result, in plain words for the Admin
function aadhaarCheckHtml(c) {
  const word = { match: 'matches', close: 'close (spelling differs slightly)', year: 'year of birth matches (card shows only the year)', no: 'does NOT match', missing: 'not on the card' };
  const head = {
    verified: '<span style="color:#15803d;">Verified: genuine card, details match</span>',
    mismatch: '<span style="color:#b45309;">Genuine card, but details do not match</span>',
    not_genuine: '<span style="color:#b91c1c;">QR failed UIDAI signature check</span>',
    old_qr: '<span style="color:#b45309;">Old Aadhaar QR (cannot be verified), check by hand</span>',
    unreadable: '<span style="color:#b45309;">Not an Aadhaar QR, check by hand</span>',
    not_checked: '<span style="color:#64748b;">Not checked (no QR given), check by hand</span>'
  }[c.status] || esc(c.status);
  const parts = [];
  if (c.genuine) {
    if (c.name) parts.push('Name ' + (word[c.name] || c.name));
    if (c.dob) parts.push('Date of birth ' + (word[c.dob] || c.dob) + (c.dob === 'no' && c.card_dob ? ' (card: ' + esc(c.card_dob) + ')' : ''));
    if (c.last4) parts.push('Aadhaar last 4 ' + (word[c.last4] || c.last4));
  }
  const when = c.checkedAt ? new Date(c.checkedAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '';
  return head + (parts.length ? '<br><span style="font-weight:400;">' + esc(parts.join(' · ')) + '</span>' : '') +
    '<br><span style="font-weight:400;color:#64748b;">' + esc([c.method, when].filter(Boolean).join(', ')) + '</span>';
}
const field = (k, v) => `<div class="pm-f"><small>${esc(label(k))}</small><b>${val(v)}</b></div>`;

function docsHtml(obj) {
  const keys = Object.keys(obj).filter(k => /_url$/.test(k) && isHttps(obj[k]));
  if (!keys.length) return '<p style="color:#64748b;margin:0;">No documents uploaded.</p>';
  return '<div class="pm-docs">' + keys.map(k => `<div class="pm-doc"><img src="${esc(obj[k])}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.style.display='none'"><a href="${esc(obj[k])}" target="_blank" rel="noopener noreferrer">${esc(label(k))}</a></div>`).join('') + '</div>';
}
function fieldsHtml(obj) {
  const used = new Set(); let html = '';
  GROUPS.forEach(([title, keys]) => {
    const present = keys.filter(k => k in obj || (title === 'Identity' || title === 'Contact'));
    // show identity and contact always (so a gap is visible); other groups only when something is there
    const shown = (title === 'Identity' || title === 'Contact') ? keys : keys.filter(k => k in obj);
    shown.forEach(k => used.add(k));
    if (!shown.length) return;
    html += `<div class="pm-card"><h3>${esc(title)}</h3><div class="pm-grid">${shown.map(k => field(k, obj[k])).join('')}</div></div>`;
  });
  const rest = Object.keys(obj).filter(k => !used.has(k) && !HIDE.has(k) && !/_url$/.test(k));
  if (rest.length) html += `<div class="pm-card"><h3>Other registration details</h3><div class="pm-grid">${rest.map(k => field(k, obj[k])).join('')}</div></div>`;
  return html;
}

// ---------- full record ----------
async function openMember(id) {
  show('<div class="pm-body">Loading the full record...</div>');
  try { await ensureUsers(); } catch (e) { console.error(e); }
  let u = userById(id);
  if (!u) { try { const s = await getDoc(doc(window.db, 'users', id)); if (s.exists()) u = { id, ...s.data() }; } catch (e) { console.error(e); } }
  if (!u) { show('<div class="pm-body"><div class="pm-card">This member could not be loaded.</div><button class="pm-btn alt" onclick="window.TAA_PEOPLE.close()">Close</button></div>'); return; }

  const safe = async (fn, fallback) => { try { return await fn(); } catch (e) { console.warn(e); return fallback; } };
  const [pub, roles, dc, entries, claim] = await Promise.all([
    safe(async () => { const s = await getDoc(doc(window.db, 'public_profiles', id)); return s.exists() ? s.data() : null; }, undefined),
    safe(async () => { const s = await getDocs(query(collection(window.db, 'role_profiles'), where('uid', '==', id))); const a = []; s.forEach(d => a.push({ id: d.id, ...d.data() })); return a; }, undefined),
    safe(async () => { const s = await getDoc(doc(window.db, 'district_change_requests', id)); return s.exists() ? s.data() : null; }, undefined),
    safe(async () => { const s = await getDocs(query(collection(window.db, 'meet_entries'), where('athleteUid', '==', id), limit(50))); const a = []; s.forEach(d => a.push({ id: d.id, ...d.data() })); return a; }, undefined),
    safe(async () => { if (!u.afi_uid) return null; const s = await getDoc(doc(window.db, 'afi_uid_index', String(u.afi_uid))); return s.exists() ? s.data() : null; }, undefined)
  ]);

  const dups = pairsFor(id);
  const dupHtml = dups.length ? `<div class="pm-card pm-warn"><h3>Possible duplicates (${dups.length})</h3>` + dups.map(p => {
    const other = userById(p.a === id ? p.b : p.a); if (!other) return '';
    return `<div style="margin-bottom:10px;"><span class="pm-chip ${p.level === 'High' ? 'red' : p.level === 'Medium' ? 'amber' : ''}">${esc(p.level)}</span><b>${esc(fullName(other))}</b> · ${esc(other.afi_uid || 'no AFI ID')} · ${esc(roleOf(other))} · ${esc(other.district || '')}<br><small>${p.reasons.map(esc).join('; ')}</small><br>
      <button class="pm-btn alt" style="margin-top:6px;" onclick="window.TAA_PEOPLE.compare('${esc(p.a)}','${esc(p.b)}')">Compare side by side</button></div>`;
  }).join('') + '</div>' : '';

  const claimHtml = claim === undefined ? '' : claim === null
    ? (u.afi_uid ? '<span class="pm-chip amber">No claim record for this AFI ID</span>' : '')
    : (claim.claimedBy === id ? '<span class="pm-chip green">AFI ID claimed by this account</span>' : claim.claimedBy ? '<span class="pm-chip red">AFI ID claim held by a DIFFERENT account</span>' : '<span class="pm-chip">AFI ID claimed (older record)</span>');

  const st = u.status || 'Pending';
  const statusOpts = ['Pending', 'Approved', 'Verified', 'Rejected', 'Suspended'].map(s => `<option ${s === st ? 'selected' : ''}>${s}</option>`).join('');
  const rolesHtml = roles === undefined ? '' : roles.length ? `<div class="pm-card"><h3>Extra roles on this account</h3>` + roles.map(r => `<div style="margin-bottom:14px;"><b>${esc(r.role)}</b> · ${esc(r.afi_uid || '')} · <span class="pm-chip">${esc(r.status || '')}</span><div class="pm-grid" style="margin-top:8px;">${Object.keys(r).filter(k => !HIDE.has(k) && !/_url$/.test(k) && !['uid', 'role', 'afi_uid', 'status'].includes(k)).map(k => field(k, r[k])).join('')}</div>${docsHtml(r)}</div>`).join('') + '</div>' : '';
  const dcHtml = dc ? `<div class="pm-card"><h3>District change request</h3><div class="pm-grid">${['fromDistrict', 'toDistrict', 'status', 'reason', 'requestedAt', 'decisionNote'].map(k => field(k, dc[k])).join('')}</div></div>` : '';
  const entriesHtml = entries && entries.length ? `<div class="pm-card"><h3>Meet entries (${entries.length})</h3>${entries.map(e => `<div style="padding:6px 0;border-top:1px solid #e2e8f0;"><b>${esc(e.meetTitle || e.meetId || '')}</b><br><small>${esc([].concat(e.events || e.event || []).join(', '))}${e.bib ? ' · BIB ' + esc(e.bib) : ''}</small></div>`).join('')}</div>` : '';

  show(`
    <div class="pm-head"><div><h2>${esc(fullName(u))}</h2><small>${esc(roleOf(u))} · ${esc(u.afi_uid || 'no AFI ID')} · ${esc(u.district || 'no district')}</small></div><button class="pm-close" onclick="window.TAA_PEOPLE.close()">Close</button></div>
    <div class="pm-body">
      <div class="pm-card"><div class="pm-top">
        ${isHttps(u.photo_url) ? `<a href="${esc(u.photo_url)}" target="_blank" rel="noopener noreferrer"><img class="pm-photo" src="${esc(u.photo_url)}" alt="Photograph" referrerpolicy="no-referrer"></a>` : '<div class="pm-nophoto">No photograph uploaded</div>'}
        <div style="flex:1;min-width:230px;">
          <div class="pm-row"><span class="pm-chip ${/Approved|Verified/.test(st) ? 'green' : /Rejected|Suspended/.test(st) ? 'red' : 'amber'}">${esc(st)}</span>${u.dob_status ? `<span class="pm-chip ${u.dob_status === 'Verified' ? 'green' : u.dob_status === 'Rejected' ? 'red' : 'amber'}">Birth date: ${esc(u.dob_status)}</span>` : ''}${claimHtml}
            ${pub === undefined ? '' : pub ? `<span class="pm-chip ${/Approved|Verified/.test(pub.status || '') ? 'green' : 'amber'}">Public listing: ${esc(pub.status || 'shown')}</span>` : '<span class="pm-chip">No public listing</span>'}</div>
          <div class="pm-row" style="margin-top:14px;">
            <select id="pmStatus" class="form-control" style="max-width:170px;padding:8px;">${statusOpts}</select>
            <button class="pm-btn" onclick="window.TAA_PEOPLE.setStatus('${esc(id)}')">Save status</button>
            ${u.role === 'Athlete' && u.afi_uid ? `<button class="pm-btn" data-afi="${esc(u.afi_uid)}" data-name="${esc(fullName(u))}" onclick="window.TAA_PEOPLE.afiCheck(this)">Check AFI UID</button>` : ''}
            ${u.role === 'Official' && !u.afi_uid && !u.state_uid ? `<button class="pm-btn" data-id="${esc(id)}" onclick="window.TAA_PEOPLE.issueState(this)">Issue state ID (TGTO)</button>` : ''}
            <button class="pm-btn red" id="pmRemove" data-id="${esc(id)}" data-name="${esc(fullName(u))}" data-afi="${esc(u.afi_uid || '')}" onclick="window.removeMember(this)">Remove member</button>
          </div>
          <div class="pm-msg" id="pmMsg"></div>
          <p style="font-size:.8em;color:#64748b;margin:10px 0 0;">Edit the details themselves from the Edit Profile button in the Member Database. Removing a member deletes the account for good.</p>
        </div>
      </div></div>
      ${dupHtml}
      <div class="pm-card"><h3>Documents</h3>${docsHtml(u)}</div>
      ${fieldsHtml(u)}
      ${rolesHtml}${dcHtml}${entriesHtml}
    </div>`);
}

async function setStatus(id) {
  const sel = document.getElementById('pmStatus'), msg = document.getElementById('pmMsg'); if (!sel) return;
  const status = sel.value, u = userById(id) || {};
  const say = (t, ok) => { msg.textContent = t; msg.style.color = ok ? '#047857' : '#b91c1c'; };
  if (!confirm(`Set ${fullName(u)} to "${status}"?`)) return;
  try {
    await updateDoc(doc(window.db, 'users', id), { status });
    try { await updateDoc(doc(window.db, 'public_profiles', id), { status, ...(isHttps(u.photo_url) ? { photo_url: u.photo_url } : {}) }); } catch (e) { console.warn('Public listing not updated', e); }
    if (u) u.status = status;
    say('Saved.', true);
    if (window.renderAdminUsers) window.renderAdminUsers();
  } catch (e) { console.error(e); say('Could not save. Nothing was changed.', false); }
}

// ---------- compare ----------
function summary(u) {
  return `<div class="pm-card">
    <div class="pm-top">${isHttps(u.photo_url) ? `<a href="${esc(u.photo_url)}" target="_blank" rel="noopener noreferrer"><img class="pm-photo" src="${esc(u.photo_url)}" alt="" referrerpolicy="no-referrer"></a>` : '<div class="pm-nophoto">No photograph</div>'}
    <div><h3 style="border:0;padding:0;">${esc(fullName(u))}</h3><span class="pm-chip">${esc(roleOf(u))}</span><span class="pm-chip">${esc(u.status || '')}</span></div></div>
    <div class="pm-grid" style="margin-top:12px;grid-template-columns:1fr 1fr;">${['afi_uid', 'dob', 'father_name', 'district', 'academy', 'mobile', 'email', 'aadhaar_last4', 'timestamp'].map(k => field(k, u[k])).join('')}</div>
    <div style="margin-top:12px;">${docsHtml(u)}</div>
    <div class="pm-row" style="margin-top:12px;"><button class="pm-btn alt" onclick="window.TAA_PEOPLE.open('${esc(u.id)}')">Full record</button></div></div>`;
}
async function compare(a, b) {
  try { await ensureUsers(); } catch (e) { console.error(e); }
  const A = userById(a), B = userById(b);
  if (!A || !B) return show('<div class="pm-body">One of the two members could not be loaded.</div>');
  const p = dupPairs.find(x => x.key === (a < b ? a + '|' + b : b + '|' + a));
  show(`<div class="pm-head"><div><h2>Compare two registrations</h2><small>${p ? esc(p.level) + ' · ' + p.reasons.map(esc).join('; ') : ''}</small></div><button class="pm-close" onclick="window.TAA_PEOPLE.close()">Close</button></div>
    <div class="pm-body"><div class="pm-cmp">${summary(A)}${summary(B)}</div>
    <p style="font-size:.85em;color:#475569;">Look at the photographs, the birth certificates and the dates of birth. If they are the same person, keep the older registration and remove the other from its Full record (Remove member).</p></div>`);
}

// ---------- duplicate check tab ----------
async function loadDuplicates() {
  const body = document.getElementById('dupBody'); if (!body) return;
  body.innerHTML = '<tr><td colspan="5" style="text-align:center;">Checking all members...</td></tr>';
  allUsers = [];
  try { await ensureUsers(); } catch (e) { console.error(e); body.innerHTML = '<tr><td colspan="5" style="text-align:center;color:#b91c1c;">Could not load the members. Please refresh.</td></tr>'; return; }
  renderDuplicates();
}
function renderDuplicates() {
  const body = document.getElementById('dupBody'); if (!body) return;
  const lvl = document.getElementById('dupLevel').value, showHidden = document.getElementById('dupHidden').checked, q = document.getElementById('dupSearch').value.trim().toLowerCase();
  const hid = dismissed();
  const rows = dupPairs.filter(p => (lvl === 'All' || p.level === lvl) && (showHidden || !hid.has(p.key)) && (!q || [userById(p.a), userById(p.b)].some(u => u && `${fullName(u)} ${u.afi_uid || ''} ${u.mobile || ''}`.toLowerCase().includes(q))));
  document.getElementById('dupCounts').textContent = `${dupPairs.filter(p => !hid.has(p.key) && p.level === 'High').length} high · ${dupPairs.filter(p => !hid.has(p.key) && p.level === 'Medium').length} medium · ${dupPairs.filter(p => !hid.has(p.key) && p.level === 'Low').length} low, among ${allUsers.length} accounts`;
  const cell = (u) => u ? `${isHttps(u.photo_url) ? `<img class="pm-thumb" src="${esc(u.photo_url)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.style.display='none'">` : ''}<b>${esc(fullName(u))}</b><br><small>${esc(u.afi_uid || 'no AFI ID')} · ${esc(roleOf(u))} · ${esc(u.district || '')}<br>${esc(u.dob || 'no DOB')}</small>` : '';
  body.innerHTML = rows.length ? rows.map(p => `<tr>
      <td><span class="pm-chip ${p.level === 'High' ? 'red' : p.level === 'Medium' ? 'amber' : ''}">${esc(p.level)}</span>${p.sameRole ? '' : '<br><small>different roles</small>'}</td>
      <td>${cell(userById(p.a))}</td><td>${cell(userById(p.b))}</td>
      <td><small>${p.reasons.map(esc).join('<br>')}</small></td>
      <td><button class="pm-btn" onclick="window.TAA_PEOPLE.compare('${esc(p.a)}','${esc(p.b)}')">Compare</button>
          <button class="pm-btn alt" style="margin-top:6px;" onclick="window.TAA_PEOPLE.dismiss('${esc(p.key)}')">${hid.has(p.key) ? 'Show again' : 'Not a duplicate'}</button></td></tr>`).join('')
    : '<tr><td colspan="5" style="text-align:center;padding:20px;color:#64748b;">No possible duplicates in this view.</td></tr>';
}
function dismiss(key) { const s = dismissed(); if (s.has(key)) s.delete(key); else s.add(key); saveDismissed(s); renderDuplicates(); }

// Admin: look a member's AFI UID up on the public Indian Athletics athlete search.
async function afiCheck(btn) {
  const uid = btn.dataset.afi, name = btn.dataset.name || '', old = btn.textContent;
  btn.disabled = true; btn.textContent = 'Checking...';
  try {
    const o = await fetch('https://asia-south1-taa-portal-v3.cloudfunctions.net/checkAfiUid', { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ uid }) }).then(r => r.json());
    if (!o.ok) alert('Indian Athletics could not be reached. Try again in a minute.');
    else if (o.format === false) alert(`${uid} is not an AFI UID (an AFI UID is 4 letters and 6 numbers). Ask ${name} for the UID printed on their AFI ID.`);
    else if (!o.found) alert(`${uid} was not found on Indian Athletics.`);
    else alert(`${uid} on Indian Athletics:\n${o.name}\n${[o.state, o.group].filter(Boolean).join(' · ')}\n\nRegistered here as: ${name}`);
  } catch (e) { alert('Indian Athletics could not be reached. Try again in a minute.'); }
  btn.disabled = false; btn.textContent = old;
}

// Admin: issue a TGTO state ID for an official who registered without an AFI ID (if the automatic step failed).
async function issueState(btn) {
  btn.disabled = true; const old = btn.textContent; btn.textContent = 'Issuing...';
  try {
    const r = await (await fetch('https://asia-south1-taa-portal-v3.cloudfunctions.net/issueStateUid', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken: await window.auth.currentUser.getIdToken(), targetUid: btn.dataset.id }) })).json();
    if (r && r.ok) { alert('State ID issued: ' + r.stateUid); const u = userById(btn.dataset.id); if (u) { u.afi_uid = r.stateUid; u.state_uid = r.stateUid; u.uid_type = 'state'; } btn.remove(); }
    else { alert((r && r.error) || 'Could not issue it now.'); btn.disabled = false; btn.textContent = old; }
  } catch (e) { alert('Could not reach the server. Try again.'); btn.disabled = false; btn.textContent = old; }
}

// Admin: download the officials who are on a TAA state ID, to send to AFI.
function exportStateList() {
  const rows = (window.cloudUsersCache && window.cloudUsersCache.length ? window.cloudUsersCache : allUsers)
    .filter(u => u.role === 'Official' && u.uid_type === 'state');
  if (!rows.length) return alert('No officials are on a TAA state ID right now.');
  const head = ['S.No', 'TAA state ID', 'First name', 'Last name', 'Date of birth', 'Gender', 'District', 'Official type', 'Level', 'Specialty', 'Exam date', 'Mobile', 'Email', 'Registered on'];
  const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const lines = [head.map(q).join(',')].concat(rows.sort((a, b) => String(a.state_uid).localeCompare(String(b.state_uid))).map((u, i) =>
    [i + 1, u.state_uid, u.first_name, u.last_name, u.dob, u.gender, u.district, u.official_type, u.level, u.specialty, u.exam_date, u.mobile, u.email, String(u.timestamp || '').slice(0, 10)].map(q).join(',')));
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv' }));
  a.download = `TAA-officials-without-AFI-ID-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a); a.click(); a.remove();
}
// put the download button next to the member Export button
(function addStateBtn(t0) {
  const ex = document.querySelector('button[onclick*="exportFullExcel"]');
  if (!ex) { if (Date.now() - t0 < 20000) setTimeout(() => addStateBtn(t0), 500); return; }
  if (document.getElementById('stateListBtn')) return;
  const b = document.createElement('button'); b.id = 'stateListBtn'; b.className = 'btn btn-excel'; b.style.marginLeft = '8px';
  b.textContent = 'Officials without AFI ID (list for AFI)'; b.onclick = exportStateList; ex.insertAdjacentElement('afterend', b);
})(Date.now());

window.TAA_PEOPLE = {
  afiCheck, issueState, exportStateList, open: openMember, compare, close, setStatus, setUsers, loadDuplicates, renderDuplicates, dismiss,
  flagCount: (id) => pairsFor(id).length,
  flagLevel: (id) => { const p = pairsFor(id); return p.length ? p[0].level : ''; },
  firstPair: (id) => { const p = pairsFor(id); return p.length ? p[0] : null; }
};
