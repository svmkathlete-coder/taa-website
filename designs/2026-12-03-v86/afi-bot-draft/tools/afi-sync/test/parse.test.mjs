import assert from 'node:assert/strict';
import { parseCirculars, parsePress, parseDate } from '../parse.mjs';

const circ = `<ul>
<li class="row"><strong>19 Nov 2026</strong> <a href="/afi_circular/circular-no-96/">Circular No. 96 - Entries for the National Championships</a> <a href="https://indianathletics.in/wp-content/uploads/2026/11/96.pdf">PDF</a></li>
<li class="row"><strong>2 Nov 2026</strong> <a href="/afi_circular/circular-no-95/">Circular No. 95</a> <a href="/wp-content/uploads/2026/11/95.PDF">PDF</a></li>
</ul>`;
const c = parseCirculars(circ, 'https://indianathletics.in/circulars/');
assert.equal(c.length, 2);
assert.equal(c[0].date, '2026-11-19');
assert.equal(c[0].circularNo, '96');
assert.equal(c[0].pdfUrl, 'https://indianathletics.in/wp-content/uploads/2026/11/96.pdf');
assert.equal(c[1].date, '2026-11-02');
assert.equal(c[1].pdfUrl, 'https://indianathletics.in/wp-content/uploads/2026/11/95.PDF');

const press = `<div><article><span>05 Dec 2026</span><h3><a href="/2026/12/05/new-record/">Sample national record announced today</a></h3><p>Short excerpt text.</p></article>
<article><span>1 Dec 2026</span><h3><a href="/category/latest-news/">Latest News category</a></h3></article></div>`;
const p = parsePress(press, 'https://indianathletics.in/news-press-releases/');
assert.equal(p.length, 1);
assert.equal(p[0].date, '2026-12-05');
assert.equal(p[0].excerpt, 'Short excerpt text.');

assert.equal(parseDate('Posted on 7th Sept 2026'), '2026-09-07');
assert.equal(parseDate('no date here'), null);
console.log('parse tests passed');
