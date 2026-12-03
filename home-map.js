// Home hero: Telangana district map. Loads the map drawing, marks the district that hosts the next meet,
// shows names on hover/focus/tap, and gives phones a row of tap targets. Everything here is optional:
// if the map file cannot load, the rest of the Home page is unaffected.
(function () {
    var box = document.getElementById('hmMap');
    if (!box) return;
    var esc = window.taaEsc || function (s) { return String(s); };
    fetch('home-map.html?v=1').then(function (r) { if (!r.ok) throw 0; return r.text(); }).then(function (svg) {
        box.innerHTML = svg + '<p class="hm-map-note" id="hmMapNote" aria-live="polite"></p><div class="hm-chips" id="hmChips"></div>';
        var root = box.querySelector('svg'), note = document.getElementById('hmMapNote'), chips = document.getElementById('hmChips');
        var groups = [].slice.call(root.querySelectorAll('.dz'));
        var byName = {}; groups.forEach(function (g, i) { g.setAttribute('tabindex', '0'); g.setAttribute('role', 'img'); g.setAttribute('aria-label', g.dataset.n); byName[g.dataset.n.toLowerCase()] = i; });
        function label(i) { return root.querySelector('#l' + i); }
        function show(i, on) { var l = label(i); if (l) l.classList.toggle('show', on); groups[i].classList.toggle('sel', on); }
        var picked = -1;
        function pick(i) {
            if (picked >= 0) { show(picked, false); var b0 = chips.querySelector('[data-i="' + picked + '"]'); if (b0) b0.setAttribute('aria-pressed', 'false'); }
            picked = (i === picked) ? -1 : i;
            if (picked >= 0) { show(picked, true); var b1 = chips.querySelector('[data-i="' + picked + '"]'); if (b1) b1.setAttribute('aria-pressed', 'true'); }
        }
        groups.forEach(function (g, i) {
            g.addEventListener('mouseenter', function () { if (picked < 0) show(i, true); });
            g.addEventListener('mouseleave', function () { if (picked < 0) show(i, false); });
            g.addEventListener('focus', function () { if (picked < 0) show(i, true); });
            g.addEventListener('blur', function () { if (picked < 0) show(i, false); });
            g.addEventListener('click', function () { if (picked >= 0 && picked !== i) { pick(picked); } show(i, false); pick(i); });
            g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); g.click(); } });
        });
        chips.innerHTML = '<span class="h">TAP A DISTRICT</span>' + groups.map(function (g, i) { return '<button type="button" data-i="' + i + '" aria-pressed="false">' + esc(g.dataset.n) + '</button>'; }).join('');
        chips.addEventListener('click', function (e) { var b = e.target.closest('button[data-i]'); if (b) pick(+b.dataset.i); });

        // The district hosting the next meet on the TAA calendar is orange with a pin.
        var cal = window.TAA_CALENDAR || [], CAL = window.TAA_CAL;
        function districtsOf(venue) {
            var v = String(venue || '').toLowerCase(), out = [];
            Object.keys(byName).forEach(function (n) { if (v.indexOf(n) >= 0) out.push(byName[n]); });
            if (/komurambheem|komaram/.test(v) && byName['komaram bheem asifabad'] != null) out.push(byName['komaram bheem asifabad']);
            if (/badradri|bhadradri/.test(v) && byName['bhadradri kothagudem'] != null) out.push(byName['bhadradri kothagudem']);
            return out;
        }
        var next = null;
        try { var up = CAL && CAL.upcoming(CAL.tidy(cal)); next = up && up[0]; } catch (e) {}
        var nd = next ? districtsOf(next.venue) : [];
        if (nd.length) {
            var g = groups[nd[0]]; g.classList.add('on');
            var l = label(nd[0]); if (l) {
                var x = +l.getAttribute('x'), y = +l.getAttribute('y') + 16;
                ['mapPulse', 'mapPin'].forEach(function (id) { var c = root.querySelector('#' + id); c.setAttribute('cx', x); c.setAttribute('cy', y); });
            }
            note.textContent = 'Next meet: ' + g.dataset.n;
        } else { var c1 = root.querySelector('#mapPulse'), c2 = root.querySelector('#mapPin'); if (c1) c1.remove(); if (c2) c2.remove(); note.textContent = 'Tap a district to see its name'; }
    }).catch(function () { box.style.display = 'none'; });
})();
