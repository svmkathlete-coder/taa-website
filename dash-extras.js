/* Shared helpers for the member dashboards (coach, official, athlete). Plain script, no network calls. */
(function () {
  var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  // List of the next few meets from the TAA calendar, with a link to the meet page when there is one.
  function meets(el, max) {
    if (typeof el === 'string') el = document.getElementById(el);
    if (!el) return;
    var all = window.TAA_CALENDAR || [], up = [];
    try { up = window.TAA_CAL.upcoming(all); } catch (e) { up = []; }
    up = up.slice(0, max || 4);
    if (!up.length) { el.innerHTML = '<p class="dx-empty">No upcoming meets on the calendar right now.</p>'; return; }
    el.innerHTML = up.map(function (m) {
      var t = String(m.title || '').replace(/^\d+\.\s*/, '');
      return '<div class="dx-row"><div><b>' + esc(t) + '</b><small>' + esc(m.fullDate || m.date || '') + (m.venue ? ' · ' + esc(m.venue) : '') + '</small></div>' +
        '<a class="dx-link" href="events">All events</a></div>';
    }).join('');
  }

  // Checklist of profile items: [{ok:boolean, text:string, tab?:string}]
  function checklist(el, items) {
    if (typeof el === 'string') el = document.getElementById(el);
    if (!el) return;
    var left = items.filter(function (i) { return !i.ok; }).length;
    el.innerHTML = '<p class="dx-sub">' + (left ? left + ' of ' + items.length + ' items still to complete.' : 'Your profile is complete.') + '</p>' +
      items.map(function (i) {
        return '<div class="dx-check ' + (i.ok ? 'ok' : 'todo') + '"><i>' + (i.ok ? '✓' : '!') + '</i><span>' + esc(i.text) + '</span>' +
          (!i.ok && i.tab ? '<button type="button" class="dx-go" data-tab="' + esc(i.tab) + '">Go</button>' : '') + '</div>';
      }).join('');
    Array.prototype.forEach.call(el.querySelectorAll('.dx-go'), function (b) {
      b.onclick = function () {
        var t = b.getAttribute('data-tab');
        var nav = Array.prototype.find.call(document.querySelectorAll('.nav-item'), function (n) { return (n.getAttribute('onclick') || '').indexOf("'" + t + "'") > -1; });
        if (nav && window.switchTab) window.switchTab(t, nav);
      };
    });
  }

  // Inline status message instead of a pop-up.
  function say(el, text, ok) {
    if (typeof el === 'string') el = document.getElementById(el);
    if (!el) return;
    el.style.display = 'block'; el.textContent = text;
    el.style.color = ok ? '#047857' : '#b91c1c'; el.style.fontWeight = '700'; el.style.fontSize = '.88em'; el.style.marginTop = '10px';
  }

  function csv(name, rows) {
    var cell = function (v) { var t = String(v == null ? '' : v); if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; return '"' + t.replace(/"/g, '""') + '"'; };
    var blob = new Blob(['﻿' + rows.map(function (r) { return r.map(cell).join(','); }).join('\n')], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  var validMobile = function (v) { return /^[6-9]\d{9}$/.test(String(v || '').replace(/\D/g, '').slice(-10)) && String(v || '').replace(/\D/g, '').length >= 10; };
  var validEmail = function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || '').trim()); };

  window.TAA_DASH = { meets: meets, checklist: checklist, say: say, csv: csv, esc: esc, validMobile: validMobile, validEmail: validEmail };
})();
