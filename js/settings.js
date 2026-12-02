/* settings.js: Settings page: appearance (mode, theme, surfaces, density, motion), behaviour, your data, about. */

const SETTINGS_KEY = 'marvelTrackerSettings';
const THEME_KEY = 'marvelTrackerTheme';          // old light/dark key, only read once to carry over your choice

/* Themes: one accent colour each (a light-mode shade where it needs more contrast). Surfaces stay neutral unless "Tinted" is on.
   s = [accent, second colour] as "r,g,b", used for gradients on the stats card and the theme previews. */
const PALETTES = [
    { id: 'marvel',   name: 'Marvel',   a: '#e5484d', al: '#dc3e42', s: ['229,72,77', '255,130,90'] },
    { id: 'asgard',   name: 'Asgard',   a: '#3e63dd', al: '#3358d4', s: ['62,99,221', '0,162,199'] },
    { id: 'infinity', name: 'Infinity', a: '#8e4ec6', al: '#8347b9', s: ['142,78,198', '214,64,159'] },
    { id: 'stark',    name: 'Stark',    a: '#f76b15', al: '#e05d00', s: ['247,107,21', '255,197,61'] },
    { id: 'quantum',  name: 'Quantum',  a: '#12a594', al: '#0d8f80', s: ['18,165,148', '62,99,221'] },
    { id: 'hulk',     name: 'Hulk',     a: '#30a46c', al: '#2b9a66', s: ['48,164,108', '142,78,198'] },
    { id: 'cosmic',   name: 'Cosmic',   a: '#d6409f', al: '#c2298a', s: ['214,64,159', '110,86,207'] },
    { id: 'gauntlet', name: 'Gauntlet', a: '#ffc53d', al: '#b57d00', s: ['255,197,61', '229,72,77'], dark: true },
    { id: 'symbiote', name: 'Symbiote', a: '#ededed', al: '#18181b', s: ['237,237,237', '120,120,130'], dark: true }
];
const SETTING_CHOICES = {
    mode: ['dark', 'light', 'system'], surface: ['neutral', 'tinted', 'oled'], density: ['comfortable', 'compact'],
    motion: ['full', 'reduce'], start: ['ways', 'movies', 'shows', 'mcu'], banner: ['filter', 'always', 'never']
};
const SETTING_DEFAULTS = { mode: 'dark', palette: 'marvel', surface: 'neutral', density: 'comfortable', motion: 'full', start: 'mcu', banner: 'filter', nonCanon: false, confetti: true };

const sysLight = window.matchMedia ? window.matchMedia('(prefers-color-scheme: light)') : null;

function loadSettings() {
    const d = { ...SETTING_DEFAULTS };
    try {
        const s = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null');
        if (s && typeof s === 'object') Object.assign(d, s);
        else if (localStorage.getItem(THEME_KEY) === 'light') d.mode = 'light';
    } catch (e) {}
    Object.entries(SETTING_CHOICES).forEach(([k, list]) => { if (!list.includes(d[k])) d[k] = SETTING_DEFAULTS[k]; });
    if (!PALETTES.some(p => p.id === d.palette)) d.palette = 'marvel';
    d.nonCanon = !!d.nonCanon; d.confetti = d.confetti !== false;
    delete d.bg; delete d.edge;          // old background options that no longer exist
    return d;
}

let settings = loadSettings();

function resolvedMode() { return settings.mode === 'system' ? (sysLight && sysLight.matches ? 'light' : 'dark') : settings.mode; }
const currentPalette = () => PALETTES.find(x => x.id === settings.palette) || PALETTES[0];

function applySettings() {
    const r = document.documentElement, mode = resolvedMode(), p = currentPalette();
    if (mode === 'light') r.setAttribute('data-theme', 'light'); else r.removeAttribute('data-theme');
    r.setAttribute('data-palette', settings.palette);
    ['surface', 'density', 'motion', 'banner'].forEach(k => r.setAttribute('data-' + k, settings[k]));
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', getComputedStyle(r).getPropertyValue('--bg-page').trim() || (mode === 'light' ? '#f7f7f8' : '#0b0b0d'));
    syncSettingsUI();
}

function setSetting(key, val) {
    if (val === 'true' || val === 'false') val = val === 'true';
    settings[key] = val;
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch (e) {}
    applySettings();
    if (key === 'nonCanon' && showNonCanon !== val) toggleNonCanon();
}

function resetSettings() {
    if (!confirm('Put every setting back to its default? Your progress is not touched.')) return;
    settings = { ...SETTING_DEFAULTS };
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch (e) {}
    applySettings(); toastMsg('Settings reset', 'Everything is back to the defaults.', 'refresh');
}

function syncSettingsUI() {
    document.querySelectorAll('#settings-modal [data-key]').forEach(g => {
        g.querySelectorAll('[data-val]').forEach(b => {
            const on = b.dataset.val === String(settings[g.dataset.key]);
            b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
    });
    document.querySelectorAll('#settings-modal input[data-switch]').forEach(i => { i.checked = !!settings[i.dataset.switch]; });
}

function buildSettingsUI() {
    const sw = document.getElementById('set-palettes');
    if (sw) sw.innerHTML = PALETTES.map(p => `<button type="button" class="theme-card" data-val="${p.id}" style="--ta:${p.a};--tal:${p.al};--ts:rgb(${p.s[1]})" aria-label="${p.name} theme">
        <span class="tc-prev"><i class="tc-side"></i><i class="tc-line"></i><i class="tc-line s"></i><i class="tc-btn"></i><i class="tc-bar"><b></b></i></span>
        <span class="tc-name"><i class="tc-swatch"></i>${p.name}</span></button>`).join('');
    document.querySelector('#settings-modal .settings-sheet').addEventListener('click', e => {
        const b = e.target.closest('[data-val]'); if (!b) return;
        const g = b.closest('[data-key]'); if (g) setSetting(g.dataset.key, b.dataset.val);
    });
    document.querySelectorAll('#settings-modal input[data-switch]').forEach(i => i.addEventListener('change', () => setSetting(i.dataset.switch, i.checked)));
    if (sysLight && sysLight.addEventListener) sysLight.addEventListener('change', () => { if (settings.mode === 'system') applySettings(); });
}

function renderAbout() {
    const box = document.getElementById('set-about'); if (!box) return;
    let bytes = 0; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/^marvelTracker/.test(k)) bytes += (localStorage.getItem(k) || '').length * 2; } } catch (e) {}
    const watched = allDbItems.filter(i => (userData[i.id] || {}).watched).length;
    box.innerHTML = [['Titles in the tracker', allDbItems.length], ['You have watched', watched], ['Saved on this device', bytes > 1e6 ? (bytes / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(bytes / 1e3)) + ' KB'],
        ['Installed as an app', isStandalone() ? 'Yes' : 'No']].map(([k, v]) => `<div class="ab-row"><span>${k}</span><b>${v}</b></div>`).join('');
}

function openSettings() { pageEnter('settings'); refreshUndoRow(); renderAbout(); const m = document.getElementById('settings-modal'); m.style.display = 'flex'; m.scrollTop = 0; }
