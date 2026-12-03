// Nightly check of the public Indian Athletics (AFI) site for new circulars and press releases.
// New items are saved as "pending" for TAA Admin to review. Nothing is published automatically.
import { parseCirculars, parsePress, idFor } from './parse.mjs';

const SOURCES = [
  { kind: 'circular', url: 'https://indianathletics.in/circulars/', parse: parseCirculars },
  { kind: 'press', url: 'https://indianathletics.in/news-press-releases/', parse: parsePress },
];
const UA = 'TAA-sync/1.0 (+https://telanganaathletics.in; once a night, public pages only)';
const dry = process.argv.includes('--dry');
const fileArg = process.argv.indexOf('--file');
const fixture = fileArg > -1 ? process.argv[fileArg + 1] : null;

async function get(url, tries = 3) {
  for (let i = 1; i <= tries; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'text/html' }, signal: AbortSignal.timeout(25000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.text();
    } catch (e) {
      if (i === tries) throw new Error(`${url}: ${e.message}`);
      await new Promise((ok) => setTimeout(ok, 4000 * i));
    }
  }
}

async function allowedByRobots(url) {
  try {
    const txt = await get(new URL('/robots.txt', url).toString(), 1);
    const path = new URL(url).pathname;
    let applies = false;
    for (const raw of txt.split(/\r?\n/)) {
      const line = raw.split('#')[0].trim();
      if (/^user-agent:\s*\*/i.test(line)) applies = true;
      else if (/^user-agent:/i.test(line)) applies = false;
      else if (applies && /^disallow:/i.test(line)) {
        const rule = line.slice(9).trim();
        if (rule && path.startsWith(rule)) return false;
      }
    }
  } catch { /* no robots.txt reachable: carry on, the pages are public */ }
  return true;
}

const found = [];
let problem = null;
try {
  for (const s of SOURCES) {
    if (fixture) { found.push(...s.parse((await import('node:fs')).readFileSync(fixture, 'utf8'), s.url)); continue; }
    if (!(await allowedByRobots(s.url))) throw new Error(`robots.txt asks bots not to read ${s.url}`);
    found.push(...s.parse(await get(s.url), s.url));
  }
  if (found.length === 0) throw new Error('Read the AFI pages but found no items. The site layout may have changed.');
} catch (e) { problem = e.message; }

console.log(`Found ${found.length} items${problem ? '; problem: ' + problem : ''}`);
if (dry) { console.log(JSON.stringify(found.slice(0, 5), null, 2)); process.exit(problem ? 1 : 0); }

const { default: admin } = await import('firebase-admin');
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)), projectId: 'taa-portal-v3' });
const db = admin.firestore();
const statusRef = db.doc('afi_sync_status/latest');
const first = !(await statusRef.get()).exists;
const cutoff = new Date(Date.now() - 45 * 864e5).toISOString().slice(0, 10);
let added = 0;

if (!problem) {
  for (const it of found) {
    const status = first && it.date && it.date < cutoff ? 'dismissed' : 'pending';
    try {
      await db.doc(`afi_pending/${idFor(it.pageUrl)}`).create({ ...it, source: 'AFI', status, firstSeen: admin.firestore.FieldValue.serverTimestamp() });
      if (status === 'pending') added++;
    } catch (e) { if (e.code !== 6 /* ALREADY_EXISTS */) throw e; }
  }
}
await statusRef.set({ lastRunAt: admin.firestore.FieldValue.serverTimestamp(), ok: !problem, error: problem, found: found.length, newItems: added }, { merge: true });
if (problem) process.exit(1);
console.log(`Saved ${added} new items for review.`);
