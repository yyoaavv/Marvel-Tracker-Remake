/* nav.js: Sidebar and full-page navigation (Back button, browser back, Esc). */

/* ==============================================================
   SIDEBAR: mobile drawer, collapse to an icon rail, mirrored progress
============================================================== */
function toggleSidebar() {
    const open = !document.body.classList.contains('sb-open');
    document.body.classList.toggle('sb-open', open);
    document.getElementById('sidebar').classList.toggle('open', open);
}

function closeSidebar() {
    document.body.classList.remove('sb-open');
    const sb = document.getElementById('sidebar'); if (sb) sb.classList.remove('open');
}

function toggleSidebarCollapse() {
    const c = document.documentElement.classList.toggle('sb-collapsed');
    try { localStorage.setItem('marvelTrackerSidebar', c ? '1' : '0'); } catch (e) {}
}

document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSidebar(); });

(function () {
    const pct = document.getElementById('progress-percent'), fill = document.getElementById('main-progress-fill');
    const sbPct = document.getElementById('sb-percent'), sbFill = document.getElementById('sb-fill');
    if (!pct || !fill || !sbPct || !sbFill) return;
    function sync() { sbPct.textContent = pct.textContent; sbFill.style.width = fill.style.width || '0%'; sbFill.style.background = fill.style.background; }
    new MutationObserver(sync).observe(pct, { childList: true, characterData: true, subtree: true });
    new MutationObserver(sync).observe(fill, { attributes: true, attributeFilter: ['style'] });
    sync();
})();

/* ==============================================================
   PAGES: Wheel, Data and Wrapped open as full pages with a Back button.
   The list underneath (Release order or Timeline, plus its scroll position) is never touched,
   so Back (or the browser back button, or Esc) returns exactly where you were.
============================================================== */
let curPage = null;

function pageRawHide(name) {
    if (name === 'wheel') document.getElementById('random-modal').style.display = 'none';
    else if (name === 'data') document.getElementById('data-modal').style.display = 'none';
    else if (name === 'wrapped') hideWrapped();
    else if (name === 'show') { document.getElementById('show-modal').style.display = 'none'; document.getElementById('show-detail').innerHTML = ''; syncRows(); applyFilterToDOM(); }
    else if (name === 'franchise') { document.getElementById('franchise-modal').style.display = 'none'; document.getElementById('fr-detail').innerHTML = ''; syncRows(); applyFilterToDOM(); }
    else if (name === 'phase') { phaseRelease(); document.getElementById('phase-modal').style.display = 'none'; applyFilterToDOM(); }
    else if (name === 'achievements') document.getElementById('ach-modal').style.display = 'none';
    else if (name === 'settings') document.getElementById('settings-modal').style.display = 'none';
    else if (name === 'plan') document.getElementById('plan-modal').style.display = 'none';
    else if (name === 'dev') document.getElementById('dev-page').style.display = 'none';
    else if (name === 'way') { document.getElementById('way-modal').style.display = 'none'; document.getElementById('way-detail').innerHTML = ''; refreshWayCards(); }
}

function updateNavActive() {
    const on = curPage, set = (id, v) => { const el = document.getElementById(id); if (el) el.classList.toggle('active', v); };
    const base = !on || on === 'show' || on === 'phase' || on === 'franchise' || on === 'way';      // show and phase pages belong to the list they were opened from
    set('btn-mcu', base && on !== 'way' && viewMode === 'mcu'); set('btn-ways', on === 'way' || (base && ['ways', 'release', 'chrono'].includes(viewMode))); set('btn-shows', base && viewMode === 'shows'); set('btn-movies', base && viewMode === 'movies');
    set('settings-btn', on === 'settings'); set('nav-wheel', on === 'wheel'); set('nav-data', on === 'data'); set('nav-ach', on === 'achievements'); set('nav-wrapped', on === 'wrapped'); set('nav-plan', on === 'plan'); if (typeof refreshDevNav === 'function') refreshDevNav();
    document.body.classList.toggle('page-open', !!on);
    document.querySelectorAll('.bb-label').forEach(b => { b.textContent = on === 'way' ? WAYS_NAME : viewMode === 'chrono' ? 'Timeline' : (viewMode === 'release' ? 'Release order' : (viewMode === 'ways' ? WAYS_NAME : (viewMode === 'shows' ? 'Shows' : (viewMode === 'movies' ? 'Movies' : 'MCU')))); });
}

function pageEnter(name) {
    if (curPage === name) return;
    if (name !== 'show' && name !== 'franchise') _showReturn = null;
    if (curPage) { pageRawHide(curPage); history.replaceState({ page: name }, '', '#' + name); }
    else history.pushState({ page: name }, '', '#' + name);
    curPage = name; updateNavActive();
}

function leavePage(all) {
    if (!curPage) return;
    if (all) _showReturn = null;
    if ((curPage === 'show' || curPage === 'franchise') && _showReturn !== null) { const i = _showReturn; _showReturn = null; openPhaseView(i); return; }   // Back from a show opened inside a phase: return to that phase
    const n = curPage; pageRawHide(n); curPage = null; updateNavActive();
    if (history.state && history.state.page === n) history.back();
}

window.addEventListener('popstate', () => { _showReturn = null; if (curPage) { pageRawHide(curPage); curPage = null; updateNavActive(); } });

if (/^#(wheel|data|wrapped|phase|show|franchise|achievements|way|settings|plan|dev)$/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);

document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !curPage || curPage === 'wrapped') return;
    const above = [...document.querySelectorAll('.modal')].some(m => !m.classList.contains('page-view') && getComputedStyle(m).display !== 'none');
    if (!above) leavePage();
});

/* Wrapped on a big screen: scale the story column up to fill the screen's height */
function wrFit() {
    const z = innerWidth > 700 ? Math.max(1, Math.min(1.6, innerHeight / 880)) : 1;
    const ov = document.getElementById('wrapped-overlay'); if (ov) ov.style.setProperty('--wz', z.toFixed(3));
}

window.addEventListener('resize', wrFit);

updateNavActive();
