/* tracker.js: The main list: rows, ratings, filters, search, progress, Up next and render(). */

function updateProgress() {
    let mainWatched = 0, wayTotal = 0;
    let watchedPhases = [];
    const way = currentWay(), inWay = way ? new Set(way.pool().map(i => i.id)) : null;      // following a journey: the big bar counts that journey's titles
    
    db.forEach(sec => {
        if (sec.excludeProgress) return;
        let validItems = sec.items.filter(i => !i.upcoming && (!inWay || inWay.has(i.id)));
        wayTotal += validItems.length;
        let watchedCount = validItems.filter(i => userData[i.id].watched).length;
        if (watchedCount > 0) {
            watchedPhases.push({ color: sec.color, count: watchedCount });
            mainWatched += watchedCount;
        }
    });
    
    const denom = way ? wayTotal : totalMainMCUItems;
    let totalPct = denom > 0 ? (mainWatched / denom) * 100 : 0;
    let fillBg = 'transparent';
    
    // Build the dynamic, perfectly smooth gradient out of strictly the colors that are currently checked
    if (watchedPhases.length === 1) {
        fillBg = watchedPhases[0].color;
    } else if (watchedPhases.length > 1) {
        let gradientStops = [];
        let runningCount = 0;
        
        watchedPhases.forEach((phase) => {
            let sharePct = (phase.count / mainWatched) * 100;
            let startPct = (runningCount / mainWatched) * 100;
            let midPct = startPct + (sharePct / 2);
            gradientStops.push(`${phase.color} ${midPct}%`);
            runningCount += phase.count;
        });
        
        let firstColor = watchedPhases[0].color;
        let lastColor = watchedPhases[watchedPhases.length - 1].color;
        fillBg = `linear-gradient(to right, ${firstColor} 0%, ${gradientStops.join(', ')}, ${lastColor} 100%)`;
    }
    
    const fillEl = document.getElementById('main-progress-fill');
    if (fillEl) {
        fillEl.style.width = totalPct + '%';
        fillEl.style.background = fillBg;
    }
    
    const eb = document.getElementById('progress-eyebrow'), lv = document.getElementById('leave-way');
    if (eb) eb.textContent = way ? `Following · ${way.name}` : 'Universe progress';
    if (lv) lv.style.display = way ? '' : 'none';
    const pctText = document.getElementById('progress-percent');
    if (pctText) pctText.innerText = (Math.round(totalPct) || 0) + '%';
}

function updateMiniProgressBars() {
    db.forEach((sec, idx) => {
        let validItems = sec.items.filter(i => !i.upcoming);
        let watched = validItems.filter(item => userData[item.id].watched).length;
        let pct = validItems.length > 0 ? Math.round((watched / validItems.length) * 100) : 0;
        
        let wrapperEl = document.getElementById(`mini-prog-wrapper-${idx}`);
        let fillEl = document.getElementById(`mini-prog-${idx}`);
        let textEl = document.getElementById(`mini-pct-${idx}`);
        let phaseCheck = document.getElementById(`phase-check-${idx}`);
        
        if (wrapperEl) { wrapperEl.removeAttribute('title'); wrapperEl.dataset.tip = `${watched} / ${validItems.length} watched · ${validItems.length - watched} left`; }
        if (fillEl) fillEl.style.width = pct + '%';
        if (textEl) textEl.innerText = pct + '%';
        if (phaseCheck) phaseCheck.checked = (watched === validItems.length && validItems.length > 0);
        const card = document.getElementById(`pcard-${idx}`);
        if (card) {
            card.dataset.meta = `${watched} / ${validItems.length} watched`;
            card.querySelector('.pcd-meta').innerText = card.dataset.meta;
            card.querySelector('.pcd-bar i').style.width = pct + '%';
            card.querySelector('.pcd-pct').innerText = pct + '%';
            card.classList.toggle('done', pct === 100 && validItems.length > 0);
            card.dataset.watching = (watched < validItems.length && (watched > 0 || validItems.some(i => { const u = userData[i.id]; return u && u.inProgress && !u.watched; }))) ? '1' : '';
        }

        if (pct === 100 && !userData[`${sec.category}_completed`] && validItems.length > 0) {
            fireConfetti({ particleCount: 150, spread: 80, origin: { y: 0.6 }, colors: [sec.color, '#ffffff', '#e62429'], zIndex: 9999 });
            userData[`${sec.category}_completed`] = true; persist();
        } else if (pct < 100 && userData[`${sec.category}_completed`]) {
            userData[`${sec.category}_completed`] = false; persist();
        }
    });
    markPhaseCards();
}

function updateLeaderboard() {
    const rated = allDbItems.filter(i => userData[i.id] && userData[i.id].rating > 0)
        .sort((a, b) => userData[b.id].rating - userData[a.id].rating).slice(0, 10);
    const lb = document.getElementById('leaderboard'); if (!lb) return;
    lb.innerHTML = rated.length === 0 ? '<li>No ratings yet!</li>' : '';
    rated.forEach((item, idx) => lb.innerHTML += `<li><span>${idx+1}. ${titleHTML(item)}</span> <span class="lb-score">${userData[item.id].rating}/10</span></li>`);
}

function getNextUnwatched() {
    for (const id of getQueue()) {           // your queue comes first, in the order you set
        const it = itemById(id);
        if (it && !it.upcoming && userData[it.id]) return it;
    }
    const way = currentWay(), chrono = way ? way.mode === 'chrono' : viewMode === 'chrono';
    let searchList = chrono ? [...allDbItems].sort((a, b) => (a.c || 999) - (b.c || 999)) : allDbItems;
    if (way) { const pool = way.pool(); searchList = chrono ? searchList.filter(i => pool.includes(i)) : pool; }
    if (viewMode === 'shows') searchList = searchList.filter(i => !!i.episodes);
    if (viewMode === 'movies') searchList = searchList.filter(i => !i.episodes);
    return searchList.find(item =>
        !userData[item.id].watched && !item.excludeProgress && !item.upcoming &&
        (showNonCanon || !NON_CANON_CATEGORIES.includes(item.category))
    ) || null;
}

function updateUpNext() {
    const next = getNextUnwatched();
    document.getElementById('up-next').innerHTML = next ? titleHTML(next) : "All caught up!";
    const upLabel = document.getElementById('up-next-label'); if (upLabel) upLabel.innerText = (next && queueHas(next.id)) ? 'Up next · from your queue' : (currentWay() ? `Up next · ${currentWay().name}` : 'Up next');

    const jumpBtn = document.getElementById('btn-jump');
    if (jumpBtn) {
        jumpBtn.innerText = next ? 'Jump to it' : 'Nothing left';
        jumpBtn.classList.toggle('done', !next);
    }
}

/* Scrolls to the next unwatched title, opening its phase / clearing filters if they hide it */
/* Jump to any title: opens its phase, clears filters if they hide it, scrolls and highlights */
function findRow(id) { return document.querySelector(['#content', '#phase-modal', '#show-modal', '#franchise-modal', '#way-modal'].map(c => `${c} .item-wrapper[data-id="${id}"]`).join(', ')); }

function jumpToItem(id) {
    if (id === undefined || id === null) return;
    if ((viewMode === 'shows' || viewMode === 'movies') && !findRow(id)) {      // Shows / Movies mode has cards, not rows: open that show's (or franchise's) page
        const it = itemById(id);
        if (it && (viewMode === 'shows' ? !!it.episodes : !it.episodes)) { if (!showNonCanon && NON_CANON_CATEGORIES.includes(it.category)) toggleNonCanon(); if (viewMode === 'shows') openShow(showKeyOf(it)); else openFranchise(movieKeyOf(it)); }
        else if (it) { leavePage(true); setMode('mcu'); }
    }
    if (viewMode === 'ways' && curPage !== 'way') openWayPage((currentWay() || WATCH_WAYS[0]).mode);      // the Journeys page has no rows: open the journey you follow (or the first one)
    let wrapper = findRow(id);
    if (!wrapper && !showNonCanon) { toggleNonCanon(); if (curPage === 'way') renderWayDetail(curWay()); wrapper = findRow(id); }   // the title lives in a non-canon phase
    if (!wrapper) return;

    if (wrapper.style.display === 'none') {      // hidden by a filter or the search box
        document.getElementById('search-input').value = '';
        setFilter('all');
    }
    revealPhaseOf(wrapper);
    const content = wrapper.closest('.section-content');
    if (content && content.style.display === 'none') togglePhase(content.previousElementSibling);

    wrapper.scrollIntoView({ behavior: 'smooth', block: 'center' });
    wrapper.classList.remove('jump-highlight');
    void wrapper.offsetWidth;                    // restart the animation if clicked again
    wrapper.classList.add('jump-highlight');
    setTimeout(() => wrapper.classList.remove('jump-highlight'), 2600);
}

function jumpToNext() { const item = getNextUnwatched(); if (item) jumpToItem(item.id); }

/* "Loki - Season 1" shows as: Loki [Season 1 tag]. Movies and one-season shows stay plain. */
function titleHTML(item) {
    const p = seasonParts(item);
    return p ? `${escHtml(showNameOf(item))}<span class="season-tag">Season ${p.n}</span>` : escHtml(item.title.replace(/\s\(\d{4}\)/, ''));
}

/* Opens the "all seasons" box. Only shows on shows that have 2+ seasons in the list. */
function seasonsBtn(item) {
    if (!item.episodes) return '';
    return `<button type="button" class="seasons-icon" title="Open the ${escHtml(showNameOf(item))} page" aria-label="Open the ${escHtml(showNameOf(item))} page" onclick="openShowOf('${item.id}')">${ic('layers')}</button>`;
}

/* Movies in a franchise of 2+ get the same kind of button: it opens the franchise's page */
function franchiseBtn(item) {
    if (item.episodes) return '';
    const f = franchiseOf(item); if (!f) return '';
    return `<button type="button" class="seasons-icon" title="Open the ${escHtml(f.name)} page" aria-label="Open the ${escHtml(f.name)} page" onclick="openFranchiseOf('${item.id}')">${ic('layers')}</button>`;
}

function updateNerdStats() {
    let watchedCount = 0; let totalMinutes = 0; let totalScore = 0; let countScore = 0; let phaseStats = {};
    db.forEach(sec => {
        phaseStats[sec.category] = { total: 0, count: 0 };
        sec.items.forEach(item => {
            if (userData[item.id].watched) watchedCount++;
            let runtimeToUse = userData[item.id].exactRuntime || item.r;
            if (item.episodes) totalMinutes += (runtimeToUse / item.episodes) * userData[item.id].watchedEps.filter(Boolean).length;
            else if (userData[item.id].watched) totalMinutes += runtimeToUse;
            if (userData[item.id].rating > 0) {
                totalScore += userData[item.id].rating; countScore++;
                phaseStats[sec.category].total += userData[item.id].rating; phaseStats[sec.category].count++;
            }
        });
    });
    
    document.getElementById('stat-count').innerText = watchedCount;
    document.getElementById('stat-time').innerText = `${Math.floor(totalMinutes/1440)}d ${Math.floor((totalMinutes%1440)/60)}h ${Math.round(totalMinutes%60)}m`;
    document.getElementById('stat-avg').innerText = countScore > 0 ? (totalScore / countScore).toFixed(1) + '/10' : '0/10';
    let bestPhase = 'None', bestAvg = 0;
    for (let p in phaseStats) {
        if (phaseStats[p].count > 0 && (phaseStats[p].total / phaseStats[p].count) > bestAvg) { bestAvg = phaseStats[p].total / phaseStats[p].count; bestPhase = p; }
    }
    document.getElementById('stat-phase').innerText = shortPhaseName(bestPhase);
}

function setFilter(type) {
    currentFilter = type;
    document.querySelectorAll('.filter-btn:not(.btn-random):not(.dev-btn):not(.btn-noncanon)').forEach(b => b.classList.remove('active'));
    document.getElementById('btn-filter-' + type).classList.add('active');
    
    // Toggle the immersive green Doomsday screen mode
    document.body.classList.toggle('doomsday-active', type === 'doomsday');
    
    applyFilterToDOM();
}

function applyFilterToDOM() {
    if (viewMode === 'ways') { applyWayCardFilter(); return; }
    if (viewMode === 'shows') { applyShowFilter(); return; }
    if (viewMode === 'movies') { applyMovieFilter(); return; }
    const query = document.getElementById('search-input').value.toLowerCase();
    document.querySelectorAll('#content .item-wrapper').forEach(wrapper => {
        const titleText = wrapper.getAttribute('data-full-title');
        const isWatched = wrapper.querySelector('.main-checkbox').checked;
        const inProgress = userData[wrapper.getAttribute('data-id')]?.inProgress;
        const dbItem = itemById(wrapper.getAttribute('data-id'));
        
        let show = true;
        if (currentFilter === 'watched' && !isWatched) show = false;
        if (currentFilter === 'unwatched' && isWatched) show = false;
        if (currentFilter === 'started' && (!inProgress || isWatched)) show = false;
        if (currentFilter === 'doomsday' && !dbItem?.dd) show = false;
        if (query !== '' && !titleText.toLowerCase().includes(query)) show = false;
        
        wrapper.style.display = show ? 'block' : 'none';
    });
    
    document.querySelectorAll('#content .section').forEach(sec => {
        const visibleItems = sec.querySelectorAll('.item-wrapper[style="display: block;"], .item-wrapper:not([style*="none"])');
        sec.style.display = visibleItems.length === 0 ? 'none' : 'block';
    });
    applyView();
}

function shortPhaseName(cat) {
    const m = cat.match(/(Phase \d)$/);
    return m ? m[1] : cat.replace(/\s+Universe$/, '');
}

const FILTER_LABELS = { watched: 'Watched', unwatched: 'Unwatched', started: 'Watching', doomsday: 'Doomsday' };

function itemMatchesFilter(item, f) {
    const u = userData[item.id] || {};
    if (f === 'watched') return !!u.watched;
    if (f === 'unwatched') return !u.watched;
    if (f === 'started') return !!u.inProgress && !u.watched;
    if (f === 'doomsday') return !!item.dd;
    return true;
}

function filterCountText(f, n) {
    if (f === 'watched') return `${n} watched`;
    if (f === 'unwatched') return `${n} unwatched`;
    if (f === 'started') return `${n} in progress`;
    return `${n} Doomsday title${n === 1 ? '' : 's'}`;
}

function updateFilterCounts() {
    if (viewMode === 'ways') {
        const ws = WATCH_WAYS.map(w => ({ st: wayStats(w), w })), c = { all: ws.length, watched: 0, unwatched: 0, started: 0, doomsday: 0 };
        ws.forEach(({ st }) => { if (st.total && st.done === st.total) c.watched++; else if (st.started) c.started++; else c.unwatched++; if (st.dd) c.doomsday++; });
        Object.keys(c).forEach(f => { const el = document.querySelector(`#btn-filter-${f} .chip-n`); if (el) el.innerText = c[f]; });
        return;
    }
    if (viewMode === 'movies') {
        const fr = buildFranchises().map(f => franchiseStats(f)), c = { all: fr.length, watched: 0, unwatched: 0, started: 0, doomsday: 0 };
        fr.forEach(t => { if (t.status === 'done') c.watched++; else if (t.status === 'part') c.started++; else c.unwatched++; if (t.dd) c.doomsday++; });
        Object.keys(c).forEach(f => { const el = document.querySelector(`#btn-filter-${f} .chip-n`); if (el) el.innerText = c[f]; });
        return;
    }
    if (viewMode === 'shows') {
        const sh = visibleShows().map(s => showStats(s)), c = { all: sh.length, watched: 0, unwatched: 0, started: 0, doomsday: 0 };
        sh.forEach(t => { if (t.status === 'done') c.watched++; else if (t.status === 'part') c.started++; else c.unwatched++; if (t.dd) c.doomsday++; });
        Object.keys(c).forEach(f => { const el = document.querySelector(`#btn-filter-${f} .chip-n`); if (el) el.innerText = c[f]; });
        return;
    }
    const items = allDbItems.filter(i => (showNonCanon || !NON_CANON_CATEGORIES.includes(i.category)) && (viewMode !== 'shows' || !!i.episodes) && (viewMode !== 'movies' || !i.episodes));
    const cnt = { all: items.length };
    ['watched', 'unwatched', 'started', 'doomsday'].forEach(f => cnt[f] = items.filter(i => itemMatchesFilter(i, f)).length);
    Object.keys(cnt).forEach(f => { const el = document.querySelector(`#btn-filter-${f} .chip-n`); if (el) el.innerText = cnt[f]; });
}

/* MCU shows its phases as cards (each opens its own page). Release order is the one flat list, phase by phase. */
function layoutIsGrid() { return viewMode !== 'release'; }

function applyView() {
    const grid = document.getElementById('phase-grid'), empty = document.getElementById('phase-empty');
    if (!grid) return;
    if (!layoutIsGrid()) { grid.style.display = 'none'; if (empty) empty.style.display = 'none'; return; }   // Release order: the scrolling list
    document.querySelectorAll('#content .section[data-sec]').forEach(sec => {      // grid layout: phases never stay collapsed
        const ct = sec.querySelector('.section-content'), tg = sec.querySelector('.phase-toggle');
        if (ct && ct.style.display === 'none') { ct.style.display = 'block'; if (tg) tg.innerHTML = ic('chevronDown'); }
    });
    // Typing a title searches every phase at once (a results list), so the grid steps aside
    if (document.getElementById('search-input').value.trim() !== '') { grid.style.display = 'none'; if (empty) empty.style.display = 'none'; return; }
    const filtered = currentFilter !== 'all';
    grid.style.display = '';
    let shown = 0;
    grid.querySelectorAll('.phase-card').forEach(card => {
        const meta = card.querySelector('.pcd-meta');
        if (filtered) {
            const n = db[+card.dataset.i].items.filter(it => itemMatchesFilter(it, currentFilter)).length;
            card.style.display = n ? '' : 'none';
            if (n) shown++;
            meta.innerText = filterCountText(currentFilter, n);
        } else { card.style.display = ''; shown++; if (card.dataset.meta) meta.innerText = card.dataset.meta; }
    });
    // the phase lists themselves live on their own page (see PHASE PAGES), so none are shown under the cards
    document.querySelectorAll('#content .section[data-sec]').forEach(sec => { sec.style.display = 'none'; });
    const pgc = document.getElementById('pg-count'); if (pgc) pgc.textContent = `${shown} phase${shown === 1 ? '' : 's'}`;
    const msg = filtered && !shown ? `No phases have ${FILTER_LABELS[currentFilter].toLowerCase()} titles.` : '';
    if (empty) { empty.innerText = msg; empty.style.display = msg ? '' : 'none'; }
}

function setMode(mode) {
    viewMode = ['chrono', 'shows', 'movies', 'ways', 'release'].includes(mode) ? mode : 'mcu';
    openPhase = null;
    document.body.classList.toggle('mode-ways', viewMode === 'ways');
    render();
    updateNavActive();
}

function updateStarsDisplay(starBoxes, rating) {
    starBoxes.forEach((box, idx) => {
        const fill = box.querySelector('.star-fill');
        const fullVal = (idx + 1) * 2; const halfVal = fullVal - 1;
        if (rating >= fullVal) fill.style.width = '100%';
        else if (rating === halfVal) fill.style.width = '50%';
        else fill.style.width = '0%';
    });
}

function toggleEps(expander) {
    const w = expander.closest('.item-wrapper'), el = w && w.querySelector('.episodes-container');
    if (!el) return;
    const open = el.style.display === 'none';
    el.style.display = open ? 'grid' : 'none'; expander.innerHTML = ic(open ? 'chevronUp' : 'chevronDown');
    expander.setAttribute('aria-expanded', open); expander.setAttribute('aria-label', open ? 'Hide episodes' : 'Show episodes');
}

function generateItemHTML(item, sectionColor) {
    const title = item.title;
    const cleanTitle = title.replace(/\s\(\d{4}\)/, '');
    const data = userData[item.id];
    const isShow = !!item.episodes;
    const isDD = item.dd ? 'doomsday-item' : '';
    
    let starsHTML = '';
    for(let i = 1; i <= 5; i++) starsHTML += `<div class="star-box" data-star="${i}"><span class="star-bg">${ic('star')}</span><span class="star-fill">${ic('star')}</span><div class="hitbox left" data-val="${(i * 2) - 1}"></div><div class="hitbox right" data-val="${i * 2}"></div></div>`;

    const safeID = title.replace(/[^a-zA-Z0-9]/g, '');
    let expanderHTML = isShow ? `<button type="button" class="expander" id="exp-${safeID}" aria-expanded="false" aria-label="Show episodes" onclick="toggleEps(this)">${ic('chevronDown')}</button>` : `<span class="expander-placeholder"></span>`;
    
    let epsHTML = '';
    if (isShow) {
        epsHTML = `<div class="episodes-container" id="eps-${safeID}" style="display:none;">`;
        for(let e = 0; e < item.episodes; e++) epsHTML += `<div class="ep-row"><label><input type="checkbox" class="ep-check" data-ep="${e}" style="--c:${sectionColor};accent-color: ${sectionColor};" ${data.watchedEps[e] ? 'checked' : ''}> Ep ${e+1}</label></div>`;
        epsHTML += `</div>`;
    }
    
    return `
        <div class="item-wrapper ${isDD}" data-id="${item.id}" data-full-title="${title}">
            <div class="item ${data.watched ? 'watched' : ''}">
                <div class="item-left">
                    ${expanderHTML}
                    <input type="checkbox" aria-label="Watched: ${escHtml(title)}" class="main-checkbox${data.inProgress && !data.watched ? ' is-progress' : ''}" style="--c:${sectionColor};accent-color:${sectionColor};" title="Click once: in progress. Click again: watched." ${data.watched ? 'checked' : ''}>
                    <img class="poster-img" alt="Poster">
                    <span class="title">${titleHTML(item)}</span>
                    <span class="watch-date"></span><span class="rw-badge"></span>
                </div>
                <div class="rating-container">
                    ${seasonsBtn(item)}${franchiseBtn(item)}
                    ${queueBtn(item)}
                    <button type="button" class="info-icon" title="View info" aria-label="View info" onclick="openInfo('${title.replace(/'/g, "\\'")}')"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg></button>
                    <button type="button" class="note-icon ${data.note ? 'active' : ''}" title="Review notes" aria-label="Review notes" aria-expanded="false"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg></button>
                    <button type="button" class="date-icon" title="Set watch date" aria-label="Set watch date"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/></svg></button>
                    <div class="star-rating" role="slider" tabindex="0" aria-label="Rating for ${escHtml(title)}" aria-valuemin="0" aria-valuemax="10" aria-valuenow="${data.rating || 0}" aria-valuetext="${data.rating ? data.rating + ' out of 10' : 'Not rated'}">${starsHTML}</div>
                    <span class="rating-value">${data.rating > 0 ? data.rating + '/10' : '-/10'}</span>
                </div>
            </div>
            ${epsHTML}
            <div class="note-box" style="display: none;"><textarea placeholder="Write your review or thoughts here..." aria-label="Notes for ${escHtml(title)}">${escHtml(data.note || '')}</textarea></div>
        </div>
    `;
}

function attachItemListeners(wrapperDiv, item, sectionColor) {
    const title = item.title; const isShow = !!item.episodes; const data = userData[item.id];
    const itemDiv = wrapperDiv.querySelector('.item');
    const mainCheckbox = wrapperDiv.querySelector('.main-checkbox');
    const epCheckboxes = wrapperDiv.querySelectorAll('.ep-check');
    const starBoxes = wrapperDiv.querySelectorAll('.star-box');
    const hitboxes = wrapperDiv.querySelectorAll('.hitbox');
    const ratingDisplay = wrapperDiv.querySelector('.rating-value');
    const noteIcon = wrapperDiv.querySelector('.note-icon');
    const noteBox = wrapperDiv.querySelector('.note-box');
    const textarea = wrapperDiv.querySelector('textarea');
    const startedIcon = { classList: { toggle: (c, on) => mainCheckbox.classList.toggle('is-progress', !!on), remove: () => mainCheckbox.classList.remove('is-progress'), add: () => mainCheckbox.classList.add('is-progress') } };
    const dateIcon = wrapperDiv.querySelector('.date-icon');
    if (dateIcon) dateIcon.addEventListener('click', () => openDateModal(item));
    
    posterObserver.observe(wrapperDiv);
    
    updateStarsDisplay(starBoxes, data.rating);
    
    // Status cycle on the main checkbox: empty -> clock (in progress) -> checkmark (watched) -> empty
    mainCheckbox.addEventListener('click', (e) => {
        const d = userData[item.id];
        if (!d.watched && !d.inProgress) {
            e.preventDefault();
            d.inProgress = true;
            mainCheckbox.classList.add('is-progress');
            save();
        }
    });

    if (isShow) {
        epCheckboxes.forEach(epCheck => {
            epCheck.addEventListener('change', (e) => {
                userData[item.id].watchedEps[parseInt(e.target.getAttribute('data-ep'))] = e.target.checked;
                const allWatched = userData[item.id].watchedEps.every(val => val === true);
                const someWatched = userData[item.id].watchedEps.some(val => val === true);
                
                userData[item.id].watched = allWatched; 
                if (allWatched) unqueueItem(item.id);
                mainCheckbox.checked = allWatched; 
                itemDiv.classList.toggle('watched', allWatched);
                
                // Auto-toggle in progress state for TV shows
                userData[item.id].inProgress = (!allWatched && someWatched);
                startedIcon.classList.toggle('active', userData[item.id].inProgress);
                
                save();
            });
        });
    }

    mainCheckbox.addEventListener('change', (e) => {
        userData[item.id].watched = e.target.checked; 
        itemDiv.classList.toggle('watched', e.target.checked);
        
        if (e.target.checked) {
            unqueueItem(item.id);
            userData[item.id].inProgress = false;
            startedIcon.classList.remove('active');
        } else if (isShow) {
            userData[item.id].inProgress = false;
            startedIcon.classList.remove('active');
        }

        if (isShow) { 
            userData[item.id].watchedEps.fill(e.target.checked); 
            epCheckboxes.forEach(cb => cb.checked = e.target.checked); 
        }
        save();
    });
    
    const starWrap = wrapperDiv.querySelector('.star-rating');
    const setRating = (val) => {
            userData[item.id].rating = val;
            if(userData[item.id].rating > 0) {
                userData[item.id].watched = true; 
                unqueueItem(item.id);
                userData[item.id].inProgress = false;
                startedIcon.classList.remove('active');
                mainCheckbox.checked = true; 
                itemDiv.classList.add('watched');
                if (isShow) { userData[item.id].watchedEps.fill(true); epCheckboxes.forEach(cb => cb.checked = true); }
            }
            ratingDisplay.innerText = userData[item.id].rating > 0 ? userData[item.id].rating + '/10' : '-/10';
            starWrap.setAttribute('aria-valuenow', userData[item.id].rating);
            starWrap.setAttribute('aria-valuetext', userData[item.id].rating ? userData[item.id].rating + ' out of 10' : 'Not rated');
            updateStarsDisplay(starBoxes, userData[item.id].rating); save();
    };
    hitboxes.forEach(hitbox => {
        const val = parseInt(hitbox.getAttribute('data-val'), 10);
        hitbox.addEventListener('mouseenter', () => updateStarsDisplay(starBoxes, val));
        hitbox.addEventListener('click', () => setRating(userData[item.id].rating === val ? 0 : val));
    });
    starWrap.addEventListener('keydown', (e) => {
        const cur = userData[item.id].rating || 0;
        const next = { ArrowRight: cur + 1, ArrowUp: cur + 1, ArrowLeft: cur - 1, ArrowDown: cur - 1, Home: 0, End: 10, Delete: 0, Backspace: 0 }[e.key];
        if (next === undefined) { if (/^[0-9]$/.test(e.key)) { e.preventDefault(); setRating(e.key === '0' ? 10 : +e.key); } return; }
        e.preventDefault(); setRating(Math.max(0, Math.min(10, next)));
    });
    wrapperDiv.querySelector('.star-rating').addEventListener('mouseleave', () => updateStarsDisplay(starBoxes, userData[item.id].rating));
    
    noteIcon.addEventListener('click', () => { noteBox.style.display = noteBox.style.display === 'none' ? 'block' : 'none'; noteIcon.setAttribute('aria-expanded', noteBox.style.display === 'block'); if(noteBox.style.display === 'block') textarea.focus(); });
    let noteTimer = 0;
    textarea.addEventListener('input', (e) => {
        userData[item.id].note = e.target.value; noteIcon.classList.toggle('active', e.target.value.trim() !== '');
        clearTimeout(noteTimer); noteTimer = setTimeout(persist, 400);      // notes only need saving, not a full dashboard refresh
    });
    textarea.addEventListener('blur', () => { clearTimeout(noteTimer); persist(); });
}

function render() {
    if (curPage === 'phase') leavePage(true);
    initializeData();
    const container = document.getElementById('content');
    container.innerHTML = '';
    if (viewMode === 'chrono' || viewMode === 'release') container.appendChild(waysBackBar(viewMode === 'chrono' ? 'Timeline' : 'Release order', viewMode === 'chrono' ? 'chrono' : 'release'));
    
    if (viewMode === 'chrono') {
        const secDiv = document.createElement('div'); secDiv.className = 'section';
        secDiv.innerHTML = `
            <div class="section-header no-collapse" style="--phase-color: var(--accent);">
                <div style="display:flex; align-items:center; gap: 10px;">
                    <span class="phase-toggle" aria-hidden="true" style="visibility:hidden">${ic('chevronDown')}</span>
                    <h2 style="margin: 0;">The Sacred Timeline (Chronological)</h2>
                </div>
            </div>
            <div class="section-content"></div>
        `;
        
        let chronoItems = [...allDbItems].filter(i => i.c !== undefined);
        if (!showNonCanon) {
            chronoItems = chronoItems.filter(i => i.category !== "Multiverse Legacy & Standalones" && i.category !== "Marvel Animated Legacy");
        }
        chronoItems.sort((a, b) => a.c - b.c);

        const contentDiv = secDiv.querySelector('.section-content');
        chronoItems.forEach(item => {
            const wrapperDiv = document.createElement('div');
            wrapperDiv.innerHTML = generateItemHTML(item, item.sectionColor);
            attachItemListeners(wrapperDiv.firstElementChild, item, item.sectionColor);
            contentDiv.appendChild(wrapperDiv.firstElementChild);
        });
        container.appendChild(secDiv);
    } else if (viewMode === 'shows') {
        renderShowsView(container);
    } else if (viewMode === 'movies') {
        renderMoviesView(container);
    } else if (viewMode === 'ways') {
        renderWaysView(container);
    } else {
        if (viewMode !== 'release') container.appendChild(buildPhaseGrid());
        const emptyMsg = document.createElement('p'); emptyMsg.id = 'phase-empty'; emptyMsg.className = 'phase-empty'; emptyMsg.style.display = 'none'; container.appendChild(emptyMsg);
        db.forEach((section, secIdx) => {
            if (!showNonCanon && (section.category === "Multiverse Legacy & Standalones" || section.category === "Marvel Animated Legacy")) {
                return;
            }

            const secDiv = document.createElement('div'); secDiv.className = 'section'; secDiv.dataset.sec = secIdx;
            
            let miniProg = `
                <div class="mini-progress-wrapper" id="mini-prog-wrapper-${secIdx}" tabindex="0">
                    <input type="checkbox" class="phase-checkbox" id="phase-check-${secIdx}" title="Mark entire phase watched" style="--c:${section.color}; accent-color: ${section.color}; margin-right: 10px;">
                    <span class="mini-progress-text" id="mini-pct-${secIdx}" style="color: ${section.color};">0%</span>
                    <div class="mini-progress-container">
                        <div class="mini-progress-fill" id="mini-prog-${secIdx}" style="background-color: ${section.color};"></div>
                    </div>
                </div>`;
                
            secDiv.innerHTML = `
                <div class="section-header" style="--phase-color: ${section.color};" onclick="togglePhase(this)">
                    <div style="display:flex; align-items:center; gap: 10px;">
                        <span class="phase-toggle">${ic('chevronDown')}</span>
                        <h2 style="margin: 0;">${shortPhaseName(section.category)}</h2>
                    </div>
                    <div onclick="event.stopPropagation()">${miniProg}</div>
                </div>
                <div class="section-content"></div>
            `;
            
            const contentDiv = secDiv.querySelector('.section-content');
            section.items.forEach(item => {
                const wrapperDiv = document.createElement('div');
                wrapperDiv.innerHTML = generateItemHTML(item, section.color);
                attachItemListeners(wrapperDiv.firstElementChild, item, section.color);
                contentDiv.appendChild(wrapperDiv.firstElementChild);
            });
            
            const phaseCheck = secDiv.querySelector('.phase-checkbox');
            if (phaseCheck) {
                phaseCheck.addEventListener('change', (e) => {
                    const isChecked = e.target.checked;
                    section.items.forEach(item => {
                        userData[item.id].watched = isChecked;
                        userData[item.id].inProgress = false;
                        if (item.episodes) userData[item.id].watchedEps.fill(isChecked);
                    });
                    
                    const itemWrappers = contentDiv.querySelectorAll('.item-wrapper');
                    itemWrappers.forEach(wrapper => {
                        const mainCb = wrapper.querySelector('.main-checkbox');
                        if(mainCb) mainCb.checked = isChecked;
                        
                        const itemDiv = wrapper.querySelector('.item');
                        if(itemDiv) {
                            if(isChecked) itemDiv.classList.add('watched');
                            else itemDiv.classList.remove('watched');
                        }
                        
                        if(mainCb) mainCb.classList.remove('is-progress');
                        
                        const epCbs = wrapper.querySelectorAll('.ep-check');
                        epCbs.forEach(cb => cb.checked = isChecked);
                    });
                    
                    save(); 
                });
            }
            
            container.appendChild(secDiv);
        });
    }
    updateDashboards();
}

/* keep the cards and the open show's header in sync with every tick */
function refreshOpenViews() {
    if (viewMode === 'shows') refreshShowCards();
    if (viewMode === 'movies') refreshMovieCards();
    if (curPage === 'franchise') { const f = curFranchise(); if (f) renderFranchiseHead(f); }
    if (curPage === 'show') { const s = curShow(); if (s) renderShowHead(s); }
    if (curPage === 'phase') updatePhaseHead();
    if (viewMode === 'ways') refreshWayCards();
    if (curPage === 'way') { const w = curWay(); if (w) renderWayHead(w); }
}
