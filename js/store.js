/* store.js: Your save: loading, cleaning, saving, import/export, undo, migration and watch dates. */

// While Sandbox Mode is on, this holds a copy of the real save and NOTHING is written to localStorage
let sandboxBackup = null;

const SAVE_KEY = 'marvelTrackerV6', PREV_KEY = 'marvelTrackerV6_prev', BROKEN_KEY = 'marvelTrackerV6_broken';

function persist() {
    if (sandboxBackup !== null) return;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(userData)); }
    catch (e) { console.warn('Could not save', e); if (typeof toastMsg === 'function') toastMsg('Could not save', 'Your browser storage may be full or blocked.', 'alert'); }
}

/* Reads the save. A damaged save is kept aside (never deleted) so the app still opens. */
function loadSave() {
    let raw = null;
    try { raw = localStorage.getItem(SAVE_KEY); } catch (e) { return {}; }
    if (!raw) return {};
    try {
        const obj = JSON.parse(raw);
        if (obj && typeof obj === 'object' && !Array.isArray(obj)) return obj;
        throw new Error('not an object');
    } catch (e) {
        try { localStorage.setItem(BROKEN_KEY, raw); } catch (_) {}
        window.__saveWasBroken = true;
        return {};
    }
}

/* Cleans a save (from storage, a backup file or a link) so every field has the type the app expects.
   This also means nothing from an imported file can sneak HTML into the page. */
function sanitizeUserData(src) {
    if (!src || typeof src !== 'object' || Array.isArray(src)) throw new Error('bad-format');
    const out = {}, num = (v, lo, hi) => { v = Number(v); return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : undefined; };
    const idOf = new Map();                        // "875" -> 875 (save keys are strings, database ids are numbers)
    db.forEach(sec => sec.items.forEach(i => idOf.set(String(i.id), i.id)));
    const ids = { has: k => idOf.has(String(k)) };
    Object.entries(src).forEach(([k, v]) => {
        if (k === '__queue') { if (Array.isArray(v)) out.__queue = [...new Set(v.map(String))].filter(id => idOf.has(id)).map(id => idOf.get(id)); return; }
        if (k === '__way') { if (typeof v === 'string') out.__way = v.slice(0, 40); return; }
        if (k === '__ach' || k === '__stats') {
            if (v && typeof v === 'object' && !Array.isArray(v)) { out[k] = {}; Object.entries(v).forEach(([a, b]) => { const n = num(b, 0, 9e15); if (n !== undefined) out[k][String(a).slice(0, 60)] = n; }); }
            return;
        }
        if (k === '__settings') return;
        if (k === '__remind' || k === '__notified') { if (Array.isArray(v)) out[k] = [...new Set(v.map(String))].filter(id => idOf.has(id)); return; }
        if (k === '__plan') {
            if (v && typeof v === 'object') out.__plan = { min: num(v.min, 15, 960) || 120, order: v.order === 'chrono' ? 'chrono' : 'release',
                days: Array.isArray(v.days) ? [...new Set(v.days.map(Number).filter(d => d >= 0 && d <= 6))] : [0, 1, 2, 3, 4, 5, 6] };
            return;
        }
        if (k.endsWith('_completed')) { out[k] = !!v; return; }
        if (!v || typeof v !== 'object' || Array.isArray(v)) { if (!ids.has(k)) out[k] = v; return; }   // unknown keys from older versions are kept as-is (only by id-less keys)
        const d = {};
        d.watched = v.watched === true;
        d.inProgress = v.inProgress === true;
        d.rating = num(v.rating, 0, 10) || 0;
        d.rating = Math.round(d.rating);
        d.note = typeof v.note === 'string' ? v.note.slice(0, 20000) : '';
        if (Array.isArray(v.watchedEps)) d.watchedEps = v.watchedEps.map(x => x === true);
        if (v.epDates && typeof v.epDates === 'object') { d.epDates = {}; Object.entries(v.epDates).forEach(([e, t]) => { const n = num(t, 0, 9e15); if (n) d.epDates[parseInt(e, 10) || 0] = n; }); }
        ['watchedAt', 'exactRuntime'].forEach(f => { const n = num(v[f], 0, 9e15); if (n) d[f] = n; });
        if (Array.isArray(v.rewatches)) d.rewatches = v.rewatches.map(t => num(t, 0, 9e15)).filter(Boolean).slice(0, 500);
        out[k] = d;
    });
    return out;
}

let userData = (() => { try { return sanitizeUserData(loadSave()); } catch (e) { return {}; } })();

/* Replaces the whole save with new data (import, link, dev editor). The old save is kept for "Undo last import". */
function replaceUserData(incoming, source) {
    const clean = sanitizeUserData(incoming);          // throws if it isn't a save at all: nothing is touched
    if (sandboxBackup === null) { try { localStorage.setItem(PREV_KEY, JSON.stringify({ at: Date.now(), source, data: userData })); } catch (e) {} }
    userData = clean;
    migrateUserData(); initializeData(); rebaseWatchSnap(); save(); render();
    if (typeof refreshUndoRow === 'function') refreshUndoRow();
}

function undoLastImport() {
    let prev = null;
    try { prev = JSON.parse(localStorage.getItem(PREV_KEY) || 'null'); } catch (e) {}
    if (!prev || !prev.data) { toastMsg('Nothing to undo', 'No earlier save was kept on this device.', 'refresh'); return; }
    if (!confirm('Put back the save you had before your last import (' + new Date(prev.at).toLocaleString() + ')? Your current progress will be replaced.')) return;
    const cur = userData;
    userData = sanitizeUserData(prev.data);
    try { localStorage.setItem(PREV_KEY, JSON.stringify({ at: Date.now(), source: 'undo', data: cur })); } catch (e) {}
    migrateUserData(); initializeData(); rebaseWatchSnap(); save(); render();
    toastMsg('Save restored', 'Your previous progress is back.', 'refresh');
}

let totalMainMCUItems = 0;

let currentFilter = 'all';

/* Which list is showing: 'mcu' (phase cards), 'movies', 'shows', 'ways' (Journeys cards), 'release' (Release order) or 'chrono' (Timeline) */
let viewMode = 'mcu';

/* Moves old title-keyed progress to the new 3-digit item IDs (safe to run repeatedly) */
function migrateUserData() {
    let changed = false;
    allDbItems.forEach(item => {
        const old = userData[item.title];
        if (old !== undefined) {
            if (userData[item.id] === undefined) userData[item.id] = old;
            delete userData[item.title];
            changed = true;
        }
    });
    // Carry the "phase completed" flag over when a category gets renamed
    Object.entries(CATEGORY_RENAMES).forEach(([oldName, newName]) => {
        const oldKey = `${oldName}_completed`, newKey = `${newName}_completed`;
        if (userData[oldKey] !== undefined) {
            if (userData[newKey] === undefined) userData[newKey] = userData[oldKey];
            delete userData[oldKey];
            changed = true;
        }
    });
    if (changed) persist();
}

function initializeData() {
    migrateUserData();
    totalMainMCUItems = 0;
    db.forEach(sec => {
        sec.items.forEach(item => {
            if (!sec.excludeProgress && !item.upcoming) totalMainMCUItems++;
            if (!userData[item.id]) userData[item.id] = { watched: false, rating: 0, note: "" };
            if (userData[item.id].inProgress === undefined) userData[item.id].inProgress = false;
            if (item.episodes && !userData[item.id].watchedEps) userData[item.id].watchedEps = new Array(item.episodes).fill(userData[item.id].watched ? true : false);
            if(userData[item.id].note === undefined) userData[item.id].note = "";
        });
    });
}

/* ---------- Watch dates ----------
   A title gets a date the moment it becomes "watched" and loses it when it is un-watched.
   Titles that were already watched before this feature stay undated (you can add a date in their info window). */
let watchSnap = {}, watchSnapRef = null;

let epSnap = {};          // id -> array of which episodes were watched last time we looked (to date each new episode)
function rebaseWatchSnap() {
    watchSnap = {}; epSnap = {};
    allDbItems.forEach(i => {
        const u = userData[i.id]; if (!u) return;
        if (u.watched) watchSnap[i.id] = true;
        if (i.episodes && Array.isArray(u.watchedEps)) epSnap[i.id] = u.watchedEps.slice();
    });
    watchSnapRef = userData;
}

function syncWatchDates() {
    if (watchSnapRef !== userData) { rebaseWatchSnap(); return; }   // whole save was replaced (import, sync link, sandbox): do not stamp
    const now = Date.now();
    allDbItems.forEach(item => {
        const u = userData[item.id]; if (!u) return;
        if (u.watched && !watchSnap[item.id]) { if (!u.watchedAt) u.watchedAt = now; watchSnap[item.id] = true; }
        else if (!u.watched && watchSnap[item.id]) { delete u.watchedAt; delete watchSnap[item.id]; }
        // Episode dates: every episode gets the day it was ticked, however it was ticked (single box, whole show, Mark all...)
        if (item.episodes && Array.isArray(u.watchedEps)) {
            const before = epSnap[item.id] || [];
            u.watchedEps.forEach((on, e) => {
                if (on && !before[e]) { u.epDates = u.epDates || {}; if (!u.epDates[e]) u.epDates[e] = now; }
                else if (!on && before[e] && u.epDates) delete u.epDates[e];
            });
            if (u.epDates && !Object.keys(u.epDates).length) delete u.epDates;
            epSnap[item.id] = u.watchedEps.slice();
        }
    });
}

/* Everything you watched, as dated events: a movie, each dated episode, each rewatch. Used by the heatmap and streaks. */
function watchEvents(item) {
    const u = userData[item.id] || {}, name = item.title.replace(/\s\(\d{4}\)/, ''), out = [];
    const perEp = item.episodes ? (u.exactRuntime || item.r || 0) / item.episodes : 0;
    const epDays = u.epDates ? Object.entries(u.epDates) : [];
    if (item.episodes && epDays.length) epDays.forEach(([e, at]) => out.push({ at, label: `${name} ep ${+e + 1}`, min: perEp }));
    else if (u.watched && u.watchedAt) out.push({ at: u.watchedAt, label: name, min: u.exactRuntime || item.r || 0 });
    (u.rewatches || []).forEach(at => out.push({ at, label: `${name} (rewatch)`, min: u.exactRuntime || item.r || 0, rewatch: true }));
    return out;
}

/* ---------- Rewatches ---------- */
function addRewatch(id, dateStr) {
    const u = userData[id]; if (!u || !u.watched) return;
    let at = Date.now();
    if (dateStr) { const [y, m, d] = dateStr.split('-').map(Number); at = new Date(y, m - 1, d, 12).getTime(); }
    u.rewatches = (u.rewatches || []).concat(at).sort((a, b) => a - b);
    bumpStat('rewatchLogged');
    save(); renderWatchDateBox(itemById(id));
}
function removeRewatch(id, idx) {
    const u = userData[id]; if (!u || !u.rewatches) return;
    u.rewatches.splice(idx, 1); if (!u.rewatches.length) delete u.rewatches;
    save(); renderWatchDateBox(itemById(id));
}

function fmtWatchDate(ts) {
    const d = new Date(ts), sameYear = d.getFullYear() === new Date().getFullYear();
    return d.toLocaleDateString(undefined, sameYear ? { month: 'short', day: 'numeric' } : { month: 'short', day: 'numeric', year: 'numeric' });
}

function toDateInputValue(ts) {
    const d = new Date(ts), p = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function refreshWatchDates() {
    document.querySelectorAll('.item-wrapper').forEach(w => {
        const el = w.querySelector('.watch-date'); if (!el) return;
        const u = userData[w.getAttribute('data-id')];
        const has = u && u.watched && u.watchedAt;
        el.textContent = has ? fmtWatchDate(u.watchedAt) : '';
        el.title = has ? 'Watched on ' + new Date(u.watchedAt).toLocaleDateString(undefined, { dateStyle: 'full' }) : '';
        const di = w.querySelector('.date-icon');
        if (di) { di.classList.toggle('active', !!has); di.title = has ? 'Watched ' + fmtWatchDate(u.watchedAt) + ' (tap to change)' : 'Set watch date'; }
        const rw = w.querySelector('.rw-badge'), n = u && u.watched && u.rewatches ? u.rewatches.length : 0;
        if (rw) { rw.textContent = n ? `${n + 1}×` : ''; rw.title = n ? `Watched ${n + 1} times (${n} rewatch${n === 1 ? '' : 'es'})` : ''; }
        if (u && u.epDates) w.querySelectorAll('.ep-check').forEach(cb => {
            const at = u.epDates[cb.dataset.ep], lab = cb.closest('label');
            if (lab) lab.title = at ? 'Watched ' + fmtWatchDate(at) : '';
        });
    });
}

function updateRecentlyWatched() {
    const el = document.getElementById('recent-list'); if (!el) return;
    const rec = allDbItems.filter(i => userData[i.id] && userData[i.id].watched && userData[i.id].watchedAt)
        .sort((a, b) => userData[b.id].watchedAt - userData[a.id].watchedAt).slice(0, 5);
    el.innerHTML = rec.length
        ? rec.map(i => `<li><span>${titleHTML(i)}</span> <span class="lb-score">${fmtWatchDate(userData[i.id].watchedAt)}</span></li>`).join('')
        : '<li>Tick a title and it shows up here with its date.</li>';
}

function setWatchDate(id, str) {
    const u = userData[id]; if (!u || !u.watched) return;
    if (!str) delete u.watchedAt;
    else { const [y, m, d] = str.split('-').map(Number); u.watchedAt = new Date(y, m - 1, d, 12).getTime(); }
    save();
    renderWatchDateBox(itemById(id));
}

function renderWatchDateBox(item) {
    const box = document.getElementById('watch-date-box'); if (!box || !item) return;
    const u = userData[item.id];
    if (!u || !u.watched) { box.innerHTML = '<p class="wd-hint">Tick this title as watched first, then you can set the date here.</p>'; return; }
    box.innerHTML = `<p class="wd-line"><input type="date" id="wd-input" value="${u.watchedAt ? toDateInputValue(u.watchedAt) : ''}" max="${toDateInputValue(Date.now())}"> <button type="button" id="wd-today">Today</button>${u.watchedAt ? ' <button type="button" id="wd-clear">Clear</button>' : ''}</p>`
        + (u.watchedAt ? '' : '<p class="wd-hint">No date saved for this one yet. Pick the day you watched it, if you remember!</p>');
    const rws = u.rewatches || [];
    box.insertAdjacentHTML('beforeend', `<div class="rw-box"><div class="rw-head"><b>Rewatches</b><span>${rws.length ? `Watched ${rws.length + 1} times` : 'Seen it again? Log it here.'}</span></div>
        ${rws.length ? `<ul class="rw-list">${rws.map((at, i) => `<li><span>${fmtWatchDate(at)}</span><button type="button" class="q-btn" data-rw="${i}" aria-label="Remove this rewatch" title="Remove">${ic('x')}</button></li>`).join('')}</ul>` : ''}
        <p class="wd-line"><button type="button" id="rw-today">${ic('repeat')} Rewatched today</button> <input type="date" id="rw-date" max="${toDateInputValue(Date.now())}" aria-label="Log a rewatch on another day"></p></div>`);
    document.getElementById('rw-today').addEventListener('click', () => addRewatch(item.id));
    document.getElementById('rw-date').addEventListener('change', e => e.target.value && addRewatch(item.id, e.target.value));
    box.querySelectorAll('[data-rw]').forEach(b => b.addEventListener('click', () => removeRewatch(item.id, +b.dataset.rw)));
    document.getElementById('wd-input').addEventListener('change', e => setWatchDate(item.id, e.target.value));
    document.getElementById('wd-today').addEventListener('click', () => setWatchDate(item.id, toDateInputValue(Date.now())));
    const clr = document.getElementById('wd-clear'); if (clr) clr.addEventListener('click', () => setWatchDate(item.id, ''));
}

function openDateModal(item) {
    document.getElementById('date-title').textContent = item.title.replace(/\s\(\d{4}\)/, '');
    renderWatchDateBox(item);
    document.getElementById('date-modal').style.display = 'flex';
}

function save() { syncWatchDates(); persist(); updateDashboards(); }

function updateDashboards() {
    pruneQueue(); updateProgress(); updateLeaderboard(); updateUpNext(); updateNerdStats(); updateRecentlyWatched(); refreshWatchDates(); updateFilterCounts(); renderQueue(); refreshQueueIcons(); checkAchievements();
    if (viewMode === 'mcu' || viewMode === 'release') updateMiniProgressBars();
    applyFilterToDOM();
    refreshOpenViews();
    renderSoon();
    if (curPage === 'plan') renderPlan();
}

function toggleNonCanon() {
    showNonCanon = !showNonCanon;
    const btn = document.getElementById('btn-toggle-noncanon');
    if (btn) {
        btn.setAttribute('aria-checked', showNonCanon ? 'true' : 'false');
        btn.classList.toggle('active', showNonCanon);
    }
    render();
}

// Scroll To Top Logic
window.addEventListener('scroll', () => {
    const btn = document.getElementById('scrollTopBtn');
    if (document.body.scrollTop > 300 || document.documentElement.scrollTop > 300) {
        btn.style.display = "block";
    } else {
        btn.style.display = "none";
    }
});

function togglePhase(headerEl) {
    if (layoutIsGrid() && headerEl.parentElement && headerEl.parentElement.dataset.sec !== undefined) return;   // grid layout: phases don't collapse
    const content = headerEl.nextElementSibling;
    const toggleIcon = headerEl.querySelector('.phase-toggle');
    if (content.style.display === 'none') {
        content.style.display = 'block';
        toggleIcon.innerHTML = ic('chevronDown');
    } else {
        content.style.display = 'none';
        toggleIcon.innerHTML = ic('chevronRight');
    }
}

function exportData() {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(userData));
    const a = document.createElement('a'); a.href = dataStr; a.download = "marvel_watchlist_backup.json";
    document.body.appendChild(a); a.click(); a.remove();
}

function importData(event) {
    const file = event.target.files[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = function(e) {
        let parsed;
        try { parsed = JSON.parse(e.target.result); } catch (err) { toastMsg('Import failed', 'That file is not a Marvel Tracker backup.', 'alert'); return; }
        try { replaceUserData(parsed, 'file'); toastMsg('Backup imported', 'Changed your mind? Settings has Undo last import.', 'upload'); }
        catch (err) { toastMsg('Import failed', 'That file is not a Marvel Tracker backup.', 'alert'); }
    };
    reader.readAsText(file); event.target.value = ''; 
}
