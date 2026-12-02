/* journeys.js: Journeys tab: Release order / Timeline cards and a journey's page. */

/* ==============================================================
   JOURNEYS (watch ways): the different ways to work through the MCU. Right now: Release order and Timeline.
   A card opens that journey's page (poster, stats and the full list). Pressing Follow there makes the big
   progress bar and Up next follow that journey; you can leave it any time. Nothing is followed automatically.
============================================================== */
const WAYS_NAME = 'Journeys';

/* Release dates (year-month) so "Release order" is truly everything in the order it came out, not phase by phase. */
function releaseKey(i) {
    const d = i.rel;
    if (d) { const [y, m] = d.split('-').map(Number); return y + (m - 1) / 12; }
    const y = (i.title.match(/\((\d{4})\)/) || [])[1];
    return y ? +y + 0.5 : 9999;                 // unknown: by the year in its name, or last
}

function releaseSorted(list) {
    const pos = new Map(allDbItems.map((it, n) => [it.id, n]));
    return [...list].sort((a, b) => (releaseKey(a) - releaseKey(b)) || (pos.get(a.id) - pos.get(b.id)));
}

const WATCH_WAYS = [
    { mode: 'release', icon: 'film', name: 'Release order', kicker: 'In the order it came out', poster: 'Iron Man (2008)', blurb: 'Every Marvel title, all in the order it came out.', pool: () => releaseSorted(allDbItems) },
    { mode: 'main', icon: 'sparkles', name: 'Main Saga', kicker: 'The MCU, Phase 1 to 6', poster: 'Avengers: Infinity War (2018)', blurb: 'Just the main MCU, Phase 1 to 6, in release order. No Agents of S.H.I.E.L.D., X-Men, Sony or Netflix.', pool: () => releaseSorted(allDbItems.filter(i => /Phase \d$/.test(i.category))) },
    { mode: 'chrono', icon: 'clock', name: 'Timeline', kicker: 'The Sacred Timeline', poster: 'Captain America: The First Avenger (2011)', blurb: 'The Sacred Timeline: every title in the order the story happens.', pool: () => allDbItems.filter(i => i.c !== undefined) },
    { mode: 'xmen', icon: 'zap', name: 'X-Men', kicker: 'Every mutant story', poster: 'X-Men: Days of Future Past (2014)', blurb: 'All things X-Men in release order: the Fox films, Deadpool and Logan, Legion and The Gifted, Deadpool & Wolverine, and the animated series when Non-canon is on.',
      pool: () => releaseSorted(allDbItems.filter(i => /X-Men|X2:|Wolverine|Logan|Deadpool|New Mutants|^Legion$|^The Gifted$|Generation X/.test(i.title))) },
    { mode: 'doomsday', icon: 'alert', name: 'Road to Doomsday', kicker: 'The Doomsday prep list', poster: 'Avengers: Infinity War (2018)', blurb: 'Only the titles you need before Avengers: Doomsday, in release order, ending with the movie itself.',
      pool: () => releaseSorted(allDbItems.filter(i => i.dd || i.id === 213)) },
];

function currentWay() { const m = userData && userData.__way; return WATCH_WAYS.find(w => w.mode === m) || null; }

function wayStats(w) {
    const items = w.pool().filter(i => !i.upcoming && (showNonCanon || isCanonItem(i)));
    const done = items.filter(i => userData[i.id] && userData[i.id].watched).length;
    const started = done > 0 || items.some(i => { const u = userData[i.id]; return u && (u.inProgress || (u.watchedEps || []).some(Boolean)); });
    return { total: items.length, done, started, dd: w.pool().some(i => i.dd), pct: items.length ? Math.round(done / items.length * 100) : 0 };
}

function setWay(mode) {
    if (mode) userData.__way = mode; else delete userData.__way;
    persist(); updateDashboards(); refreshWayCards(); refreshWayBar();
}

function followWay(mode) {
    const w = WATCH_WAYS.find(x => x.mode === mode); if (!w) return;
    setWay(mode); toastMsg(`Following ${w.name}`, 'Your journey. Leave anytime', w.icon);
}

function leaveWay() {
    const w = currentWay(); if (!w) return;
    setWay(null); toastMsg(`Left ${w.name}`, 'You can follow it again anytime', 'compass');
}

function toggleWay(mode) { const w = currentWay(); if (w && w.mode === mode) leaveWay(); else followWay(mode); }

function openWay(mode) { openWayPage(mode); }
      // a card opens the journey's page; you only follow it by pressing Follow

function waysBackBar(label, mode) {
    const bar = document.createElement('div'); bar.className = 'phase-back';
    bar.innerHTML = `<button type="button" onclick="setMode('ways')">${ic('chevronRight')} ${WAYS_NAME}</button><span class="pb-title">${escHtml(label)}</span><button type="button" class="way-follow" id="way-follow" data-mode="${mode}" onclick="toggleWay(this.dataset.mode)"></button>`;
    setTimeout(refreshWayBar, 0);
    return bar;
}

function refreshWayBar() {
    const b = document.getElementById('way-follow'); if (!b) return;
    const on = !!currentWay() && currentWay().mode === b.dataset.mode;
    b.textContent = on ? 'Leave this journey' : 'Follow this journey'; b.classList.toggle('on', on);
}

function wayCardHTML(w) {
    return `<button type="button" class="show-card journey-card" data-mode="${w.mode}" title="${escHtml(w.blurb)}" style="--sc:var(--accent)" onclick="openWay('${w.mode}')">
        <span class="sc-poster"><span class="sc-ph">${escHtml(w.name.charAt(0))}</span><img alt="" style="display:none"><span class="sc-tag"></span></span>
        <b class="sc-title">${escHtml(w.name)}</b>
        <span class="sc-meta"></span>
        <span class="sc-bar"><i></i></span>
    </button>`;
}

function refreshWayCards() {
    const cur = currentWay();
    document.querySelectorAll('.journey-card').forEach(c => {
        const w = WATCH_WAYS.find(x => x.mode === c.dataset.mode); if (!w) return;
        const st = wayStats(w), following = !!cur && cur.mode === w.mode, done = st.total && st.done === st.total;
        c.dataset.status = done ? 'done' : (st.started ? 'part' : 'none');
        c.dataset.following = following ? '1' : '';
        setTags(c.querySelector('.sc-tag'), done ? [...(following ? [['Following', 'next']] : []), ['Complete', 'done']] : [...(following ? [['Following', 'next']] : []), ...(st.started ? [['Watching', 'watch']] : [])]);
        c.querySelector('.sc-meta').textContent = `${st.done} / ${st.total} watched`;
        paintBar(c.querySelector('.sc-bar i'), wayFill(w), st.pct);
    });
}

const wayCardObserver = new IntersectionObserver((entries, obs) => {
    entries.forEach(en => { if (en.isIntersecting) { const w = WATCH_WAYS.find(x => x.mode === en.target.dataset.mode); if (w) loadPosterFor(en.target.querySelector('img'), 'way:' + w.mode, w.poster, en.target); obs.unobserve(en.target); } });
}, { rootMargin: '250px' });

function renderWaysView(container) {
    const wrap = document.createElement('div'); wrap.className = 'section';
    wrap.innerHTML = `
        <div class="section-header no-collapse" style="--phase-color: var(--accent);">
            <div style="display:flex; align-items:center; gap: 10px;">
                <span class="phase-toggle" aria-hidden="true" style="visibility:hidden">${ic('chevronDown')}</span>
                <h2 style="margin: 0;">${WAYS_NAME}</h2>
            </div>
            <span class="sg-count" id="sg-count"></span>
        </div>
        <div class="show-grid" id="way-grid">${WATCH_WAYS.map(wayCardHTML).join('')}</div>`;
    container.appendChild(wrap);
    wrap.querySelectorAll('.journey-card').forEach(c => wayCardObserver.observe(c));
    refreshWayCards(); applyWayCardFilter();
}

/* ==============================================================
   A JOURNEY'S PAGE: same layout as a show or franchise page (poster, stats, Follow button),
   then one flat list in that order: no phase sections.
============================================================== */
let curWayMode = null;

function curWay() { return WATCH_WAYS.find(x => x.mode === curWayMode) || null; }

function wayItems(w) {
    let list = w.pool().filter(i => showNonCanon || isCanonItem(i));
    if (w.mode === 'chrono') list = [...list].sort((a, b) => (a.c || 999) - (b.c || 999));
    return list;
}

function openWayPage(mode) {
    const w = WATCH_WAYS.find(x => x.mode === mode); if (!w) return;
    curWayMode = mode; renderWayDetail(w);
    pageEnter('way');
    const m = document.getElementById('way-modal'); m.style.display = 'flex'; m.scrollTop = 0;
}

function renderWayDetail(w) {
    document.getElementById('way-detail').innerHTML = `<div class="sd-head" id="way-head"></div>
        <div class="section sd-section"><div class="section-content way-list" id="way-items"></div></div>`;
    renderWayHead(w);
    const cont = document.getElementById('way-items'), frag = document.createDocumentFragment();
    wayItems(w).forEach(item => {
        const d = document.createElement('div'); d.innerHTML = generateItemHTML(item, item.sectionColor);
        const t = d.querySelector('.title'), yr = (item.rel || '').slice(0, 4);      // flat mixed lists have look-alike names, so show the release year
        if (t && yr) t.insertAdjacentHTML('beforeend', `<span class="year-tag">${yr}</span>`);
        attachItemListeners(d.firstElementChild, item, item.sectionColor); frag.appendChild(d.firstElementChild);
    });
    cont.appendChild(frag);
}

function wayHeadStats(w) {
    const items = w.pool().filter(i => !i.upcoming && (showNonCanon || isCanonItem(i)));
    let done = 0, mins = 0, minsW = 0, rs = 0, rn = 0;
    items.forEach(i => {
        const u = userData[i.id] || {}, r = i.r || 0;
        mins += r; if (u.rating > 0) { rs += u.rating; rn++; }
        if (u.watched) { done++; minsW += r; }
        else if (i.episodes) minsW += r * (u.watchedEps || []).filter(Boolean).length / i.episodes;
    });
    return { n: items.length, done, mins, minsW, avg: rn ? rs / rn : 0, pct: items.length ? Math.round(done / items.length * 100) : 0 };
}

function renderWayHead(w) {
    const head = document.getElementById('way-head'); if (!head) return;
    const st = wayHeadStats(w), following = !!currentWay() && currentWay().mode === w.mode;
    head.style.setProperty('--sc', 'var(--accent)');
    head.innerHTML = `
        <div class="sd-poster"><span class="sd-ph">${escHtml(w.name.charAt(0))}</span><img alt="${escHtml(w.name)}" style="display:none"></div>
        <div class="sd-info">
            <span class="sd-kicker">${escHtml(w.kicker)}${following ? ' · Following' : ''}</span>
            <h2>${escHtml(w.name)}</h2>
            <p class="sd-sub">${st.n} titles · ${fmtDur(st.mins)} total</p>
            <div class="sd-prog"><div class="sd-bar"><i style="width:${st.pct}%;background:${wayFill(w) || 'var(--accent)'}"></i></div><b>${st.pct}%</b></div>
            <div class="sd-stats">
                <div><b>${st.done}/${st.n}</b><span>Titles watched</span></div>
                <div><b>${fmtDur(st.minsW)}</b><span>Time watched</span></div>
                <div><b>${fmtDur(Math.max(0, st.mins - st.minsW))}</b><span>Time left</span></div>
                <div><b>${st.avg ? st.avg.toFixed(1) + '/10' : '-'}</b><span>Average rating</span></div>
            </div>
            <div class="sd-actions">
                <button type="button" class="sd-btn ${following ? '' : 'primary'}" onclick="toggleWay('${w.mode}')">${following ? 'Leave this journey' : 'Follow this journey'}</button>
                <button type="button" class="sd-btn ${st.done === st.n && st.n ? 'primary' : ''}" onclick="setWayWatched(${st.done !== st.n})">${st.done === st.n && st.n ? 'Mark all unwatched' : 'Mark all watched'}</button>
            </div>
        </div>`;
    loadPosterFor(head.querySelector('img'), 'way:' + w.mode, w.poster, head.querySelector('.sd-poster'));
}
