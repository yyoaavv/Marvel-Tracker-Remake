/* movies.js: Movies tab: franchise cards and a franchise's page. */

/* ==============================================================
   MOVIES: franchise cards (with posters). Click one to open its page with every movie in it.
   Same idea as Shows: grid = cards, list = every franchise in release order with its movies together.
============================================================== */
const FRANCHISE_RULES = [      // first match wins (order matters)
    ['Marvel One-Shots', i => i.category === 'Marvel One-Shots'],
    ['Avengers', i => /^(The )?Avengers\b/.test(i.title)],
    ['Ultimate Avengers', i => /^Ultimate Avengers/.test(i.title)],
    ['LEGO Marvel', i => /^LEGO Marvel/.test(i.title)],
    ['Wolverine', i => /^(X-Men Origins: Wolverine|The Wolverine|Logan)/.test(i.title)],
    ['X-Men', i => /^(X-Men|X2)/.test(i.title)],
    ['Deadpool', i => /^Deadpool/.test(i.title)],
    ['Iron Man', i => /Iron Man/.test(i.title)],
    ['Thor', i => /Thor/.test(i.title)],
    ['Captain America', i => /^Captain America/.test(i.title)],
    ['Captain Marvel', i => /^(Captain Marvel|The Marvels)/.test(i.title)],
    ['Guardians of the Galaxy', i => /Guardians of the Galaxy/.test(i.title)],
    ['Ant-Man', i => /^Ant-Man/.test(i.title)],
    ['Doctor Strange', i => /^Doctor Strange/.test(i.title)],
    ['Black Panther', i => /^Black Panther/.test(i.title)],
    ['Hulk', i => /Hulk/.test(i.title)],
    ['Fantastic Four', i => /Fantastic Four/.test(i.title)],
    ['Punisher', i => /^(The )?Punisher/.test(i.title)],
    ['Blade', i => /^Blade/.test(i.title)],
    ['Ghost Rider', i => /^Ghost Rider/.test(i.title)],
    ['Venom', i => /^Venom/.test(i.title)],
    ['Spider-Verse', i => /Spider-Verse/.test(i.title)],
    ['The Amazing Spider-Man', i => /^The Amazing Spider-Man/.test(i.title)],
    ['Spider-Man Trilogy', i => /^Spider-Man( \d)? \(/.test(i.title)],
    ['Spider-Man', i => /^Spider-Man:/.test(i.title)]
];

let _franchiseOf = null;

function franchiseOf(item) {      // { key, name, count } for a movie
    if (!_franchiseOf) {
        _franchiseOf = {};
        const counts = {};
        allDbItems.forEach(i => {
            if (i.episodes) return;
            const r = FRANCHISE_RULES.find(x => x[1](i));
            const name = r ? r[0] : i.title.replace(/\s\(\d{4}\)/, ''), key = r ? r[0].toLowerCase() : 'id' + i.id;
            _franchiseOf[i.id] = { key, name }; counts[key] = (counts[key] || 0) + 1;
        });
        Object.values(_franchiseOf).forEach(f => { f.count = counts[f.key]; });
    }
    return _franchiseOf[item.id] || null;
}

const movieKeyOf = it => (franchiseOf(it) || { key: 'id' + it.id }).key;

const movieYear = it => +((it.title.match(/\((\d{4})\)/) || [])[1] || 0);

let _moviesByKey = {}, curFranchiseKey = null;

function buildFranchises() {
    const map = new Map();
    allDbItems.forEach(i => {
        if (i.episodes || (!showNonCanon && !isCanonItem(i))) return;
        const f = franchiseOf(i), k = f.key;
        if (!map.has(k)) map.set(k, { key: k, name: f.name, movies: [] });
        map.get(k).movies.push(i);
    });
    return [...map.values()].map(f => {
        f.movies = f.movies.map((m, n) => [m, n]).sort((a, b) => (movieYear(a[0]) - movieYear(b[0])) || (a[1] - b[1])).map(x => x[0]);
        f.poster = f.movies.find(m => isCanonItem(m) && !m.upcoming) || f.movies.find(m => !m.upcoming) || f.movies[0];
        f.color = f.poster.sectionColor; return f;
    });
}

function franchiseStats(f) {
    const real = f.movies.filter(m => !m.upcoming);
    let w = 0, started = false, mins = 0, minsW = 0, rs = 0, rn = 0, dd = false;
    real.forEach(m => {
        const u = userData[m.id] || {}, t = u.exactRuntime || m.r || 0;
        mins += t; if (u.watched) { w++; minsW += t; }
        if (u.watched || u.inProgress) started = true;
        if (u.rating > 0) { rs += u.rating; rn++; }
    });
    f.movies.forEach(m => { if (m.dd) dd = true; });
    return { n: real.length, w, mins, minsW, dd, avg: rn ? rs / rn : 0, pct: real.length ? Math.round(w / real.length * 100) : 0,
             status: real.length && w === real.length ? 'done' : (started ? 'part' : 'none') };
}

function movieCardHTML(f) {
    return `<button type="button" class="show-card movie-card" title="${escHtml(f.name)}" data-key="${escHtml(f.key)}" style="--sc:${f.color}" onclick="openFranchise(this.dataset.key)">
        <span class="sc-poster"><span class="sc-ph">${escHtml(f.name.charAt(0))}</span><img alt="" style="display:none"><span class="sc-tag"></span></span>
        <b class="sc-title">${escHtml(f.name)}</b>
        <span class="sc-meta"></span>
        <span class="sc-bar"><i></i></span>
    </button>`;
}

function refreshMovieCards() {
    const next = getNextUnwatched(), nextKey = next && !next.episodes ? movieKeyOf(next) : null;
    document.querySelectorAll('.movie-card').forEach(c => {
        const f = _moviesByKey[c.dataset.key]; if (!f) return;
        const st = franchiseStats(f), n = f.movies.length;
        c.dataset.status = st.status;
        setTags(c.querySelector('.sc-tag'), cardTags(st.status, nextKey === f.key));
        c.querySelector('.sc-meta').textContent = `${n} movie${n > 1 ? 's' : ''} · ${st.w}/${st.n} watched`;
        paintBar(c.querySelector('.sc-bar i'), movieFill(f), st.pct);
    });
}

const movieCardObserver = new IntersectionObserver((entries, obs) => {
    entries.forEach(en => { if (en.isIntersecting) { const f = _moviesByKey[en.target.dataset.key]; if (f) loadPosterFor(en.target.querySelector('img'), 'fr:' + f.key, f.poster.title, en.target); obs.unobserve(en.target); } });
}, { rootMargin: '250px' });

function renderMoviesView(container) {
    const list = buildFranchises(); _moviesByKey = {}; list.forEach(f => _moviesByKey[f.key] = f);
    const wrap = document.createElement('div'); wrap.className = 'section';
    wrap.innerHTML = `
        <div class="section-header no-collapse" style="--phase-color: var(--accent);">
            <div style="display:flex; align-items:center; gap: 10px;">
                <span class="phase-toggle" aria-hidden="true" style="visibility:hidden">${ic('chevronDown')}</span>
                <h2 style="margin: 0;">Marvel Movies</h2>
            </div>
            <span class="sg-count" id="sg-count"></span>
        </div>
        <div class="show-grid" id="show-grid">${list.map(movieCardHTML).join('')}</div>
        <p class="phase-empty" id="show-empty" style="display:none">No movies match.</p>`;
    container.appendChild(wrap);
    wrap.querySelectorAll('.movie-card').forEach(c => movieCardObserver.observe(c)); refreshMovieCards();
}

function applyMovieFilter() {
    const q = document.getElementById('search-input').value.trim().toLowerCase();
    let shown = 0;
    document.querySelectorAll('.movie-card').forEach(c => {
        const f = _moviesByKey[c.dataset.key]; if (!f) return;
        const st = franchiseStats(f); let ok = true;
        if (currentFilter === 'watched' && st.status !== 'done') ok = false;
        if (currentFilter === 'unwatched' && st.status !== 'none') ok = false;
        if (currentFilter === 'started' && st.status !== 'part') ok = false;
        if (currentFilter === 'doomsday' && !st.dd) ok = false;
        if (q && !(f.name.toLowerCase().includes(q) || f.movies.some(m => m.title.toLowerCase().includes(q)))) ok = false;
        c.style.display = ok ? '' : 'none'; if (ok) shown++;
    });
    const empty = document.getElementById('show-empty'), cnt = document.getElementById('sg-count');
    if (empty) empty.style.display = shown ? 'none' : '';
    if (cnt) cnt.textContent = `${shown} franchise${shown === 1 ? '' : 's'}`;
}

/* ---- a franchise's page ---- */
function openFranchiseOf(id) { const it = itemById(id); if (it) openFranchise(movieKeyOf(it), curPage === 'phase' && openPhase !== null ? openPhase : null); }

function openFranchise(key, fromPhase) {
    const f = _moviesByKey[key] || buildFranchises().find(x => x.key === key); if (!f) return;
    _showReturn = (fromPhase === undefined || fromPhase === null) ? null : fromPhase;
    curFranchiseKey = f.key; renderFranchiseDetail(f);
    pageEnter('franchise');
    const m = document.getElementById('franchise-modal'); m.style.display = 'flex'; m.scrollTop = 0;
}

function curFranchise() { return _moviesByKey[curFranchiseKey] || buildFranchises().find(x => x.key === curFranchiseKey); }

function renderFranchiseDetail(f) {
    document.getElementById('fr-detail').innerHTML = `<div class="sd-head" id="fr-head"></div>
        <div class="section sd-section"><div class="section-content" id="fr-movies"></div></div>`;
    renderFranchiseHead(f);
    const cont = document.getElementById('fr-movies');
    f.movies.forEach(item => {
        const w = document.createElement('div'); w.innerHTML = generateItemHTML(item, item.sectionColor);
        attachItemListeners(w.firstElementChild, item, item.sectionColor); cont.appendChild(w.firstElementChild);
    });
}

function renderFranchiseHead(f) {
    const head = document.getElementById('fr-head'); if (!head) return;
    const st = franchiseStats(f), n = f.movies.length, phases = [...new Set(f.movies.map(i => shortPhaseName(i.category)))].join(' · ');
    head.style.setProperty('--sc', f.color);
    head.innerHTML = `
        <div class="sd-poster"><span class="sd-ph">${escHtml(f.name.charAt(0))}</span><img alt="${escHtml(f.name)}" style="display:none"></div>
        <div class="sd-info">
            <span class="sd-kicker">${escHtml(phases)}</span>
            <h2>${escHtml(f.name)}</h2>
            <p class="sd-sub">${n} movie${n > 1 ? 's' : ''} · ${fmtDur(st.mins)} total</p>
            <div class="sd-prog"><div class="sd-bar"><i style="width:${st.pct}%;background:${movieFill(f) || 'var(--sc)'}"></i></div><b>${st.pct}%</b></div>
            <div class="sd-stats">
                <div><b>${st.w}/${st.n}</b><span>Movies watched</span></div>
                <div><b>${fmtDur(st.minsW)}</b><span>Time watched</span></div>
                <div><b>${fmtDur(Math.max(0, st.mins - st.minsW))}</b><span>Time left</span></div>
                <div><b>${st.avg ? st.avg.toFixed(1) + '/10' : '-'}</b><span>Average rating</span></div>
            </div>
            <div class="sd-actions">
                <button type="button" class="sd-btn primary" onclick="setFranchiseWatched(${st.status !== 'done'})">${st.status === 'done' ? 'Mark all unwatched' : 'Mark all watched'}</button>
            </div>
        </div>`;
    loadPosterFor(head.querySelector('img'), 'fr:' + f.key, f.poster.title, head.querySelector('.sd-poster'));
}

function setFranchiseWatched(val) {
    const f = curFranchise(); if (!f) return;
    f.movies.forEach(i => { if (i.upcoming) return; const u = userData[i.id]; u.watched = val; u.inProgress = false; if (val) unqueueItem(i.id); });
    save(); renderFranchiseDetail(f);
}
