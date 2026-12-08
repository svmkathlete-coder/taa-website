/* Season calendar downloads (PDF print page, spreadsheet, phone calendar). Used by the Events page and the home page. */
(function () {
    var CAL = window.TAA_CAL, MON = ['January','February','March','April','May','June','July','August','September','October','November','December'];
    var p2 = function (n) { return String(n).padStart(2, '0'); };
    var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    var plain = function (t) { return String(t || '').replace(/^\d+\.\s*/, ''); };
    var name = function (m) { return plain(m.fullTitle || m.title); };
    var LV = { state: 'State', national: 'National', camp: 'Camp' };
    function level(m) { var t = name(m); return /camp/i.test(t) ? 'camp' : /indian athletics series/i.test(t) ? 'national' : 'state'; }
    function seasonOf(m) { return String(m.categoryYear || CAL.seasonOf(CAL.range(m).start)); }
    function seasons(meets) {
        var s = {}; meets.forEach(function (m) { if (m.status !== 'Cancelled') s[seasonOf(m)] = 1; });
        return Object.keys(s).filter(Boolean).sort(function (a, b) { return b - a; });
    }
    function listFor(meets, y) {
        var seen = {};
        return meets.filter(function (m) { return seasonOf(m) === String(y) && m.status !== 'Cancelled'; })
            .sort(function (a, b) { return CAL.range(a).start - CAL.range(b).start; })
            .filter(function (m) { var k = name(m).toLowerCase().replace(/[^a-z0-9]+/g, '') + CAL.range(m).start.getTime(); if (seen[k]) return false; seen[k] = 1; return true; });
    }
    function dateText(m) {
        var r = CAL.range(m), a = r.start, b = r.end;
        if (a.getDate() === b.getDate() && a.getMonth() === b.getMonth()) return a.getDate() + ' ' + MON[a.getMonth()] + ' ' + a.getFullYear();
        if (a.getMonth() === b.getMonth()) return a.getDate() + '–' + b.getDate() + ' ' + MON[a.getMonth()] + ' ' + a.getFullYear();
        return a.getDate() + ' ' + MON[a.getMonth()] + ' – ' + b.getDate() + ' ' + MON[b.getMonth()] + ' ' + b.getFullYear();
    }
    function ics(list, calName) {
        var d8 = function (x) { return x.getFullYear() + p2(x.getMonth() + 1) + p2(x.getDate()); };
        var cl = function (t) { return String(t || '').replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); };
        var n = new Date(), stamp = n.getUTCFullYear() + p2(n.getUTCMonth() + 1) + p2(n.getUTCDate()) + 'T' + p2(n.getUTCHours()) + p2(n.getUTCMinutes()) + p2(n.getUTCSeconds()) + 'Z';
        var out = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Telangana Athletics Association//Calendar//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:' + cl(calName)];
        list.forEach(function (m) {
            var r = CAL.range(m), end = new Date(r.end.getFullYear(), r.end.getMonth(), r.end.getDate() + 1), s = CAL.seasonLabel(seasonOf(m));
            out.push('BEGIN:VEVENT', 'UID:' + d8(r.start) + '-' + name(m).toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) + '@telanganaathletics.in', 'DTSTAMP:' + stamp,
                'DTSTART;VALUE=DATE:' + d8(r.start), 'DTEND;VALUE=DATE:' + d8(end), 'SUMMARY:' + cl(name(m)), 'LOCATION:' + cl(m.venue || ''), 'CATEGORIES:' + cl('TAA ' + s),
                'DESCRIPTION:' + cl('Telangana Athletics Association, season ' + s + '. Dates can change: check the latest circular at telanganaathletics.in'), 'END:VEVENT');
        });
        out.push('END:VCALENDAR'); return out.join('\r\n') + '\r\n';
    }
    function csv(list) {
        var q = function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; };
        var iso = function (x) { return x.getFullYear() + '-' + p2(x.getMonth() + 1) + '-' + p2(x.getDate()); };
        var rows = [['Season', 'Meet', 'Level', 'Start date', 'End date', 'Venue']];
        list.forEach(function (m) { var r = CAL.range(m); rows.push([CAL.seasonLabel(seasonOf(m)), name(m), LV[level(m)], iso(r.start), iso(r.end), m.venue || '']); });
        return '\ufeff' + rows.map(function (r) { return r.map(q).join(','); }).join('\r\n') + '\r\n';
    }
    function span(list, y) {
        if (!list.length) return CAL.seasonSpan(y);
        var a = CAL.range(list[0]).start, e = list.reduce(function (m, x) { var d = CAL.range(x).end; return d > m ? d : m; }, CAL.range(list[0]).end);
        var f = function (d) { return MON[d.getMonth()] + ' ' + d.getFullYear(); };
        return f(a) + ' – ' + f(e);
    }
    function pdfHtml(list, y, bare) {
        var lab = CAL.seasonLabel(y), DOW = ['SUN','MON','TUE','WED','THU','FRI','SAT'], MS = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
        var groups = [], cur = null, O = location.origin;
        list.forEach(function (m) {
            var r = CAL.range(m), key = r.start.getFullYear() + '-' + r.start.getMonth();
            if (!cur || cur.key !== key) { cur = { key: key, label: MON[r.start.getMonth()] + ' ' + r.start.getFullYear(), rows: [], w: 0 }; groups.push(cur); }
            var a = r.start, b = r.end, same = a.getDate() === b.getDate() && a.getMonth() === b.getMonth(), sm = a.getMonth() === b.getMonth();
            var day = same ? p2(a.getDate()) : sm ? a.getDate() + '–' + b.getDate() : a.getDate() + ' ' + MS[a.getMonth()] + ' –<br>' + b.getDate() + ' ' + MS[b.getMonth()];
            var dow = same ? DOW[a.getDay()] : sm ? DOW[a.getDay()] + ' – ' + DOW[b.getDay()] : '';
            cur.w += 1.6 + Math.ceil(name(m).length / 40) * .45 + Math.ceil((m.venue || '').length / 46) * .35;
            cur.rows.push('<div class="r"><div class="d' + (same ? '' : sm ? ' y' : ' x') + '"><b>' + day + '</b><span>' + dow + '</span></div><div class="m"><div class="t">' + esc(name(m)) + '</div><div class="v">' + esc(m.venue || '') + '</div></div></div>');
        });
        var secs = groups.map(function (g) { return '<section><h2>' + g.label + '</h2>' + g.rows.join('') + '</section>'; });
        // two columns, months kept whole, split where the heights balance
        var wt = groups.map(function (g) { return 1.2 + g.w; }), tot = wt.reduce(function (a, b) { return a + b; }, 0), acc = 0, cut = secs.length;
        for (var k = 0; k < wt.length; k++) { if (acc + wt[k] / 2 > tot / 2) { cut = k; break; } acc += wt[k]; }
        if (cut === 0) cut = 1;
        var body = '<div class="c">' + secs.slice(0, cut).join('') + '</div><div class="c">' + secs.slice(cut).join('') + '</div>';
        return '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>TAA Competition Calendar ' + lab + '</title><style>' +
            '@font-face{font-family:"TAA Display";font-weight:900;src:url(' + O + '/fonts/big-shoulders-display-latin-900-normal.woff2)}@font-face{font-family:"TAA Display";font-weight:700;src:url(' + O + '/fonts/big-shoulders-display-latin-700-normal.woff2)}' +
            '@font-face{font-family:"TAA Sans";font-weight:400;src:url(' + O + '/fonts/ibm-plex-sans-latin-400-normal.woff2)}@font-face{font-family:"TAA Sans";font-weight:600;src:url(' + O + '/fonts/ibm-plex-sans-latin-600-normal.woff2)}@font-face{font-family:"TAA Sans";font-weight:700;src:url(' + O + '/fonts/ibm-plex-sans-latin-700-normal.woff2)}' +
            '@page{size:A4 portrait;margin:0}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
            'body{font:12px/1.3 "TAA Sans","Liberation Sans",Arial,sans-serif;color:#122747;margin:0}.b{padding:10px 14mm}.b button{font:600 13px Arial;padding:8px 16px;background:#122747;color:#fff;border:0;cursor:pointer}' +
            '.sheet{width:794px;min-height:1122px;position:relative;display:flex;flex-direction:column}' +
            '.top{position:relative;flex:none;background:#0F2142;color:#fff;height:311px;overflow:hidden}.top img.bn{position:absolute;left:0;top:0;width:794px;height:311px}' +
            '.top small{position:absolute;left:43px;top:24px;font:600 15px "TAA Sans";letter-spacing:.23em;text-transform:uppercase}' +
            '.top h1{position:absolute;left:40px;top:50px;margin:0;font:800 84px/.82 "TAA Display",Impact,sans-serif;text-transform:uppercase}.top h1 em{display:block;font-style:normal;color:#F9A31F;margin-top:2px}' +
            '.top p{position:absolute;left:44px;top:273px;margin:0;font:600 15px "TAA Sans";color:#fff}' +
            '.pg{flex:1;display:flex;flex-direction:column;padding:16px 30px 10px 44px}.cols{flex:1;display:flex;gap:0}.c{width:50%;padding-right:22px}.c+.c{padding:0 0 0 24px;border-left:1.5px solid #C9CED6}' +
            'section{break-inside:avoid;padding-bottom:7px;margin-bottom:9px;position:relative}section:after{content:"";position:absolute;left:0;bottom:0;width:100%;height:1.5px;background:#C9CED6}' +
            'h2{margin:0 0 4px;font:800 20px/1.1 "TAA Display",Impact,sans-serif;text-transform:uppercase;color:#122747;letter-spacing:.01em}' +
            '.r{display:grid;grid-template-columns:72px 1fr;gap:8px;padding:2px 0 6px;break-inside:avoid}' +
            '.d{text-align:center}.d b{display:block;font:800 42px/.92 "TAA Display",Impact,sans-serif;color:#122747}.d.y b{font-size:27px;white-space:nowrap;line-height:1.05;letter-spacing:-.01em}.d.x b{font-size:17px;line-height:1.05}.d span{display:block;font:600 11px "TAA Sans";letter-spacing:.05em;color:#122747;margin-top:5px}' +
            '.t{font-weight:700;font-size:13.5px;line-height:1.22}.v{color:#4C5C70;font-size:12px;margin-top:2px;font-weight:400;line-height:1.3}' +
            '.f{flex:none;margin-top:4px;font-size:12.5px;color:#4C5C70;text-align:center}.f b{color:#122747;font-weight:700}' +
            '@media print{.b{display:none}}</style></head><body>' + (bare ? '' : '<div class="b"><button onclick="window.print()">Print or save as PDF</button></div>') + '<div class="sheet">' +
            '<div class="top"><img class="bn" src="' + O + '/media/calendar-banner.jpg" alt=""><small>Telangana Athletics Association</small>' +
            '<h1>Competition<br>Calendar<em>' + lab.replace('\u2013', '-') + '</em></h1><p>' + span(list, y) + ' · ' + list.length + ' meets</p></div>' +
            '<div class="pg"><div class="cols">' + body + '</div><div class="f">Dates may change. Check the latest circular at <b>telanganaathletics.in</b></div></div></div>' +
            (bare ? '' : '<script>window.onload=function(){(document.fonts?document.fonts.ready:Promise.resolve()).then(function(){setTimeout(function(){window.print()},300)})}<\/script>') + '</body></html>';
    }
    function save(text, type, file) {
        var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: type })); a.download = file;
        document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    }
    // PDF straight to a file: lay the page out in a hidden frame, capture it, save as A4 PDF.
    var libs;
    function script(src) { return new Promise(function (ok, no) { var t = document.createElement('script'); t.src = src; t.onload = ok; t.onerror = no; document.head.appendChild(t); }); }
    function loadLibs() {
        if (!libs) libs = Promise.all([script('vendor/html2canvas.min.js'), script('vendor/jspdf.umd.min.js')]);
        return libs;
    }
    // Fonts go in as data so the page capture always uses them.
    function inlineFonts(html) {
        var urls = html.match(/url\([^)]+\.woff2\)/g) || [];
        return Promise.all(urls.map(function (u) {
            var src = u.slice(4, -1);
            return fetch(src).then(function (r) { return r.blob(); }).then(function (b) { return new Promise(function (ok) { var fr = new FileReader(); fr.onload = function () { ok([u, 'url(' + fr.result + ')']); }; fr.readAsDataURL(b); }); }).catch(function () { return [u, u]; });
        })).then(function (pairs) { pairs.forEach(function (p) { html = html.split(p[0]).join(p[1]); }); return html; });
    }
    function pdfFile(list, y, base) {
        var f = document.createElement('iframe');
        f.setAttribute('aria-hidden', 'true');
        f.style.cssText = 'position:fixed;left:-10000px;top:0;width:794px;height:1123px;border:0;visibility:hidden';
        document.body.appendChild(f);
        var d = f.contentDocument;
        var ready = inlineFonts(pdfHtml(list, y, true)).then(function (html) { d.open(); d.write(html); d.close(); return new Promise(function (ok) { setTimeout(ok, 150); }); }).then(function () { return d.fonts ? Promise.all(['900 20px "TAA Display"', '700 20px "TAA Display"', '400 12px "TAA Sans"', '600 12px "TAA Sans"', '700 12px "TAA Sans"'].reduce(function (a, q) { a.push(d.fonts.load(q)); if (document.fonts) a.push(document.fonts.load(q)); return a; }, [])).then(function () { return d.fonts.ready; }) : null; }).then(function () { return new Promise(function (ok) { setTimeout(ok, 120); }); });
        return Promise.all([loadLibs(), ready]).then(function () {
            var el = d.querySelector('.sheet');
            return window.html2canvas(el, { scale: 2.5, backgroundColor: '#ffffff', windowWidth: 794 });
        }).then(function (c) {
            var J = window.jspdf.jsPDF, pdf = new J({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true });
            var pw = 210, ph = 297, pxPerMm = c.width / pw, pagePx = Math.floor(ph * pxPerMm), y0 = 0, first = true;
            while (y0 < c.height - 4) {
                var h = Math.min(pagePx, c.height - y0), part = document.createElement('canvas');
                part.width = c.width; part.height = h;
                part.getContext('2d').drawImage(c, 0, y0, c.width, h, 0, 0, c.width, h);
                if (!first) pdf.addPage();
                pdf.addImage(part.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, pw, h / pxPerMm);
                y0 += pagePx; first = false;
            }
            pdf.setProperties({ title: 'TAA Competition Calendar ' + CAL.seasonLabel(y), author: 'Telangana Athletics Association' });
            pdf.save(base + '.pdf');
        }).catch(function () {
            var w = window.open('', '_blank');
            if (w) { w.document.open(); w.document.write(pdfHtml(list, y)); w.document.close(); }
        }).then(function () { f.remove(); });
    }
    function get(f, list, y) {
        var base = 'taa-calendar-' + y + '-' + String(+y + 1).slice(2);
        if (f === 'ics') save(ics(list, 'TAA Competition Calendar ' + CAL.seasonLabel(y)), 'text/calendar;charset=utf-8', base + '.ics');
        else if (f === 'csv') save(csv(list), 'text/csv;charset=utf-8', base + '.csv');
        else pdfFile(list, y, base);
    }
    // Menu: pick a season, pick a format. getMeets() gives the meets; preferred is the season to start on.
    function attach(btn, menu, getMeets, preferred) {
        menu.innerHTML = '<div class="dl-h"><label for="dlSel">Season</label><select id="dlSel"></select><span id="dlN"></span></div>' +
            '<button type="button" data-f="pdf"><b>PDF</b><span>Opens anywhere. Print it or save it.</span></button>' +
            '<button type="button" data-f="csv"><b>Excel sheet (.csv)</b><span>Opens in Excel, Google Sheets, Numbers.</span></button>' +
            '<button type="button" data-f="ics"><b>Phone calendar (.ics)</b><span>Adds every meet to Google or Apple Calendar.</span></button>';
        var sel = menu.querySelector('#dlSel'), n = menu.querySelector('#dlN');
        function fill() {
            var m = getMeets(), ys = seasons(m), want = sel.value || (preferred && preferred()) || '';
            if (ys.indexOf(want) < 0) { var cur = CAL.seasonOf(new Date()); want = ys.indexOf(cur) >= 0 ? cur : ys[0]; }
            sel.innerHTML = ys.map(function (y) { return '<option value="' + y + '"' + (y === want ? ' selected' : '') + '>' + CAL.seasonLabel(y) + '</option>'; }).join('');
            note();
        }
        function note() { var c = listFor(getMeets(), sel.value).length; n.textContent = c + ' meet' + (c === 1 ? '' : 's') + ' in this season'; }
        sel.onchange = note;
        var close = function () { menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
        btn.onclick = function (e) { e.stopPropagation(); if (menu.hidden) { sel.value = (preferred && preferred()) || sel.value; fill(); } menu.hidden = !menu.hidden; btn.setAttribute('aria-expanded', String(!menu.hidden)); };
        menu.onclick = function (e) { e.stopPropagation(); };
        [].forEach.call(menu.querySelectorAll('[data-f]'), function (b) { b.onclick = function () { get(b.dataset.f, listFor(getMeets(), sel.value), sel.value); close(); }; });
        document.addEventListener('click', function (e) { if (e.target !== btn) close(); });
        document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    }
    window.TAA_DL = { attach: attach, ics: ics, seasonOf: seasonOf };
})();
