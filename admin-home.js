/*
 * Admin "Today": what is waiting for TAA, counted from the records the admin page already loads
 * (members and competitions), plus the two request lists. Each box opens the section that deals with it.
 * The sidebar shows the same counts next to People items.
 */
import { collection, getDocs, query, where } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-firestore.js";

const MEMBER_ROLES = ['Athlete', 'Coach', 'Official'];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function open(tab) {
  const n = document.querySelector(`.nav-item[onclick*="'${tab}'"]`);
  if (n) n.click();
}

function badge(id, n) {
  const el = document.getElementById('cnt-' + id);
  if (!el) return;
  el.hidden = !n; el.textContent = n > 99 ? '99+' : String(n || '');
}

function day(d) { return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }); }
const MON = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
function monthStart(v) { const m = /^([A-Za-z]{3})[a-z]*\s+(\d{4})$/.exec(String(v || '').trim()); if (!m) return null; const i = MON.indexOf(m[1].toUpperCase()); return i < 0 ? null : new Date(+m[2], i, 1); }
function parseDate(v) {
  if (!v) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v));
  if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
  const d = new Date(v); return isNaN(d) ? null : d;
}

async function countRequests() {
  let dc = 0, roles = 0;
  try { const s = await getDocs(collection(window.db, 'district_change_requests')); s.forEach(d => { if ((d.data().status || 'Pending') === 'Pending') dc++; }); } catch (e) { dc = null; }
  try { const s = await getDocs(query(collection(window.db, 'role_profiles'), where('status', '==', 'Pending'))); roles = s.size; } catch (e) { roles = null; }
  return { dc, roles };
}

let busy = false;
async function refresh() {
  if (busy) return; busy = true;
  try {
    // wait for the page's own loading (members and competitions)
    for (let i = 0; i < 60 && !(window.cloudUsersCache && window.cloudUsersCache.length) ; i++) await new Promise(r => setTimeout(r, 500));
    const users = (window.cloudUsersCache || []).filter(u => MEMBER_ROLES.includes(u.role));
    const pending = users.filter(u => (u.status || 'Pending') === 'Pending');
    const dob = users.filter(u => u.role === 'Athlete' && (u.dob_status || 'Pending') === 'Pending');
    const aadhaar = users.filter(u => !(u.aadhaar_check && u.aadhaar_check.status === 'verified'));
    const aadhaarFlag = users.filter(u => u.aadhaar_check && ['mismatch', 'not_genuine'].includes(u.aadhaar_check.status));
    const afiFlag = users.filter(u => /check by hand/i.test(u.afi_check || ''));
    const state = users.filter(u => u.role === 'Official' && u.uid_type === 'state');
    const { dc, roles } = await countRequests();

    badge('pending', pending.length); badge('dob', dob.length); badge('dc', dc || 0); badge('roles', roles || 0);

    const tiles = [
      { n: pending.length, t: 'New registrations', s: 'Waiting for approval', tab: 'tab-database', hot: pending.length > 0 },
      { n: dob.length, t: 'Date of birth checks', s: 'Birth certificates to check', tab: 'tab-dob', hot: dob.length > 0 },
      { n: afiFlag.length + aadhaarFlag.length, t: 'Flagged details', s: `${afiFlag.length} AFI UID, ${aadhaarFlag.length} Aadhaar to check by hand`, tab: 'tab-database', hot: (afiFlag.length + aadhaarFlag.length) > 0 },
      { n: dc == null ? '–' : dc, t: 'District changes', s: 'Requests to decide', tab: 'tab-district-change', hot: dc > 0 },
      { n: roles == null ? '–' : roles, t: 'Role requests', s: 'Extra roles to approve', tab: 'tab-role-requests', hot: roles > 0 },
      { n: aadhaar.length, t: 'Aadhaar not verified', s: 'Members who have not done the QR check', tab: 'tab-database', hot: false },
      { n: state.length, t: 'Officials on a TGTO ID', s: 'No AFI ID yet. Download the list for AFI in Members', tab: 'tab-database', hot: false }
    ];
    document.getElementById('adTiles').innerHTML = tiles.map(x =>
      `<button type="button" class="ad-tile${x.hot ? ' hot' : ''}" data-tab="${x.tab}"><b>${esc(x.n)}</b><span>${esc(x.t)}</span><small>${esc(x.s)}</small></button>`).join('');
    document.querySelectorAll('#adTiles .ad-tile').forEach(b => b.addEventListener('click', () => open(b.dataset.tab)));

    // members by role
    const by = r => users.filter(u => u.role === r);
    const ok = r => by(r).filter(u => ['Approved', 'Verified'].includes(u.status)).length;
    document.getElementById('adMembers').innerHTML = MEMBER_ROLES.map(r =>
      `<div class="ad-row"><span>${r === 'Coach' ? 'Coaches' : r + 's'}</span><b>${by(r).length}</b><small>${ok(r)} approved</small></div>`).join('') +
      `<div class="ad-row"><span>Aadhaar verified</span><b>${users.length - aadhaar.length}</b><small>of ${users.length} members</small></div>`;

    // next meets
    const today = new Date(); today.setHours(0, 0, 0, 0); const monthAgo = new Date(today.getFullYear(), today.getMonth(), 1);
    const full = t => ((window.TAA_CALENDAR || []).find(c => c.title === t) || {}).fullDate;
    const meets = (window.meetsCache || []).map(m => ({ m, d: parseDate(m.startDate) || parseDate(full(m.title)) || monthStart(m.date) }))
      .filter(x => x.d && (x.d >= today || (x.d >= monthAgo && !x.m.startDate && !full(x.m.title))) && !/cancel|complet/i.test(x.m.status || '')).sort((a, b) => a.d - b.d).slice(0, 4);
    document.getElementById('adMeets').innerHTML = meets.length ? meets.map(x =>
      `<div class="ad-row"><span>${esc(x.m.title)}</span><small>${day(x.d)}${x.m.venue ? ' · ' + esc(x.m.venue) : ''}</small></div>`).join('')
      : '<p class="ad-load">No meets coming up in the calendar.</p>';
    document.getElementById('adMeets').insertAdjacentHTML('beforeend', '<button type="button" class="ad-more" id="adCal">Open the calendar</button>');
    document.getElementById('adCal').onclick = () => open('tab-calendar');

    const h = new Date().getHours(), name = (window.currentUser && window.currentUser.first_name) || '';
    document.getElementById('adHello').textContent = (h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening') + (name ? ', ' + name : '');
  } finally { busy = false; }
}

window.TAA_ADMIN_HOME = { refresh };
// first load, once the admin page has signed in and loaded its data
(function wait(t0) {
  if (window.currentUser && window.db) return refresh();
  if (Date.now() - t0 < 60000) setTimeout(() => wait(t0), 400);
})(Date.now());
