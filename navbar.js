// navbar.js - shared header, footer, styles and motion for every public page.

// Shared helpers for every public page.
// taaEsc: use on any text that came from a person (names, titles, comments) before it goes into innerHTML.
// taaSafeUrl: only http(s) links, same-site paths and anchors are allowed through; anything else becomes "#".
// taaListed: members whose registration is still pending, or was rejected or suspended, stay out of public lists.
window.taaEsc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
window.taaSafeUrl = (u) => {
    const s = String(u == null ? '' : u).trim();
    if (/^\s*(javascript|data|vbscript):/i.test(s)) return '#';
    return /^(https?:\/\/|#|\/(?!\/)|[A-Za-z0-9_\-.\/]+(\?[^\s]*)?(#[^\s]*)?$)/i.test(s) ? s : '#';
};
window.taaListed = (status) => !['Pending', 'Rejected', 'Suspended'].includes(status);

(function () {
    // Stylesheet goes in straight away so the page never flashes unstyled.
    if (!document.querySelector('link[data-taa-css]')) {
        const l = document.createElement('link');
        l.rel = 'stylesheet'; l.href = 'taa.css?v=1'; l.setAttribute('data-taa-css', '');
        document.head.appendChild(l);
    }

    const here = location.pathname.replace(/\/+$/, '').replace(/\.html$/, '').split('/').pop() || 'index';
    const cur = (page) => (here === page ? ' aria-current="page"' : '');
    const logo = 'favicon-192.png';

    const headerHTML = `
    <header class="tx-header" id="txHeader">
        <div class="tx-top"><div class="tx-wrap">
            <span>Affiliated to Indian Athletics</span>
            <span><a href="login">Member login</a><a href="contact">Contact</a></span>
        </div></div>
        <nav class="tx-nav" aria-label="Main"><div class="tx-wrap">
            <a class="tx-brand" href="/" aria-label="Telangana Athletics Association, home"><img src="${logo}" alt=""><span>Telangana<br>Athletics Association</span></a>
            <button class="tx-burger" id="txBurger" aria-label="Menu" aria-expanded="false" aria-controls="txLinks"><i></i><i></i><i></i></button>
            <ul class="tx-links" id="txLinks">
                <li><button type="button" aria-haspopup="true">About<span class="tx-caret"></span></button>
                    <div class="tx-menu">
                        <a href="about">History and constitution</a>
                        <a href="executive-body">Executive body</a>
                        <a href="member-associations">Member associations</a>
                        <a href="contact">Contact us</a>
                    </div></li>
                <li><a href="events"${cur('events')}>Events</a></li>
                <li><a href="results"${cur('results')}>Results</a></li>
                <li><a href="rankings"${cur('rankings')}>Rankings</a></li>
                <li><button type="button" aria-haspopup="true">Media<span class="tx-caret"></span></button>
                    <div class="tx-menu">
                        <a href="photo-gallery">Photo gallery</a>
                        <a href="videos">Videos</a>
                        <a href="press-releases">Press releases</a>
                        <a href="press-articles">Press articles</a>
                    </div></li>
                <li><a href="circulars"${cur('circulars')}>Circulars</a></li>
                <li><a href="profiles"${cur('profiles')}>Profiles</a></li>
                <li><a href="education"${cur('education')}>Education</a></li>
                <li class="tx-cta"><a class="tx-btn" href="join">Join TAA</a></li>
            </ul>
        </div></nav>
    </header>`;

    const footerHTML = `
    <div class="tx-footer" role="contentinfo"><div class="tx-wrap">
        <div class="tx-fgrid">
            <div>
                <div class="tx-fbrand"><img src="${logo}" alt=""><span>Telangana<br>Athletics Association</span></div>
                <p>The state governing body for track and field, affiliated to Indian Athletics.</p>
                <div class="tx-fcon">
                    <a href="contact"><b>Visit</b><span>Room No. 12, First Floor, Block-2,<br>Lal Bahadur Stadium, Hyderabad 500001</span></a>
                    <a href="tel:+914023240228"><b>Call</b><span>040 2324 0228</span></a>
                    <a href="mailto:telanganaathletics@gmail.com"><b>Write</b><span>telanganaathletics@gmail.com</span></a>
                </div>
            </div>
            <div><h3>Compete</h3><a href="events">Events calendar</a><a href="results">Results</a><a href="rankings">Rankings</a><a href="circulars">Circulars</a></div>
            <div><h3>Join</h3><a href="join">Athletes</a><a href="join">Coaches</a><a href="join">Technical officials</a><a href="login">Member login</a></div>
            <div><h3>TAA</h3><a href="about">About</a><a href="executive-body">Executive body</a><a href="contact">Contact</a><a href="privacy">Privacy and terms</a></div>
        </div>
        <div class="tx-fword" aria-hidden="true">Telangana Athletics</div>
        <div class="tx-fbase"><span>&copy; ${new Date().getFullYear()} Telangana Athletics Association</span><span class="tx-flegal"><a href="privacy">Privacy and terms</a><span>telanganaathletics.in</span></span><a href="#top" class="tx-ftop" aria-label="Back to top"><span>Back to top</span><i aria-hidden="true">&uarr;</i></a></div>
    </div></div>`;

    function mountHeader() {
        const c = document.getElementById('navbar-container');
        if (c && !c.firstElementChild) c.innerHTML = headerHTML;
    }
    // The script sits right after #navbar-container, so the header can go in before first paint.
    mountHeader();

    document.addEventListener('DOMContentLoaded', () => {
        mountHeader();
        const f = document.getElementById('footer-container');
        if (f) f.innerHTML = footerHTML;

        // Scroll progress bar and header shadow
        const bar = document.createElement('div'); bar.className = 'tx-progress'; document.body.appendChild(bar);
        const header = document.getElementById('txHeader');
        let ticking = false;
        const onScroll = () => {
            if (ticking) return; ticking = true;
            requestAnimationFrame(() => {
                const h = document.documentElement; const max = h.scrollHeight - h.clientHeight;
                bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, h.scrollTop / max) : 0) + ')';
                if (header) header.classList.toggle('is-stuck', h.scrollTop > 40);
                ticking = false;
            });
        };
        window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

        // Mobile menu
        const burger = document.getElementById('txBurger'), links = document.getElementById('txLinks');
        const setHH = () => { if (header) document.documentElement.style.setProperty('--tx-hh', header.getBoundingClientRect().height + 'px'); };
        setHH(); window.addEventListener('resize', setHH);
        if (burger && links) {
            burger.addEventListener('click', () => {
                setHH();
                const open = links.classList.toggle('open');
                burger.setAttribute('aria-expanded', open ? 'true' : 'false');
                document.body.style.overflow = open ? 'hidden' : '';
            });
            links.querySelectorAll(':scope > li > button').forEach(b => b.addEventListener('click', () => {
                if (window.innerWidth <= 1180) b.parentElement.classList.toggle('open');
            }));
            document.addEventListener('keydown', e => { if (e.key === 'Escape') { links.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); document.body.style.overflow = ''; } });
        }

        // Reveal on scroll (also catches cards that pages render after loading data)
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (!reduce && 'IntersectionObserver' in window) {
            const sel = '[data-reveal],.event-card,.result-card,.content-card,.leaderboard-card,.profile-card,.album-card,.video-card,.article-card,.district-card,.filter-card,.card';
            const io = new IntersectionObserver((es) => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
            const seen = new WeakSet();
            const scan = (root) => {
                const list = root.matches && root.matches(sel) ? [root] : [];
                root.querySelectorAll && root.querySelectorAll(sel).forEach(n => list.push(n));
                list.forEach(n => {
                    if (seen.has(n) || n.closest('.tx-header,.tx-footer')) return;
                    seen.add(n);
                    const idx = n.parentElement ? Array.prototype.indexOf.call(n.parentElement.children, n) : 0;
                    n.style.transitionDelay = Math.min(idx, 8) * 60 + 'ms';
                    n.classList.add('tx-rv');
                    if (n.getBoundingClientRect().top < window.innerHeight * 0.92) requestAnimationFrame(() => n.classList.add('in'));
                    else io.observe(n);
                });
            };
            scan(document.body);
            new MutationObserver(muts => muts.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) scan(n); }))).observe(document.body, { childList: true, subtree: true });
        }

        // Number count-up: <span data-count="33">
        document.querySelectorAll('[data-count]').forEach(el => {
            const to = parseInt(el.getAttribute('data-count'), 10) || 0;
            if (reduce || !('IntersectionObserver' in window)) { el.textContent = to; return; }
            const io = new IntersectionObserver(es => es.forEach(e => {
                if (!e.isIntersecting) return; io.disconnect();
                const t0 = performance.now(), dur = 1400;
                const step = (t) => { const p = Math.min(1, (t - t0) / dur); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); };
                requestAnimationFrame(step);
            }), { threshold: .4 });
            io.observe(el);
        });
    });
})();
