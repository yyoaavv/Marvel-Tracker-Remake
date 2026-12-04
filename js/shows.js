/* shows.js: Shows tab: show cards and a show's page. */

/* ==============================================================
   SHOWS: a grid of show cards (with posters). Click one to open its page with every season.
============================================================== */
let _showsByKey = {}, curShowKey = null;

const showPosterCache = {};

const showKeyOf = it => { const p = seasonParts(it); return p ? p.base : 'id' + it.id; };

const fmtHrs = min => (Math.round(min / 6) / 10) + 'h';

function buildShows() {
    const map = new Map();
    allDbItems.forEach(i => {
        if (!i.episodes) return;
        const k = showKeyOf(i);
        if (!map.has(k)) map.set(k, { key: k, name: showNameOf(i), seasons: [] });
        map.get(k).seasons.push(i);
    });
    return [...map.values()].map(s => {
        s.seasons.sort((a, b) => ((seasonParts(a) || {}).n || 0) - ((seasonParts(b) || {}).n || 0));
        s.first = s.seasons[0]; s.color = s.first.sectionColor; return s;
    });
}

function visibleShows() { return buildShows().filter(s => s.seasons.some(i => showNonCanon || !NON_CANON_CATEGORIES.includes(i.category))); }

function showStats(s) {
    let epsT = 0, epsW = 0, wSeasons = 0, started = false, mins = 0, minsW = 0, rs = 0, rn = 0, dd = false;
    s.seasons.forEach(i => {
        const u = userData[i.id] || {}, n = i.episodes || 0, w = u.watched ? n : (u.watchedEps || []).filter(Boolean).length;
        epsT += n; epsW += w; mins += i.r || 0; minsW += n ? (i.r || 0) * w / n : 0;
        if (u.watched) wSeasons++;
        if (u.watched || u.inProgress || w > 0) started = true;
        if (u.rating > 0) { rs += u.rating; rn++; }
        if (i.dd) dd = true;
    });
    return { epsT, epsW, wSeasons, mins, minsW, dd, avg: rn ? rs / rn : 0, pct: epsT ? Math.round(epsW / epsT * 100) : 0,
             status: wSeasons === s.seasons.length ? 'done' : (started ? 'part' : 'none') };
}

function showCardHTML(s) {
    return `<button type="button" class="show-card" title="${escHtml(s.name)}" data-key="${escHtml(s.key)}" style="--sc:${s.color}" onclick="openShow(this.dataset.key)">
        <span class="sc-poster"><span class="sc-ph">${escHtml(s.name.charAt(0))}</span><img alt="" style="display:none"><span class="sc-tag"></span></span>
        <b class="sc-title">${escHtml(s.name)}</b>
        <span class="sc-meta"></span>
        <span class="sc-bar"><i></i></span>
    </button>`;
}

function refreshShowCards() {
    const next = getNextUnwatched(), nextKey = next && next.episodes ? showKeyOf(next) : null;
    document.querySelectorAll('.show-card').forEach(c => {
        const s = _showsByKey[c.dataset.key]; if (!s) return;
        const st = showStats(s), n = s.seasons.length;
        c.dataset.status = st.status;
        setTags(c.querySelector('.sc-tag'), cardTags(st.status, nextKey === s.key));
        c.querySelector('.sc-meta').textContent = `${n} season${n > 1 ? 's' : ''} · ${st.epsW}/${st.epsT} eps`;
        paintBar(c.querySelector('.sc-bar i'), showFill(s), st.pct);
    });
}

const showCardObserver = new IntersectionObserver((entries, obs) => {
    entries.forEach(en => { if (en.isIntersecting) { loadShowPoster(en.target.querySelector('img'), _showsByKey[en.target.dataset.key], en.target); obs.unobserve(en.target); } });
}, { rootMargin: '250px' });

function loadShowPoster(img, s, holder) { if (s) loadPosterFor(img, s.key, s.first.title, holder); }

function loadPosterFor(img, cacheKey, title, holder) {
    if (!img) return;
    const done = () => { img.style.display = 'block'; if (holder) holder.classList.add('has-poster'); showPosterCache[cacheKey] = img.currentSrc || img.src; };
    img.addEventListener('load', done, { once: true });
    if (showPosterCache[cacheKey]) { img.src = showPosterCache[cacheKey]; return; }
    fetchPoster(title, img, 'w342');
}

function renderShowsView(container) {
    const shows = visibleShows(); _showsByKey = {}; shows.forEach(s => _showsByKey[s.key] = s);
    const wrap = document.createElement('div'); wrap.className = 'section';
    wrap.innerHTML = `
        <div class="section-header no-collapse" style="--phase-color: var(--accent);">
            <div style="display:flex; align-items:center; gap: 10px;">
                <span class="phase-toggle" aria-hidden="true" style="visibility:hidden">${ic('chevronDown')}</span>
                <h2 style="margin: 0;">Marvel Shows &amp; Series</h2>
            </div>
            <span class="sg-count" id="sg-count"></span>
        </div>
        <div class="show-grid" id="show-grid">${shows.map(showCardHTML).join('')}</div>
        <p class="phase-empty" id="show-empty" style="display:none">No shows match.</p>`;
    container.appendChild(wrap);
    wrap.querySelectorAll('.show-card').forEach(c => showCardObserver.observe(c)); refreshShowCards();
}

function applyShowFilter() {
    const q = document.getElementById('search-input').value.trim().toLowerCase();
    let shown = 0;
    document.querySelectorAll('.show-card').forEach(c => {
        const s = _showsByKey[c.dataset.key]; if (!s) return;
        const st = showStats(s); let ok = true;
        if (currentFilter === 'watched' && st.status !== 'done') ok = false;
        if (currentFilter === 'unwatched' && st.status !== 'none') ok = false;
        if (currentFilter === 'started' && st.status !== 'part') ok = false;
        if (currentFilter === 'doomsday' && !st.dd) ok = false;
        if (q && !(s.name.toLowerCase().includes(q) || s.seasons.some(i => i.title.toLowerCase().includes(q)))) ok = false;
        c.style.display = ok ? '' : 'none'; if (ok) shown++;
    });
    const empty = document.getElementById('show-empty'), cnt = document.getElementById('sg-count');
    if (empty) empty.style.display = shown ? 'none' : '';
    if (cnt) cnt.textContent = `${shown} show${shown === 1 ? '' : 's'}`;
}

/* ---- the show's page ---- */
let _showReturn = null;
      // set when a show's page was opened from a phase page, so Back goes back to that phase
function openShowOf(id) { const it = itemById(id); if (it) openShow(showKeyOf(it), curPage === 'phase' && openPhase !== null ? openPhase : null); }

function openShow(key, fromPhase) {
    const s = _showsByKey[key] || buildShows().find(x => x.key === key); if (!s) return;
    _showReturn = (fromPhase === undefined || fromPhase === null) ? null : fromPhase;
    curShowKey = s.key; renderShowDetail(s);
    pageEnter('show');
    const m = document.getElementById('show-modal'); m.style.display = 'flex'; m.scrollTop = 0;
}

function renderShowDetail(s) {
    document.getElementById('show-detail').innerHTML = `<div class="sd-head" id="sd-head"></div>
        <div class="section sd-section"><div class="section-content" id="sd-seasons"></div></div>`;
    renderShowHead(s);
    const cont = document.getElementById('sd-seasons');
    s.seasons.forEach(item => {
        const w = document.createElement('div'); w.innerHTML = generateItemHTML(item, item.sectionColor);
        attachItemListeners(w.firstElementChild, item, item.sectionColor); cont.appendChild(w.firstElementChild);
    });
}

function renderShowHead(s) {
    const head = document.getElementById('sd-head'); if (!head) return;
    const st = showStats(s), n = s.seasons.length, phases = [...new Set(s.seasons.map(i => shortPhaseName(i.category)))].join(' · ');
    head.style.setProperty('--sc', s.color);
    head.innerHTML = `
        <div class="sd-poster"><span class="sd-ph">${escHtml(s.name.charAt(0))}</span><img alt="${escHtml(s.name)}" style="display:none"></div>
        <div class="sd-info">
            <span class="sd-kicker">${escHtml(phases)}</span>
            <h2>${escHtml(s.name)}</h2>
            <p class="sd-sub">${n} season${n > 1 ? 's' : ''} · ${st.epsT} episodes · ${fmtHrs(st.mins)} total</p>
            <div class="sd-prog"><div class="sd-bar"><i style="width:${st.pct}%;background:${showFill(s) || 'var(--sc)'}"></i></div><b>${st.pct}%</b></div>
            <div class="sd-stats">
                <div><b>${st.wSeasons}/${n}</b><span>Seasons watched</span></div>
                <div><b>${st.epsW}/${st.epsT}</b><span>Episodes watched</span></div>
                <div><b>${fmtHrs(st.minsW)}</b><span>Time watched</span></div>
                <div><b>${st.avg ? st.avg.toFixed(1) + '/10' : '-'}</b><span>Average rating</span></div>
            </div>
            <div class="sd-actions">
                <button type="button" class="sd-btn primary" onclick="setShowWatched(${st.status !== 'done'})">${st.status === 'done' ? 'Mark all unwatched' : 'Mark all watched'}</button>
                <button type="button" class="sd-btn" onclick="openShowInfo()">Show info</button>
            </div>
        </div>`;
    loadShowPoster(head.querySelector('img'), s, head.querySelector('.sd-poster'));
}

function curShow() { return _showsByKey[curShowKey] || buildShows().find(x => x.key === curShowKey); }

function openShowInfo() { const s = curShow(); if (s) openInfo(s.first.title); }

function setShowWatched(val) {
    const s = curShow(); if (!s) return;
    s.seasons.forEach(i => { const u = userData[i.id]; u.watched = val; u.inProgress = false; if (u.watchedEps) u.watchedEps.fill(val); if (val) unqueueItem(i.id); });
    save(); renderShowDetail(s);
}
