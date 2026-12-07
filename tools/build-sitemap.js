// Rebuilds sitemap.xml from the fixed page list plus every meet in calendar-data.js.
// Run from the repo root after adding or changing meets:  node tools/build-sitemap.js
const fs = require('fs');
global.window = {};
require('../calendar-data.js');
const BASE = 'https://telanganaathletics.in/';
const today = new Date().toISOString().slice(0, 10);
const pages = [
  ['', 1.0], ['events', 0.9], ['results', 0.9], ['rankings', 0.8], ['circulars', 0.8], ['join', 0.8], ['find-a-coach', 0.6], ['profiles', 0.5],
  ['about', 0.5], ['executive-body', 0.5], ['member-associations', 0.5], ['contact', 0.5], ['education', 0.5], ['safeguarding', 0.5],
  ['photo-gallery', 0.4], ['videos', 0.4], ['press-releases', 0.4], ['press-articles', 0.4], ['privacy', 0.3]
];
const plain = t => String(t || '').replace(/^\d+\.\s*/, '');
const slug = m => encodeURIComponent(m.categoryYear + '-' + plain(m.fullTitle || m.title).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));
const urls = pages.map(([p, pr]) => `  <url><loc>${BASE}${p}</loc><lastmod>${today}</lastmod><priority>${pr.toFixed(1)}</priority></url>`);
(window.TAA_CALENDAR || []).filter(m => m.status !== 'Cancelled').forEach(m =>
  urls.push(`  <url><loc>${BASE}meet?m=${slug(m)}</loc><lastmod>${today}</lastmod><priority>0.6</priority></url>`));
fs.writeFileSync(__dirname + '/../sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls.join('\n') + '\n</urlset>\n');
console.log(urls.length + ' URLs written');
