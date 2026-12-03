// Pure parsing helpers for the Indian Athletics (AFI) public listing pages.
// No network or Firebase in this file so it can be tested with saved HTML.
import * as cheerio from 'cheerio';
import { createHash } from 'node:crypto';

const MONTHS = { jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,sept:9,oct:10,nov:11,dec:12 };
const DATE_RE = /\b(\d{1,2})(?:st|nd|rd|th)?[\s,.-]+([A-Za-z]{3,9})\.?[\s,.-]+(\d{4})(?!\d)/;

export function parseDate(text) {
  const m = DATE_RE.exec(text || '');
  if (!m) return null;
  const mon = MONTHS[m[2].slice(0, 4).toLowerCase()] || MONTHS[m[2].slice(0, 3).toLowerCase()];
  if (!mon) return null;
  return `${m[3]}-${String(mon).padStart(2, '0')}-${String(+m[1]).padStart(2, '0')}`;
}

export const clean = (s) => (s || '').replace(/\s+/g, ' ').trim();
export const idFor = (url) => createHash('sha1').update(url).digest('hex').slice(0, 20);

function abs(href, base) {
  try { return new URL(href, base).toString(); } catch { return null; }
}

// Walk up from a title link to the smallest block that holds exactly one title link.
function blockFor($, a, titleSel) {
  let node = $(a);
  for (let i = 0; i < 6; i++) {
    const parent = node.parent();
    if (!parent.length || parent.is('body')) break;
    if (parent.find(titleSel).length > 1) break;
    node = parent;
  }
  return node;
}

export function parseCirculars(html, base) {
  const $ = cheerio.load(html);
  const sel = 'a[href*="/afi_circular/"]';
  const seen = new Set();
  const out = [];
  $(sel).each((_, a) => {
    const pageUrl = abs($(a).attr('href'), base);
    const title = clean($(a).text());
    if (!pageUrl || !title || seen.has(pageUrl)) return;
    const block = blockFor($, a, sel);
    const pdf = block.find('a[href$=".pdf" i], a[href*=".pdf?" i]').first().attr('href');
    const date = parseDate(block.text());
    const no = /Circular\s*No\.?\s*[:\-]?\s*([A-Za-z0-9\/\-]+)/i.exec(title + ' ' + block.text());
    seen.add(pageUrl);
    out.push({ kind: 'circular', title, date, circularNo: no ? no[1].replace(/[\/\-.]+$/, '') : null, pageUrl, pdfUrl: pdf ? abs(pdf, base) : null });
  });
  return out;
}

export function parsePress(html, base) {
  const $ = cheerio.load(html);
  const seen = new Set();
  const out = [];
  // Press releases are normal WordPress posts: headline links sit inside headings.
  $('h1 a[href], h2 a[href], h3 a[href], h4 a[href]').each((_, a) => {
    const pageUrl = abs($(a).attr('href'), base);
    const title = clean($(a).text());
    if (!pageUrl || title.length < 8 || seen.has(pageUrl)) return;
    if (!new URL(pageUrl).hostname.endsWith('indianathletics.in')) return;
    if (/\/(category|tag|page|event_categories|circular_category)\//.test(pageUrl)) return;
    const block = blockFor($, a, 'h1 a[href], h2 a[href], h3 a[href], h4 a[href]');
    const date = parseDate(block.text());
    const excerpt = clean(block.find('p').first().text()).slice(0, 280);
    seen.add(pageUrl);
    out.push({ kind: 'press', title, date, pageUrl, excerpt });
  });
  return out;
}
