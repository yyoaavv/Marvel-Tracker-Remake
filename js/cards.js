/* cards.js: Shared card pieces: tags and multi-colour progress bars. */

/* ==============================================================
   SHARED CARD BITS: tags (Complete / Up next / Watching / Following) and combined-colour bars
============================================================== */
function setTags(el, tags) { if (el) el.innerHTML = tags.map(([t, c]) => `<i class="tg ${c}">${t}</i>`).join(''); }

/* card tags for a show / franchise: Complete, or Up next and/or Watching */
function cardTags(status, isNext) {
    if (status === 'done') return [['Complete', 'done']];
    return [...(isNext ? [['Up next', 'next']] : []), ...(status === 'part' ? [['Watching', 'watch']] : [])];
}

/* The big bar's trick: the fill blends the colours of the phases you have watched, weighted by how much of each. */
function comboFill(parts) {
    parts = parts.filter(p => p.count > 0); if (!parts.length) return '';
    if (parts.length === 1) return parts[0].color;
    const total = parts.reduce((a, p) => a + p.count, 0); let run = 0;
    const stops = parts.map(p => { const mid = (run + p.count / 2) / total * 100; run += p.count; return `${p.color} ${mid}%`; });
    return `linear-gradient(to right, ${parts[0].color} 0%, ${stops.join(', ')}, ${parts[parts.length - 1].color} 100%)`;
}

function colorParts(items, weight) {
    const m = new Map();
    items.forEach(i => { const w = weight(i); if (w > 0) m.set(i.sectionColor, (m.get(i.sectionColor) || 0) + w); });
    return [...m].map(([color, count]) => ({ color, count }));
}

function paintBar(i, fill, pct) { i.style.width = pct + '%'; i.style.background = fill || ''; }

function seasonEpsW(i) { const u = userData[i.id] || {}; return u.watched ? (i.episodes || 0) : (u.watchedEps || []).filter(Boolean).length; }

function showFill(s) { return comboFill(colorParts(s.seasons, seasonEpsW)); }

function movieFill(f) { return comboFill(colorParts(f.movies.filter(m => !m.upcoming), m => (userData[m.id] || {}).watched ? 1 : 0)); }

function wayFill(w) { return comboFill(colorParts(w.pool().filter(i => !i.upcoming && (showNonCanon || isCanonItem(i))), i => (userData[i.id] || {}).watched ? 1 : 0)); }

/* ---- Journeys tab: the same search + filter chips as every other tab ---- */
function applyWayCardFilter() {
    const q = document.getElementById('search-input').value.trim().toLowerCase();
    let shown = 0;
    document.querySelectorAll('.journey-card').forEach(c => {
        const w = WATCH_WAYS.find(x => x.mode === c.dataset.mode); if (!w) return;
        const st = wayStats(w), done = st.total && st.done === st.total; let ok = true;
        if (currentFilter === 'watched' && !done) ok = false;
        if (currentFilter === 'unwatched' && (done || st.started)) ok = false;
        if (currentFilter === 'started' && (done || !st.started)) ok = false;
        if (currentFilter === 'doomsday' && !st.dd) ok = false;
        if (q && !w.name.toLowerCase().includes(q)) ok = false;
        c.style.display = ok ? '' : 'none'; if (ok) shown++;
    });
    const cnt = document.getElementById('sg-count'); if (cnt) cnt.textContent = `${shown} journey${shown === 1 ? '' : 's'}`;
}

function setWayWatched(val) {
    const w = curWay(); if (!w) return;
    wayItems(w).forEach(i => {
        if (i.upcoming) return;
        const u = userData[i.id]; u.watched = val; u.inProgress = false; if (u.watchedEps) u.watchedEps.fill(val); if (val) unqueueItem(i.id);
    });
    save(); renderWayDetail(w);
}
