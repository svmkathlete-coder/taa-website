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
    function pdfHtml(list, y) {
        var lab = CAL.seasonLabel(y), DOW = ['SUN','MON','TUE','WED','THU','FRI','SAT'], MS = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
        var groups = [], cur = null, O = location.origin;
        list.forEach(function (m) {
            var r = CAL.range(m), key = r.start.getFullYear() + '-' + r.start.getMonth();
            if (!cur || cur.key !== key) { cur = { key: key, label: MON[r.start.getMonth()] + ' ' + r.start.getFullYear(), rows: [] }; groups.push(cur); }
            var a = r.start, b = r.end, same = a.getDate() === b.getDate() && a.getMonth() === b.getMonth(), sm = a.getMonth() === b.getMonth();
            var day = same ? String(a.getDate()) : sm ? a.getDate() + '–' + b.getDate() : a.getDate() + ' ' + MS[a.getMonth()] + ' –<br>' + b.getDate() + ' ' + MS[b.getMonth()];
            var dow = same ? DOW[a.getDay()] : sm ? DOW[a.getDay()] + ' – ' + DOW[b.getDay()] : '';
            cur.rows.push('<div class="r"><div class="d' + (same || sm ? '' : ' x') + '"><b>' + day + '</b><span>' + dow + '</span></div><div class="m"><div class="t">' + esc(name(m)) + '</div><div class="v">' + esc(m.venue || '') + '</div></div></div>');
        });
        var body = groups.map(function (g) { return '<section><h2>' + g.label + '</h2>' + g.rows.join('') + '</section>'; }).join('');
        var lanes = ''; for (var i = 0; i < 7; i++) { lanes += '<path d="M' + (128 + i * 6) + ' 70 C' + (158 + i * 6) + ' 34 ' + (190 + i * 6) + ' 8 ' + (270 + i * 6) + ' -6" fill="none" stroke="' + (i % 2 ? '#fff' : '#FF8C00') + '" stroke-width="' + (i % 2 ? .35 : 2.2) + '" opacity="' + (i % 2 ? .55 : 1) + '"/>'; }
        return '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>TAA Competition Calendar ' + lab + '</title><style>' +
            '@font-face{font-family:D;font-weight:900;src:url(' + O + '/fonts/big-shoulders-display-latin-900-normal.woff2)}@font-face{font-family:D;font-weight:700;src:url(' + O + '/fonts/big-shoulders-display-latin-700-normal.woff2)}' +
            '@font-face{font-family:S;font-weight:400;src:url(' + O + '/fonts/ibm-plex-sans-latin-400-normal.woff2)}@font-face{font-family:S;font-weight:600;src:url(' + O + '/fonts/ibm-plex-sans-latin-600-normal.woff2)}@font-face{font-family:S;font-weight:700;src:url(' + O + '/fonts/ibm-plex-sans-latin-700-normal.woff2)}' +
            '@page{size:A4 portrait;margin:0}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
            'body{font:11px/1.35 S,"Liberation Sans",Arial,sans-serif;color:#0A1B3D;margin:0}.b{padding:10px 14mm}.b button{font:600 13px Arial;padding:8px 16px;background:#0A1B3D;color:#fff;border:0;cursor:pointer}' +
            '.top{position:relative;background:#0A1B3D;color:#fff;height:62mm;overflow:hidden;padding:9mm 14mm 0}.top svg{position:absolute;right:0;top:0;width:210mm;height:62mm}' +
            '.top .lg{display:flex;align-items:center;gap:9px;position:relative}.top img{width:34px;height:34px;background:#fff;border-radius:50%;padding:1px}.top small{font-size:9.5px;letter-spacing:.2em;text-transform:uppercase}' +
            '.top h1{position:relative;margin:7mm 0 0;font:900 52px/.92 D,Impact,sans-serif;text-transform:uppercase;letter-spacing:.005em}.top h1 em{font-style:normal;color:#FF8C00}' +
            '.top p{position:relative;margin:3mm 0 0;font-size:11px;color:#D8E0F0}' +
            '.pg{padding:7mm 14mm 6mm}.cols{column-count:2;column-gap:11mm}section{break-inside:avoid;margin-bottom:5mm}' +
            'h2{margin:0 0 2px;font:700 10px S;letter-spacing:.16em;text-transform:uppercase;color:#0A1B3D;border-bottom:2px solid #FF8C00;padding-bottom:3px}' +
            '.r{display:grid;grid-template-columns:19mm 1fr;gap:3mm;padding:5px 0;border-bottom:.5pt solid #D5DAE5;break-inside:avoid}' +
            '.d b{display:block;font:900 24px/1 D,Impact,sans-serif;color:#0A1B3D}.d.x b{font-size:15px;line-height:1.05}.d span{display:block;font-size:8.5px;letter-spacing:.08em;color:#6A7490;margin-top:2px}' +
            '.t{font-weight:700;font-size:11.5px;line-height:1.25}.v{color:#4A5570;font-size:10px;margin-top:2px}' +
            '.f{margin-top:2mm;font-size:9.5px;color:#6A7490;display:flex;justify-content:space-between;border-top:.5pt solid #D5DAE5;padding-top:6px}' +
            '@media print{.b{display:none}}</style></head><body><div class="b"><button onclick="window.print()">Print or save as PDF</button></div>' +
            '<div class="top"><svg viewBox="0 0 210 62" preserveAspectRatio="none">' + lanes + '</svg><div class="lg"><img src="' + O + '/media/teja/welcome/logo-round.png" alt=""><small>Telangana Athletics Association</small></div>' +
            '<h1>Competition<br>Calendar <em>' + lab + '</em></h1><p>' + span(list, y) + ' · ' + list.length + ' meets</p></div>' +
            '<div class="pg"><div class="cols">' + body + '</div><div class="f"><span>Dates may change. Check the latest circular at telanganaathletics.in</span><span>Printed ' + new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) + '</span></div></div>' +
            '<script>window.onload=function(){(document.fonts?document.fonts.ready:Promise.resolve()).then(function(){setTimeout(function(){window.print()},300)})}<\/script></body></html>';
    }
    function save(text, type, file) {
        var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: type })); a.download = file;
        document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    }
    function get(f, list, y) {
        var base = 'taa-calendar-' + y + '-' + String(+y + 1).slice(2);
        if (f === 'ics') save(ics(list, 'TAA Competition Calendar ' + CAL.seasonLabel(y)), 'text/calendar;charset=utf-8', base + '.ics');
        else if (f === 'csv') save(csv(list), 'text/csv;charset=utf-8', base + '.csv');
        else { var w = window.open('', '_blank'); if (w) { w.document.open(); w.document.write(pdfHtml(list, y)); w.document.close(); } else save(pdfHtml(list, y), 'text/html;charset=utf-8', base + '.html'); }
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
