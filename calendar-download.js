/* Season calendar downloads (PDF print page, spreadsheet, phone calendar). Used by the Events page and the home page. */
(function () {
    var CAL = window.TAA_CAL, MON = ['January','February','March','April','May','June','July','August','September','October','November','December'];
    var p2 = function (n) { return String(n).padStart(2, '0'); };
    var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    var plain = function (t) { return String(t || '').replace(/^\d+\.\s*/, ''); };
    var name = function (m) { return plain(m.fullTitle || m.title); };
    var LV = { state: 'State', national: 'National', camp: 'Camp' };
    function level(m) { var t = name(m); return /camp/i.test(t) ? 'camp' : /indian athletics series|south zone/i.test(t) ? 'national' : 'state'; }
    function seasonOf(m) { return String(m.categoryYear || CAL.seasonOf(CAL.range(m).start)); }
    function seasons(meets) {
        var s = {}; meets.forEach(function (m) { if (m.status !== 'Cancelled') s[seasonOf(m)] = 1; });
        return Object.keys(s).filter(Boolean).sort(function (a, b) { return b - a; });
    }
    function listFor(meets, y) {
        return meets.filter(function (m) { return seasonOf(m) === String(y) && m.status !== 'Cancelled'; })
            .sort(function (a, b) { return CAL.range(a).start - CAL.range(b).start; });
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
    function pdfHtml(list, y) {
        var lab = CAL.seasonLabel(y);
        var rows = list.map(function (m, i) { return '<tr><td class="n">' + (i + 1) + '</td><td class="d">' + esc(dateText(m)) + '</td><td>' + esc(name(m)) + '</td><td>' + esc(m.venue || '') + '</td></tr>'; }).join('');
        return '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>TAA calendar ' + lab + '</title><style>' +
            '@page{size:A4 portrait;margin:16mm 15mm}*{box-sizing:border-box}body{font:12.5px/1.35 "Liberation Sans",Arial,Helvetica,sans-serif;color:#111;margin:0}' +
            '.b{margin-bottom:12px}.b button{font:600 13px Arial;padding:8px 16px;background:#222;color:#fff;border:0;cursor:pointer}' +
            '.h{display:flex;gap:12px;align-items:center;border-bottom:1.5px solid #111;padding-bottom:8px;margin-bottom:12px}.h img{width:58px;height:58px}' +
            '.h small{display:block;color:#555;font-size:11.5px}.h h1{margin:1px 0 1px;font-size:19px;font-weight:700}.h p{margin:0;color:#555;font-size:11.5px}' +
            'table{width:100%;border-collapse:collapse}th{text-align:left;font-size:11px;font-weight:700;padding:5px 6px;border-top:1px solid #111;border-bottom:1px solid #111}' +
            'td{padding:5px 6px;vertical-align:top}td.n{width:22px;text-align:right;color:#555}td.d{white-space:nowrap;width:128px}tbody tr:last-child td{border-bottom:1px solid #111}tr{page-break-inside:avoid}' +
            '.f{margin-top:10px;font-size:10.5px;color:#555}@media print{.b{display:none}}</style></head><body>' +
            '<div class="b"><button onclick="window.print()">Print or save as PDF</button></div>' +
            '<div class="h"><img src="' + location.origin + '/media/teja/welcome/logo-round.png" alt=""><div><small>Telangana Athletics Association</small><h1>Competition Calendar ' + lab + '</h1><p>' + CAL.seasonSpan(y) + ' · ' + list.length + ' meets</p></div></div>' +
            '<table><thead><tr><th></th><th>Dates</th><th>Meet</th><th>Venue</th></tr></thead><tbody>' + rows + '</tbody></table>' +
            '<div class="f">Dates may change; please check the latest circular at telanganaathletics.in. Printed ' + new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) + '.</div>' +
            '<script>window.onload=function(){setTimeout(function(){window.print()},500)}<\/script></body></html>';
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
