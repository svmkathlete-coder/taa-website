// Shared helpers for meet results: reading a results CSV, turning marks into numbers that can be
// ranked, and counting district medals. Used by the admin results import and the public pages.

const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };

// 11-04-2026, 11/4/2026, 2026-04-11 or "11 Apr 2026" -> "2026-04-11"; anything else (or an impossible date) -> ""
export function parseDate(text) {
    const s = String(text == null ? '' : text).trim();
    let y, m, d, x;
    if ((x = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s))) { y = +x[1]; m = +x[2]; d = +x[3]; }
    else if ((x = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(s))) { d = +x[1]; m = +x[2]; y = +x[3]; }
    else if ((x = /^(\d{1,2})\s+([A-Za-z]{3})[a-z]*\.?,?\s+(\d{4})$/.exec(s)) && MONTHS[x[2].toLowerCase()]) { d = +x[1]; m = MONTHS[x[2].toLowerCase()]; y = +x[3]; }
    else return '';
    const dt = new Date(Date.UTC(y, m - 1, d));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return '';
    return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

// time = ranked lowest first, distance and points = highest first
export function eventKind(event) {
    const e = String(event || '').trim().toLowerCase();
    if (!e) return 'distance';
    if (/(decathlon|heptathlon|pentathlon|tetrathlon|triathlon)/.test(e)) return 'points';
    if (/^\d/.test(e) || /(marathon|walk|steeple|relay|cross country|hurdles)/.test(e)) return 'time';
    return 'distance';
}

// "10.83", "1:52.30", "1:02:15.4" -> seconds; "7.12" in a jump -> metres. Anything that is not a number
// (DNS, DNF, NM, DQ ...) -> null, so it is reported instead of being ranked.
export function parseMark(text, kind) {
    const s = String(text == null ? '' : text).trim().replace(/[a-z]+$/i, '').trim();
    if (!s) return null;
    if (kind === 'time') {
        const parts = s.split(':');
        if (parts.length > 3 || parts.some(p => !/^\d+(\.\d+)?$/.test(p))) return null;
        if (parts.slice(1).some(p => parseFloat(p) >= 60)) return null; // 1:75.00 is not a time
        let seconds = 0;
        parts.forEach(p => { seconds = seconds * 60 + parseFloat(p); });
        return seconds > 0 ? Math.round(seconds * 1000) / 1000 : null;
    }
    if (!/^\d+(\.\d+)?$/.test(s)) return null;
    const v = parseFloat(s);
    return v > 0 ? v : null;
}

export function measurementOf(text) {
    const s = String(text || '').toLowerCase();
    if (/hand|manual|\bht\b/.test(s)) return 'Hand';
    if (/electronic|fat|auto|photo/.test(s)) return 'Electronic';
    return '';
}

// "1", "1st", "2" -> number; "DNS", "-" or blank -> null
export function parsePosition(text) {
    const x = /^(\d{1,3})(st|nd|rd|th)?$/i.exec(String(text == null ? '' : text).trim());
    return x ? +x[1] : null;
}

const slug = (v) => String(v || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);

// Same athlete + meet + event + date + round always gives the same id, so importing a file twice
// replaces the records instead of doubling them.
export function recordId(afi, competition, event, date, round) {
    return [slug(afi), slug(competition), slug(event), date || 'nodate', slug(round) || 'final'].join('__');
}

const isFinal = (round) => !round || /^(final|f)$/i.test(String(round).trim());
export { isFinal };

// Best first: lowest for times, highest for distances and points.
export function compareValues(kind, a, b) { return kind === 'time' ? a - b : b - a; }

// Gold / silver / bronze per district, from final-round results only.
export function medalTable(records) {
    const t = new Map();
    records.forEach(r => {
        if (!r.district || !(r.position >= 1 && r.position <= 3) || r.isFinal === false) return;
        if (!t.has(r.district)) t.set(r.district, { name: r.district, gold: 0, silver: 0, bronze: 0 });
        const row = t.get(r.district);
        if (r.position === 1) row.gold++; else if (r.position === 2) row.silver++; else row.bronze++;
    });
    return [...t.values()].sort((a, b) => b.gold - a.gold || b.silver - a.silver || b.bronze - a.bronze || a.name.localeCompare(b.name));
}

// One row per athlete per event: their best mark among the records passed in.
export function bestPerAthleteEvent(records) {
    const best = new Map();
    records.forEach(r => {
        const key = `${r.afi_uid}|${r.event}`;
        const cur = best.get(key);
        if (!cur || compareValues(r.kind, r.value, cur.value) < 0) best.set(key, r);
    });
    return [...best.values()];
}

export const RESULTS_TEMPLATE_HEADER = 'uid,competition_name,level,event,venue,date,performance,measurement_type,position,round';
