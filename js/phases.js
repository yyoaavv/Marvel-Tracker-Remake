/* phases.js: MCU tab: phase grid, phase cards and phase pages. */

/* ==============================================================
   PHASE GRID: pick a phase card, then see only that phase
============================================================== */
let openPhase = null;

function buildPhaseGrid() {
    const grid = document.createElement('div'); grid.id = 'phase-grid'; grid.className = 'pg-cards';
    grid.innerHTML = `<div class="section-header no-collapse pg-head" style="--phase-color: var(--accent);"><div style="display:flex; align-items:center; gap: 10px;"><span class="phase-toggle" aria-hidden="true" style="visibility:hidden">${ic('chevronDown')}</span><h2 style="margin: 0;">Marvel Phases</h2></div><span class="sg-count" id="pg-count"></span></div>` + db.map((sec, i) => {
        if (!showNonCanon && NON_CANON_CATEGORIES.includes(sec.category)) return '';
        const total = sec.items.filter(it => !it.upcoming).length;
        const nm = shortPhaseName(sec.category), ph = (nm.match(/\d$/) || [nm.charAt(0)])[0];
        return `<button type="button" class="phase-card" id="pcard-${i}" data-i="${i}" style="--pc:${sec.color}" onclick="openPhaseView(${i})">
            <span class="pcd-poster"><span class="pcd-ph">${escHtml(ph)}</span><img alt="" style="display:none"><span class="pcd-tag"></span></span>
            <span class="pcd-body">
                <b class="pcd-title">${escHtml(nm)}</b>
                <span class="pcd-meta">0 / ${total} watched</span>
                <span class="pcd-row"><span class="pcd-bar"><i></i></span><span class="pcd-pct">0%</span></span>
            </span>
        </button>`;
    }).join('');
    grid.querySelectorAll('.phase-card').forEach(observePhaseCard);
    return grid;
}

function markPhaseCards() {
    const next = getNextUnwatched();
    document.querySelectorAll('.phase-card').forEach(card => {
        const done = card.classList.contains('done'), isNext = !!next && !done && db[+card.dataset.i].category === next.category;
        card.classList.toggle('is-next', isNext);
        setTags(card.querySelector('.pcd-tag'), done ? [['Complete', 'done']] : [...(isNext ? [['Up next', 'next']] : []), ...(card.dataset.watching ? [['Watching', 'watch']] : [])]);
    });
}

/* ==============================================================
   PHASE CARDS: each phase / universe shows the poster of its flagship title
============================================================== */
function phasePosterTitle(sec) {
    const MAIN = {
        'The Infinity Saga - Phase 1': 'The Avengers (2012)',
        'The Infinity Saga - Phase 2': 'Avengers: Age of Ultron (2015)',
        'The Infinity Saga - Phase 3': 'Avengers: Endgame (2019)',
        'The Multiverse Saga - Phase 4': 'Spider-Man: No Way Home (2021)',
        'The Multiverse Saga - Phase 5': 'Thunderbolts* (2025)',
        'The Multiverse Saga - Phase 6': 'Avengers: Doomsday (2026)',
        'Marvel One-Shots': 'Agent Carter (2013)',
        'The Defenders Saga': 'Daredevil - Season 1',
        "Fox's X-Men Universe": 'X-Men: Days of Future Past (2014)',
        "Fox's Fantastic Four": 'Fantastic Four (2005)',
        "Sony's Spider-Man Legacy": 'Spider-Man (2002)',
        'Legacy Marvel Television': 'Agents of S.H.I.E.L.D. - Season 1',
        'Multiverse Legacy & Standalones': 'Blade (1998)',
        'Marvel Animated Legacy': 'Big Hero 6 (2014)'
    };
    const t = MAIN[sec.category];
    return t && sec.items.some(i => i.title === t) ? t : sec.items[0].title;      // unknown section: its first title
}

let _phaseObs = null;

function observePhaseCard(card) {
    if (!_phaseObs) _phaseObs = new IntersectionObserver((entries, obs) => {
        entries.forEach(en => {
            if (!en.isIntersecting) return;
            const i = +en.target.dataset.i;
            loadPosterFor(en.target.querySelector('img'), 'phase:' + db[i].category, phasePosterTitle(db[i]), en.target.querySelector('.pcd-poster'));
            obs.unobserve(en.target);
        });
    }, { rootMargin: '250px' });
    _phaseObs.observe(card);
}

/* ==============================================================
   PHASE PAGES: a phase card opens its own page (poster, stats, then the list of titles),
   the same kind of page a show has. The phase's real list is moved onto the page and put back
   when you leave, so ticks, ratings and notes behave exactly like they do everywhere else.
============================================================== */
let _phaseHome = null;

function phaseRelease() {
    if (!_phaseHome) return;
    const { sec, ph } = _phaseHome; _phaseHome = null;
    if (ph.isConnected) ph.replaceWith(sec); else sec.remove();
}

function phaseStats(idx) {
    const cat = db[idx].category, rows = dataRows().filter(r => r.cat === cat), rated = rows.filter(r => r.rating > 0);
    const n = rows.length, w = rows.filter(r => r.status === 'watched').length;
    return { n, w, mins: dtSum(rows, r => r.total), minsW: dtSum(rows, r => r.watchedMin),
             avg: rated.length ? dtSum(rated, r => r.rating) / rated.length : 0, pct: n ? Math.round(w / n * 100) : 0 };
}

function phaseKicker(cat) {
    if (NON_CANON_CATEGORIES.includes(cat)) return 'Non-canon';
    const parts = cat.split(' - ');
    return parts.length > 1 ? parts[0] : 'Universe';
}

function openPhaseView(idx) {
    const sec = document.querySelector(`#content .section[data-sec="${idx}"]`); if (!sec) return;
    phaseRelease();
    openPhase = idx;
    const ph = document.createElement('span'); ph.hidden = true; sec.before(ph);
    _phaseHome = { sec, ph };
    const host = document.getElementById('pd-items'); host.innerHTML = ''; host.appendChild(sec);
    sec.style.display = 'block';
    const ct = sec.querySelector('.section-content'); if (ct) ct.style.display = 'block';
    sec.querySelectorAll('.item-wrapper').forEach(w => { w.style.display = 'block'; });      // a phase page always lists every title
    buildPhaseHead(idx);
    pageEnter('phase');
    const m = document.getElementById('phase-modal'); m.style.display = 'flex'; m.scrollTop = 0;
}

function buildPhaseHead(idx) {
    const head = document.getElementById('pd-head'), sec = db[idx]; if (!head) return;
    const nm = shortPhaseName(sec.category), ph = (nm.match(/\d$/) || [nm.charAt(0)])[0];
    head.style.setProperty('--sc', sec.color);
    head.innerHTML = `
        <div class="sd-poster"><span class="sd-ph">${escHtml(ph)}</span><img alt="${escHtml(nm)}" style="display:none"></div>
        <div class="sd-info">
            <span class="sd-kicker">${escHtml(phaseKicker(sec.category))}</span>
            <h2>${escHtml(nm)}</h2>
            <p class="sd-sub" id="pd-sub"></p>
            <div class="sd-prog"><div class="sd-bar"><i id="pd-bar"></i></div><b id="pd-pct"></b></div>
            <div class="sd-stats">
                <div><b id="pd-s1"></b><span>Titles watched</span></div>
                <div><b id="pd-s2"></b><span>Time watched</span></div>
                <div><b id="pd-s3"></b><span>Time left</span></div>
                <div><b id="pd-s4"></b><span>Average rating</span></div>
            </div>
            <div class="sd-actions"><button type="button" class="sd-btn primary" id="pd-mark" onclick="setPhaseWatched(this.dataset.val === '1')"></button></div>
        </div>`;
    loadPosterFor(head.querySelector('img'), 'phase:' + sec.category, phasePosterTitle(sec), head.querySelector('.sd-poster'));
    updatePhaseHead();
}

function updatePhaseHead() {
    if (openPhase === null) return;
    const $ = id => document.getElementById(id); if (!$('pd-sub')) return;
    const st = phaseStats(openPhase), done = st.n > 0 && st.w === st.n, b = $('pd-mark');
    $('pd-sub').textContent = `${st.n} title${st.n === 1 ? '' : 's'} · ${fmtDur(st.mins)} total`;
    $('pd-bar').style.width = st.pct + '%'; $('pd-pct').textContent = st.pct + '%';
    $('pd-s1').textContent = `${st.w}/${st.n}`; $('pd-s2').textContent = fmtDur(st.minsW);
    $('pd-s3').textContent = fmtDur(Math.max(0, st.mins - st.minsW)); $('pd-s4').textContent = st.avg ? st.avg.toFixed(1) + '/10' : '-';
    b.textContent = done ? 'Mark all unwatched' : 'Mark all watched'; b.dataset.val = done ? '0' : '1';
}

function setPhaseWatched(val) {
    const cb = document.getElementById('phase-check-' + openPhase); if (!cb) return;
    cb.checked = val; cb.dispatchEvent(new Event('change'));      // same code path as the phase checkbox
}

/* Jumping to a title in grid layout opens its phase page first */
function revealPhaseOf(el) {
    const sec = el && el.closest('.section'); if (!sec) return;
    const content = sec.querySelector('.section-content');
    if (content && content.style.display === 'none') togglePhase(content.previousElementSibling);
    if (sec.dataset.sec !== undefined && layoutIsGrid() && !sec.closest('#phase-modal') && document.getElementById('search-input').value.trim() === '') openPhaseView(+sec.dataset.sec);
}

/* After a show page (opened from a list) closes, bring the list's rows up to date with what was ticked there */
function syncRows() {
    document.querySelectorAll('#content .item-wrapper').forEach(w => {
        const u = userData[w.dataset.id]; if (!u) return;
        const cb = w.querySelector('.main-checkbox'); if (cb) { cb.checked = !!u.watched; cb.classList.toggle('is-progress', !!u.inProgress && !u.watched); }
        const it = w.querySelector('.item'); if (it) it.classList.toggle('watched', !!u.watched);
        w.querySelectorAll('.ep-check').forEach((c, i) => { c.checked = !!(u.watchedEps || [])[i]; });
        const rv = w.querySelector('.rating-value'); if (rv) rv.textContent = u.rating > 0 ? u.rating + '/10' : '-/10';
        updateStarsDisplay(w.querySelectorAll('.star-box'), u.rating || 0);
        const ni = w.querySelector('.note-icon'); if (ni) ni.classList.toggle('active', !!(u.note || '').trim());
        const ta = w.querySelector('textarea'); if (ta && ta.value !== (u.note || '')) ta.value = u.note || '';
    });
}
