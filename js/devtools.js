/* devtools.js: Developer mode. Click "Marvel Tracker" 5 times to unlock a Developer group in the sidebar.
   Sections: Data, Time travel, Testing, Storage, Diagnostics, Sandbox. */

const DEV_KEY = 'marvelTrackerDev', TIME_KEY = 'marvelTrackerTimeOffset';
const DEV_TABS = [['data', 'Data', 'database'], ['time', 'Time travel', 'clock'], ['testing', 'Testing', 'flask'], ['storage', 'Storage', 'save'], ['diag', 'Diagnostics', 'activity'], ['sandbox', 'Sandbox', 'layers']];
let devTabNow = 'data';
const devOn = () => { try { return localStorage.getItem(DEV_KEY) === '1'; } catch (e) { return false; } };
const realNow = () => (window.__realDate || Date).now();

/* ---------- unlock: 5 quick clicks on the "Marvel Tracker" name ---------- */
let _brandClicks = 0, _brandTimer = 0;
function brandClick() {
    _brandClicks++; clearTimeout(_brandTimer);
    _brandTimer = setTimeout(() => { _brandClicks = 0; }, 900);
    if (_brandClicks < 5) return;
    _brandClicks = 0;
    if (devOn()) { openDev(devTabNow); return; }
    try { localStorage.setItem(DEV_KEY, '1'); } catch (e) {}
    refreshDevNav();
    toastMsg('Developer mode on', 'Find it at the bottom of the sidebar.', 'wrench');
    openDev('data');
}
function devDisable() {
    if (!confirm('Turn developer mode off? The Developer group leaves the sidebar. Click "Marvel Tracker" 5 times to bring it back.')) return;
    if (sandboxBackup !== null) devSandboxExit();
    try { localStorage.removeItem(DEV_KEY); sessionStorage.removeItem(TIME_KEY); } catch (e) {}
    const travelling = !!window.__timeOffset;
    leavePage(true); refreshDevNav();
    if (travelling) location.reload();
    else toastMsg('Developer mode off', 'Click "Marvel Tracker" 5 times to turn it back on.', 'wrench');
}
function refreshDevNav() {
    const box = document.getElementById('sb-dev'); if (!box) return;
    box.hidden = !devOn();
    box.querySelectorAll('[data-devtab]').forEach(b => b.classList.toggle('active', curPage === 'dev' && b.dataset.devtab === devTabNow));
    const tb = document.getElementById('time-banner');
    if (tb) { tb.style.display = window.__timeOffset ? 'flex' : 'none'; const t = document.getElementById('time-banner-t'); if (t) t.textContent = new Date().toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }); }
}

function openDev(tab) {
    if (!devOn()) return;
    devTabNow = tab || devTabNow;
    pageEnter('dev');
    const m = document.getElementById('dev-page'); m.style.display = 'flex'; m.scrollTop = 0;
    devRender();
}
function devGo(tab) { devTabNow = tab; devRender(); refreshDevNav(); document.getElementById('dev-page').scrollTop = 0; }

/* ---------- building blocks ---------- */
const devAct = (icon, title, sub, onclick, cls = '') => `<button type="button" class="dev-act ${cls}" onclick="${onclick}"><span class="dev-ico">${ic(icon)}</span><span class="dev-txt"><b>${title}</b><small>${sub}</small></span></button>`;
const devCard = (title, sub, inner, cls = '') => `<section class="dev-card ${cls}"><header><h3>${title}</h3>${sub ? `<p>${sub}</p>` : ''}</header>${inner}</section>`;
const devGrid = (...acts) => `<div class="dev-grid">${acts.join('')}</div>`;
const devKV = rows => `<div class="dev-kv">${rows.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('')}</div>`;
const devDone = (title, sub) => { toastMsg(title, sub || 'Done.', 'wrench'); if (curPage === 'dev') devRender(); };
const fmtBytes = n => n > 1e6 ? (n / 1e6).toFixed(2) + ' MB' : n > 1e3 ? (n / 1e3).toFixed(1) + ' KB' : n + ' B';

function devRender() {
    document.getElementById('dev-tabs').innerHTML = DEV_TABS.map(([k, l, i]) => `<button type="button" class="${devTabNow === k ? 'on' : ''}" onclick="devGo('${k}')">${ic(i)} ${l}</button>`).join('');
    const sb = sandboxBackup !== null, tt = !!window.__timeOffset;
    document.getElementById('dev-sub').innerHTML = `Tools for testing the tracker. ${sb ? '<b class="dev-pill sand">Sandbox on: nothing is saved</b>' : ''} ${tt ? '<b class="dev-pill time">Time travel on</b>' : ''}`;
    document.getElementById('dev-body').innerHTML = ({ data: devPaneData, time: devPaneTime, testing: devPaneTesting, storage: devPaneStorage, diag: devPaneDiag, sandbox: devPaneSandbox })[devTabNow]();
    if (devTabNow === 'storage') { const ed = document.getElementById('dev-json-editor'); if (ed) ed.value = JSON.stringify(userData, null, 2); }
    if (devTabNow === 'diag') devStorageEstimate();
    refreshDevNav();
}

/* ==============================================================
   DATA: scenarios, phases, dates, notes, queue, ratings, achievements
============================================================== */
function devPaneData() {
    const phaseOpts = db.map((s, i) => `<option value="${i}">${escHtml(shortPhaseName(s.category))}</option>`).join('');
    return devCard('Scenarios', 'Replace your progress with a ready-made state. Try it in the Sandbox if you want to keep your real save.', devGrid(
            devAct('checkCircle', 'Mark everything watched', 'Every title at 100%', "devSetScenario('all')"),
            devAct('dice', 'Random 50% watched', 'Half the titles, picked at random', "devSetScenario('half')"),
            devAct('alert', 'Doomsday ready', 'Only the Doomsday prep titles', "devSetScenario('doomsday')"),
            devAct('shuffle', 'Random progress per phase', 'Each phase gets its own random %', 'devRandomByPhase()'),
            devAct('tv', 'Shows mid-season', '3 shows partly watched, marked Watching', 'devMidSeason()'),
            devAct('xCircle', 'Reset to unwatched', 'Every title back to 0%', "devSetScenario('none')", 'is-danger')))
        + devCard('One phase', 'Mark a single phase or universe in one go.', `<div class="dev-inline"><select id="dev-phase" class="dt-select">${phaseOpts}</select>
            <button type="button" class="ghost-btn" onclick="devPhase(+document.getElementById('dev-phase').value, true)">Mark watched</button>
            <button type="button" class="ghost-btn" onclick="devPhase(+document.getElementById('dev-phase').value, false)">Mark unwatched</button></div>`)
        + devCard('Dates, rewatches and notes', 'Fill the heatmap, history and journal with believable data.', devGrid(
            devAct('calendar', 'Spread watch dates', 'Watched titles get dates over the last year', 'devSpreadDates()'),
            devAct('repeat', 'Add 15 rewatches', 'On random watched titles', 'devAddRewatches()'),
            devAct('note', 'Write sample notes', '10 short reviews on watched titles', 'devSampleNotes()'),
            devAct('trash', 'Clear all watch dates', 'Removes dates, episode dates and rewatches', 'devClearDates()', 'is-danger')))
        + devCard('Ratings', '', devGrid(
            devAct('dice', 'Varied ratings, all titles', 'A realistic spread of scores', 'devGenerateRatings()'),
            devAct('shuffle', 'Random 1 to 10, all titles', 'Pure random scores', 'devRandomRatings()'),
            devAct('contrast', 'Varied ratings, half of titles', 'Rates half, clears the rest', 'devGenerateRatings(true)'),
            devAct('xCircle', 'Clear all ratings', 'Every rating back to 0', 'devClearRatings()', 'is-danger')))
        + devCard('Queue and achievements', '', devGrid(
            devAct('bookmark', 'Fill Watch next', '8 random unwatched titles', 'devFillQueue()'),
            devAct('xCircle', 'Clear Watch next', 'Empties the queue', "userData.__queue = []; queueChanged(); devDone('Queue cleared')"),
            devAct('trophy', 'Reset achievement dates', 'Unlocks are recalculated, no toasts', "delete userData.__ach; persist(); checkAchievements(); devDone('Achievement dates reset')"),
            devAct('activity', 'Reset usage counters', 'Spins, exports, opens and so on', "delete userData.__stats; persist(); devDone('Counters reset')")));
}

function devShuffled(list) { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function devSetWatched(item, on) {
    const u = userData[item.id]; u.watched = on; u.inProgress = false;
    if (item.episodes) u.watchedEps.fill(on);
    if (on) { if (!u.watchedAt) u.watchedAt = Date.now() - Math.floor(Math.random() * 365 * 864e5); }
    else delete u.watchedAt;
}
function devSetScenario(type) {
    if (type === 'half') {
        const counted = allDbItems.filter(i => !i.excludeProgress && !i.upcoming), rest = allDbItems.filter(i => i.excludeProgress || i.upcoming);
        const set = new Set([...devShuffled(counted).slice(0, Math.round(counted.length / 2)), ...devShuffled(rest).slice(0, Math.round(rest.length / 2))].map(i => i.id));
        allDbItems.forEach(item => devSetWatched(item, set.has(item.id)));
    } else allDbItems.forEach(item => devSetWatched(item, type === 'all' || (type === 'doomsday' && !!item.dd)));
    save(); render(); devDone('Scenario applied');
}
function devRandomByPhase() {
    db.forEach(sec => { const share = Math.random(); devShuffled(sec.items).forEach((it, n) => devSetWatched(allDbItems.find(x => x.id === it.id), n < Math.round(sec.items.length * share))); });
    save(); render(); devDone('Random progress per phase');
}
function devMidSeason() {
    devShuffled(allDbItems.filter(i => i.episodes > 2 && !i.upcoming)).slice(0, 3).forEach(it => {
        const u = userData[it.id], k = 1 + Math.floor(Math.random() * (it.episodes - 1));
        u.watchedEps = u.watchedEps.map((_, e) => e < k); u.watched = false; u.inProgress = true; delete u.watchedAt;
    });
    save(); render(); devDone('3 shows are mid-season');
}
function devPhase(i, on) { db[i].items.forEach(it => devSetWatched(itemById(it.id), on)); save(); render(); devDone(`${shortPhaseName(db[i].category)}: ${on ? 'watched' : 'unwatched'}`); }
function devSpreadDates() {
    const now = Date.now();
    allDbItems.forEach(it => {
        const u = userData[it.id]; if (!u || !u.watched) return;
        u.watchedAt = now - Math.floor(Math.random() * 365 * 864e5);
        if (it.episodes) { u.epDates = {}; for (let e = 0; e < it.episodes; e++) u.epDates[e] = u.watchedAt - (it.episodes - 1 - e) * Math.floor(864e5 * (0.5 + Math.random() * 2)); }
    });
    rebaseWatchSnap(); save(); devDone('Watch dates spread over the last year');
}
function devAddRewatches() {
    const pool = allDbItems.filter(i => (userData[i.id] || {}).watched); if (!pool.length) { toastMsg('Nothing watched yet', 'Mark some titles watched first.', 'alert'); return; }
    for (let n = 0; n < 15; n++) { const it = pool[Math.floor(Math.random() * pool.length)], u = userData[it.id]; u.rewatches = (u.rewatches || []).concat(Date.now() - Math.floor(Math.random() * 300 * 864e5)).sort((a, b) => a - b); }
    save(); devDone('15 rewatches added');
}
const DEV_NOTES = ['Better than I remembered. The third act really lands.', 'Fun, but the villain needed more time.', 'That post-credit scene changes everything.', 'Rewatched with friends, still holds up.',
    'Slow start, great ending.', 'The soundtrack carries this one.', 'Not my favourite, but some great moments.', 'Peak Marvel. No notes.', 'The fight choreography is unreal.', 'Way funnier than I expected.'];
function devSampleNotes() {
    const pool = devShuffled(allDbItems.filter(i => (userData[i.id] || {}).watched)).slice(0, 10);
    pool.forEach((it, n) => { userData[it.id].note = DEV_NOTES[n % DEV_NOTES.length]; });
    save(); syncRows(); devDone(`${pool.length} notes written`);
}
function devClearDates() { allDbItems.forEach(it => { const u = userData[it.id]; if (u) { delete u.watchedAt; delete u.epDates; delete u.rewatches; } }); rebaseWatchSnap(); save(); devDone('All dates cleared'); }
function devFillQueue() { userData.__queue = devShuffled(allDbItems.filter(i => !i.upcoming && !(userData[i.id] || {}).watched)).slice(0, 8).map(i => i.id); queueChanged(); devDone('Watch next filled'); }
function devRealisticRating() { const r = Math.random(); return r < .03 ? 10 : r < .16 ? 9 : r < .42 ? 8 : r < .72 ? 7 : r < .89 ? 6 : r < .96 ? 5 : 3 + Math.floor(Math.random() * 2); }
function devGenerateRatings(halfOnly = false) {
    const rated = halfOnly ? new Set(devShuffled(allDbItems).slice(0, Math.round(allDbItems.length / 2)).map(i => i.id)) : null;
    allDbItems.forEach(it => { if (rated && !rated.has(it.id)) { userData[it.id].rating = 0; return; } devSetWatched(it, true); userData[it.id].rating = devRealisticRating(); });
    save(); render(); devDone('Ratings generated');
}
function devRandomRatings() { allDbItems.forEach(it => { devSetWatched(it, true); userData[it.id].rating = 1 + Math.floor(Math.random() * 10); }); save(); render(); devDone('Random ratings'); }
function devClearRatings() { allDbItems.forEach(it => { userData[it.id].rating = 0; }); save(); render(); devDone('Ratings cleared'); }

/* ==============================================================
   TIME TRAVEL: pretend it's another day (this tab only, the page reloads)
============================================================== */
function devPaneTime() {
    const tt = !!window.__timeOffset, d = new Date(), real = new (window.__realDate || Date)(realNow());
    const local = x => { const p = n => String(n).padStart(2, '0'); return `${x.getFullYear()}-${p(x.getMonth() + 1)}-${p(x.getDate())}T${p(x.getHours())}:${p(x.getMinutes())}`; };
    const at = (id, h) => { const it = itemById(id); if (!it || !relExact(it.rel)) return null; const x = relDate(it.rel); x.setHours(h, 0, 0, 0); return x.getTime(); };
    const ddEve = at(213, 20) && at(213, 20) - 864e5, ddDay = at(213, 10), swEve = at(942, 20) && at(942, 20) - 864e5;
    const preset = (label, sub, ms) => ms ? devAct('clock', label, sub, `devTimeTravel(${ms})`) : '';
    return devCard('The clock', 'Time travel changes the date the whole app sees: countdowns, upcoming titles, reminders, the plan, new watch dates. Only in this tab, until you go back.',
            devKV([['App time', d.toLocaleString(undefined, { dateStyle: 'full', timeStyle: 'short' })], ['Real time', real.toLocaleString(undefined, { dateStyle: 'full', timeStyle: 'short' })], ['Offset', tt ? `${(window.__timeOffset / 864e5).toFixed(1)} days` : 'None']])
            + `<div class="dev-inline"><input type="datetime-local" id="dev-time" class="dt-select" value="${local(d)}"><button type="button" class="ghost-btn" onclick="const v = document.getElementById('dev-time').value; if (v) devTimeTravel(new Date(v).getTime())">Go to this time</button>
               ${tt ? `<button type="button" class="ghost-btn" onclick="devTimeReset()">Back to real time</button>` : ''}</div>`)
        + devCard('Jump to', '', devGrid(
            preset('Doomsday eve', 'The night before Avengers: Doomsday', ddEve), preset('Doomsday release day', 'Countdown ends, title unlocks', ddDay),
            preset('Secret Wars eve', 'The night before Avengers: Secret Wars', swEve),
            devAct('arrowRight', 'Tomorrow', 'One day ahead', `devTimeTravel(${Date.now() + 864e5})`), devAct('arrowRight', 'Next week', 'Seven days ahead', `devTimeTravel(${Date.now() + 7 * 864e5})`),
            devAct('arrowRight', 'In 30 days', 'A month ahead', `devTimeTravel(${Date.now() + 30 * 864e5})`), devAct('arrowLeft', '30 days ago', 'A month back', `devTimeTravel(${Date.now() - 30 * 864e5})`)));
}
function devTimeTravel(ms) {
    if (!isFinite(ms)) return;
    try { sessionStorage.setItem(TIME_KEY, String(Math.round(ms - realNow()))); } catch (e) {}
    location.reload();
}
function devTimeReset() { try { sessionStorage.removeItem(TIME_KEY); } catch (e) {} location.reload(); }

/* ==============================================================
   TESTING: effects, network, notifications, performance, TMDB matching
============================================================== */
function devPaneTesting() {
    return devCard('Effects', '', devGrid(
            devAct('sparkles', 'Fire confetti', 'Ignores the Confetti setting', "typeof confetti === 'function' ? confetti({ particleCount: 200, spread: 90, origin: { y: .5 } }) : toastMsg('Confetti not loaded', 'The confetti library is blocked or offline.', 'alert')"),
            devAct('bell', 'Test toast', 'Shows a sample message', "toastMsg('Test toast', 'This is what messages look like.', 'bell')"),
            devAct('trophy', 'Test achievement toast', 'A fake unlock', "toastAch([ACH[Math.floor(Math.random() * ACH.length)]])"),
            devAct('layout', 'Toggle CSS wireframe', 'Outlines every element', "document.body.classList.toggle('dev-wireframe')")))
        + devCard('Network and posters', '', devGrid(
            devAct('wifi', `Simulate TMDB offline: ${isDevOffline ? 'ON' : 'OFF'}`, 'Makes poster and info requests fail', 'isDevOffline = !isDevOffline; devRender()', isDevOffline ? 'is-danger' : ''),
            devAct('trash', 'Flush TMDB cache', 'Posters and info load fresh', 'devClearCache()'))
            + `<div class="dev-inline"><input type="search" id="dev-tmdb-q" class="dt-select" placeholder="A title from the tracker, e.g. Daredevil - Season 1" list="dev-titles" style="flex:1;min-width:220px">
               <datalist id="dev-titles">${allDbItems.map(i => `<option value="${escHtml(i.title)}">`).join('')}</datalist>
               <button type="button" class="ghost-btn" onclick="devTmdbTest(document.getElementById('dev-tmdb-q').value)">Test TMDB match</button></div><div id="dev-tmdb-out"></div>`)
        + devCard('Notifications', `Permission: <b>${'Notification' in window ? Notification.permission : 'not supported'}</b>`, devGrid(
            devAct('bell', 'Send a test notification', 'Asks for permission if needed', 'devTestNotification()'),
            devAct('refresh', 'Re-run release reminders', 'Forgets which ones already fired', "userData.__notified = []; persist(); checkReleaseAlerts(); devDone('Reminders re-checked')")))
        + devCard('Performance', 'How long the heavy parts take on this device.', devGrid(devAct('zap', 'Measure', 'Runs each part 5 times', 'devMeasure()')) + '<div id="dev-perf"></div>');
}
async function devTmdbTest(title) {
    const out = document.getElementById('dev-tmdb-out'), it = itemByTitle((title || '').trim());
    if (!it) { out.innerHTML = '<p class="dev-note">Pick a title exactly as it appears in the tracker (the list suggests them).</p>'; return; }
    const yr = (it.title.match(/\((\d{4})\)/) || [])[1] || '';
    let q = it.title.replace(/\s\(\d{4}\)/, '').replace(/ - Season \d+/, '').replace(/\*+$/, ''); if (q === 'Avengers: Endgame Encore') q = 'Avengers: Endgame';
    out.innerHTML = '<p class="dev-note">Searching TMDB...</p>';
    try {
        const r = await fetch(`https://api.themoviedb.org/3/search/multi?api_key=${TMDB_API_KEY}&query=${encodeURIComponent(q)}`), data = await r.json();
        const res = (data.results || []).filter(x => x.media_type !== 'person'), pick = res.length ? pickTmdbMatch(res, it.title, yr, q) : null;
        out.innerHTML = `<p class="dev-note">Search "${escHtml(q)}" · ${res.length} results · cached: ${tmdbCache[it.title] ? escHtml((tmdbCache[it.title].name || tmdbCache[it.title].title || '') + ' #' + tmdbCache[it.title].id) : 'no'}</p>
            <table class="dt-table"><thead><tr><th></th><th>Name</th><th>Type</th><th>Year</th><th>TMDB id</th></tr></thead><tbody>${res.slice(0, 8).map(x => `<tr><td>${x === pick ? '<b class="dev-pill">picked</b>' : ''}</td><td>${escHtml(x.name || x.title || '')}</td><td>${x.media_type}</td><td>${(x.first_air_date || x.release_date || '').slice(0, 4)}</td><td>${x.id}</td></tr>`).join('')}</tbody></table>
            ${pick && tmdbCache[it.title] && tmdbCache[it.title].id !== pick.id ? `<button type="button" class="ghost-btn" onclick="tmdbRemember(${JSON.stringify(it.title).replace(/"/g, '&quot;')}, ${JSON.stringify(pick).replace(/"/g, '&quot;')}); devDone('Cache updated')">Use the picked one</button>` : ''}`;
    } catch (e) { out.innerHTML = `<p class="dev-note">Could not reach TMDB (${escHtml(e.message || 'offline')}).</p>`; }
}
async function devTestNotification() {
    if (!('Notification' in window)) { toastMsg('Not supported', 'This browser has no notifications.', 'alert'); return; }
    if (Notification.permission === 'default') { try { await Notification.requestPermission(); } catch (e) {} }
    if (Notification.permission !== 'granted') { toastMsg('Notifications blocked', 'Allow them in the browser settings for this site.', 'alert'); devRender(); return; }
    notify('Test notification', 'Release reminders will look like this.'); devRender();
}
function devMeasure() {
    const t = (fn) => { const s = performance.now(); for (let i = 0; i < 5; i++) fn(); return (performance.now() - s) / 5; };
    const rows = [['render()', t(render)], ['updateDashboards()', t(updateDashboards)], ['dataRows()', t(dataRows)], ['buildPlan()', t(buildPlan)], ['achStats()', t(achStats)], ['computeWrapped()', t(computeWrapped)]];
    document.getElementById('dev-perf').innerHTML = devKV(rows.map(([k, v]) => [k, `${v.toFixed(1)} ms`]));
}
function devClearCache() { tmdbCache = {}; try { localStorage.removeItem(TMDB_CACHE_KEY); } catch (e) {} render(); devDone('TMDB cache cleared', 'Posters will reload as you scroll.'); }

/* ==============================================================
   STORAGE: every saved key, the live save editor, audit, clean-up
============================================================== */
function devKeys() { const out = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/^marvelTracker/.test(k)) out.push([k, (localStorage.getItem(k) || '').length * 2]); } } catch (e) {} return out.sort((a, b) => b[1] - a[1]); }
const DEV_KEY_INFO = { marvelTrackerV6: 'Your progress (the save)', marvelTrackerV6_prev: 'Backup kept for Undo last import', marvelTrackerV6_broken: 'A damaged save that was set aside', marvelTrackerTmdb2: 'Poster and info cache (30 days)',
    marvelTrackerSettings: 'Settings', marvelTrackerSidebar: 'Sidebar collapsed or not', marvelTrackerRegion: 'Where-to-watch country', marvelTrackerDev: 'Developer mode on', marvelTrackerTheme: 'Old theme setting' };
function devPaneStorage() {
    const keys = devKeys(), total = keys.reduce((t, k) => t + k[1], 0);
    return devCard('Saved on this device', `${keys.length} keys, ${fmtBytes(total)} in total.`, `<div class="dt-scroll"><table class="dt-table"><thead><tr><th>Key</th><th>What it is</th><th>Size</th><th></th></tr></thead><tbody>
            ${keys.map(([k, n]) => `<tr><td><code>${k}</code></td><td class="dt-dim">${DEV_KEY_INFO[k] || ''}</td><td>${fmtBytes(n)}</td><td>${k === SAVE_KEY ? '' : `<button type="button" class="q-btn" title="Delete" aria-label="Delete ${k}" onclick="devDeleteKey('${k}')">${ic('trash')}</button>`}</td></tr>`).join('')}</tbody></table></div>`)
        + devCard('Live save', 'Edit your save as JSON. It is checked before anything is written, and Undo last import can bring the old one back.', `<textarea id="dev-json-editor" spellcheck="false"></textarea>
            <div class="dev-inline"><button type="button" class="ghost-btn" onclick="devSaveJSON()">Save JSON</button><button type="button" class="ghost-btn" onclick="document.getElementById('dev-json-editor').value = JSON.stringify(userData, null, 2)">Reload from save</button>
            <button type="button" class="ghost-btn" onclick="devDownloadDump()">Download everything (all keys)</button></div>`)
        + devCard('Database audit', 'Checks the title list for duplicate ids, clashing timeline positions, missing runtimes and dates.', devGrid(devAct('activity', 'Run integrity audit', 'Results show below', 'devRunAudit()')) + '<div id="dev-audit"></div>')
        + devCard('Danger zone', '', devGrid(
            devAct('xCircle', 'Erase progress only', 'Settings and cache stay', 'devHardReset(false)', 'is-danger'),
            devAct('flame', 'Factory reset', 'Erases every Marvel Tracker key on this device', 'devHardReset(true)', 'is-danger')), 'danger');
}
function devDeleteKey(k) {
    if (!confirm(`Delete ${k}? ${DEV_KEY_INFO[k] || ''}`)) return;
    try { localStorage.removeItem(k); } catch (e) {}
    if (k === TMDB_CACHE_KEY) tmdbCache = {};
    if (k === DEV_KEY) { refreshDevNav(); leavePage(true); return; }
    devDone('Deleted ' + k);
}
function devDownloadDump() {
    const dump = {}; devKeys().forEach(([k]) => { const v = localStorage.getItem(k); try { dump[k] = JSON.parse(v); } catch (e) { dump[k] = v; } });
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(dump, null, 2)], { type: 'application/json' })); a.download = 'marvel-tracker-storage.json';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function devRunAudit() {
    const out = [], ids = {}, chrono = {};
    allDbItems.forEach(i => {
        if (!i.id) out.push(['bad', `Missing id: ${i.title}`]); else if (ids[i.id]) out.push(['bad', `Duplicate id ${i.id}: ${i.title} & ${ids[i.id]}`]); else ids[i.id] = i.title;
        if (i.c !== undefined) { if (chrono[i.c]) out.push(['warn', `Same timeline position ${i.c}: ${i.title} & ${chrono[i.c]}`]); else chrono[i.c] = i.title; }
        if (!i.r) out.push(['warn', `No runtime: ${i.title}`]);
        if (!i.rel) out.push(['warn', `No release date: ${i.title}`]);
        if (i.episodes && !Number.isInteger(i.episodes)) out.push(['bad', `Episode count is not a whole number: ${i.title}`]);
    });
    const bad = out.filter(x => x[0] === 'bad').length;
    const box = document.getElementById('dev-audit');
    if (!box) { toastMsg('Audit complete', `${allDbItems.length} titles: ${bad} problems, ${out.length - bad} warnings.`, 'activity'); return; }
    box.innerHTML = `<p class="dev-note">${allDbItems.length} titles checked: ${bad} problems, ${out.length - bad} warnings.</p>`
        + (out.length ? `<ul class="dev-list">${out.map(([k, m]) => `<li class="${k}">${escHtml(m)}</li>`).join('')}</ul>` : '<p class="dev-note ok">Everything is clean.</p>');
}
function devSaveJSON() {
    try { replaceUserData(JSON.parse(document.getElementById('dev-json-editor').value), 'dev'); devDone('JSON applied', 'Your save was replaced.'); }
    catch (e) { toastMsg('Invalid JSON', 'Check for missing commas or brackets.', 'alert'); }
}
function devHardReset(everything) {
    const msg = sandboxBackup !== null ? 'Reset the sandbox data? Your real save is safe.'
        : everything ? 'FACTORY RESET: erase every Marvel Tracker key on this device (progress, settings, cache, developer mode)?' : 'Erase all your progress? Settings and cache stay.';
    if (!confirm(msg)) return;
    if (sandboxBackup === null) {
        if (everything) { devKeys().forEach(([k]) => { try { localStorage.removeItem(k); } catch (e) {} }); try { sessionStorage.removeItem(TIME_KEY); } catch (e) {} location.reload(); return; }
        try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
    }
    userData = {}; initializeData(); rebaseWatchSnap(); save(); render(); devDone('Progress erased');
}

/* ==============================================================
   DIAGNOSTICS: app state, environment, database, upcoming, error log
============================================================== */
function devPaneDiag() {
    const t = nextCountdown(), up = allDbItems.filter(i => i.upcoming), errs = window.__devErrors || [];
    return devCard('App', '', devKV([['App time', new Date().toLocaleString()], ['Time travel', window.__timeOffset ? 'On' : 'Off'], ['Sandbox', sandboxBackup !== null ? 'On' : 'Off'],
            ['List showing', viewMode], ['Page open', curPage || 'none'], ['Countdown to', t ? `${cleanName(t)} (${t.rel})` : 'nothing'], ['Titles', `${allDbItems.length} in ${db.length} groups`],
            ['Upcoming', up.length], ['Journey followed', (currentWay() || {}).name || 'none'], ['Theme', `${settings.palette}, ${resolvedMode()}, ${settings.surface}`]]))
        + devCard('Device', '', devKV([['Online', navigator.onLine ? 'Yes' : 'No'], ['Installed as app', isStandalone() ? 'Yes' : 'No'], ['Service worker', 'serviceWorker' in navigator ? (navigator.serviceWorker.controller ? 'Active' : 'Not controlling this page') : 'Not supported'],
            ['Notifications', 'Notification' in window ? Notification.permission : 'Not supported'], ['Screen', `${innerWidth} × ${innerHeight} @${devicePixelRatio}x`], ['Storage used', '<span id="dev-est">checking...</span>'],
            ['Browser', escHtml(navigator.userAgent.replace(/^Mozilla\/5\.0 /, ''))]]))
        + devCard('Database by group', '', `<div class="dt-scroll"><table class="dt-table"><thead><tr><th>Group</th><th>Titles</th><th>Shows</th><th>Upcoming</th><th>Runtime</th><th>Watched</th></tr></thead><tbody>
            ${db.map(s => { const its = s.items.map(i => itemById(i.id)); return `<tr><td><i class="dt-dot" style="--pc:${s.color}"></i>${escHtml(shortPhaseName(s.category))}</td><td>${its.length}</td><td>${its.filter(i => i.episodes).length}</td><td>${its.filter(i => i.upcoming).length}</td><td>${fmtDur(its.reduce((a, i) => a + (i.r || 0), 0))}</td><td>${its.filter(i => (userData[i.id] || {}).watched).length}</td></tr>`; }).join('')}</tbody></table></div>`)
        + devCard('Upcoming titles', 'Upcoming is worked out from each title\'s release date.', `<div class="dt-scroll"><table class="dt-table"><thead><tr><th>Title</th><th>Release</th><th>Days</th><th>Reminder</th></tr></thead><tbody>
            ${up.map(i => `<tr><td>${escHtml(i.title)}</td><td>${i.rel || 'TBA'}${relExact(i.rel) ? '' : ' <span class="dt-dim">(month)</span>'}</td><td>${i.rel ? daysUntil(relDate(i.rel)) : ''}</td><td>${reminded(i.id) ? 'On' : ''}</td></tr>`).join('') || '<tr><td colspan="4" class="dt-dim">Nothing upcoming.</td></tr>'}</tbody></table></div>`)
        + devCard('Error log', `${errs.length} error${errs.length === 1 ? '' : 's'} since this page loaded.`, (errs.length ? `<ul class="dev-list">${errs.slice().reverse().map(e => `<li class="bad"><b>${new Date(e.at).toLocaleTimeString()}</b> ${escHtml(e.msg)} <span class="dt-dim">${escHtml(e.src)}</span></li>`).join('')}</ul>` : '<p class="dev-note ok">No errors.</p>')
            + `<div class="dev-inline"><button type="button" class="ghost-btn" onclick="window.__devErrors.length = 0; devRender()">Clear log</button><button type="button" class="ghost-btn" onclick="setTimeout(() => { throw new Error('Test error from developer tools'); }); setTimeout(devRender, 50)">Throw a test error</button></div>`);
}
async function devStorageEstimate() {
    const el = () => document.getElementById('dev-est');
    try { const e = await navigator.storage.estimate(); if (el()) el().textContent = `${fmtBytes(e.usage || 0)} of ${fmtBytes(e.quota || 0)}`; } catch (x) { if (el()) el().textContent = 'Unknown'; }
}

/* ==============================================================
   SANDBOX: work on a copy, nothing is written
============================================================== */
function devPaneSandbox() {
    const on = sandboxBackup !== null;
    return devCard('Sandbox', on ? 'Sandbox is ON. Nothing is saved. Test anything, then exit to get your real save back (refreshing the page also exits).' : 'Sandbox is OFF. Everything you do is saved to your real data.',
        devGrid(devAct('flask', on ? 'Reset sandbox' : 'Start sandbox', 'Work on a copy of your save', 'devSandboxStart(false)', 'is-sandbox'),
            devAct('file', 'Start empty sandbox', 'Begin from a blank save', 'devSandboxStart(true)', 'is-sandbox'),
            on ? devAct('logout', 'Exit sandbox and restore', 'Puts your real save back', 'devSandboxExit()', 'is-sandbox') : ''), on ? 'sand-on' : '');
}
function devSandboxUI() { document.body.classList.toggle('sandbox-on', sandboxBackup !== null); if (curPage === 'dev') devRender(); }
function devSandboxStart(empty) {
    if (sandboxBackup === null) sandboxBackup = JSON.stringify(userData);   // turns saving off
    userData = empty ? {} : JSON.parse(sandboxBackup);
    initializeData(); rebaseWatchSnap(); save(); render(); devSandboxUI();
}
function devSandboxExit() {
    if (sandboxBackup === null) return;
    userData = JSON.parse(sandboxBackup);
    sandboxBackup = null;                                                     // turns saving back on
    initializeData(); rebaseWatchSnap(); save(); render(); devSandboxUI();
}
