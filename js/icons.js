/* icons.js: Icon set (inline SVG) and the confetti helper. */

/* ==============================================================
   ICONS: one line-icon set (24x24 grid, 2px stroke) used everywhere instead of emoji.
   ic('name') returns inline SVG markup. A path starting with "F:" is also filled.
   <svg class="ic" data-ic="name"></svg> in the HTML is filled in by hydrateIcons().
============================================================== */
const _C = (cx, cy, r) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;

const ICONS = {
    database: ['M12 3c4.4 0 8 1.3 8 3s-3.6 3-8 3-8-1.3-8-3 3.6-3 8-3z', 'M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6', 'M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6'],
    bell: ['M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9', 'M13.7 21a2 2 0 0 1-3.4 0'],
    check: ['M5 12.5l4.5 4.5L19 7.5'],
    gear: [_C(12, 12, 3), 'M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z'],
    menu: ['M4 6h16M4 12h16M4 18h16'],
    arrowLeft: ['M19 12H5M11 6l-6 6 6 6'],
    panelLeft: ['M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z', 'M9 4v16'],
    sun: [_C(12, 12, 4), 'M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4'],
    moon: ['M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z'],
    monitor: ['M4 3h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z', 'M8 21h8M12 17v4'],
    download: ['M12 3v12M7 10l5 5 5-5M5 21h14'],
    upload: ['M12 15V3M7 8l5-5 5 5M5 21h14'],
    send: ['M22 2L11 13M22 2l-7 20-4-9-9-4z'],
    share: ['M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7M16 6l-4-4-4 4M12 2v13'],
    phone: ['M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z', 'M12 18h.01'],
    calendar: ['M6 5h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z', 'M4 10h16M9 3v4M15 3v4'],
    wrench: ['M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94z'],
    flask: ['M9 3h6M10 3v6.2L4.6 18.4A2 2 0 0 0 6.3 21.5h11.4a2 2 0 0 0 1.7-3.1L14 9.2V3', 'M7.5 15h9'],
    checkCircle: [_C(12, 12, 9), 'M8 12.5l3 3 5-6'],
    xCircle: [_C(12, 12, 9), 'M15 9l-6 6M9 9l6 6'],
    x: ['M18 6L6 18M6 6l12 12'],
    dice: ['M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4z', 'F:'+_C(8, 8, .5), 'F:'+_C(16, 8, .5), 'F:'+_C(8, 16, .5), 'F:'+_C(16, 16, .5), 'F:'+_C(12, 12, .5)],
    shuffle: ['M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5'],
    contrast: [_C(12, 12, 9), 'F:M12 3a9 9 0 0 1 0 18z'],
    alert: ['M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z', 'M12 9v4M12 17h.01'],
    sparkles: ['M11 3l1.9 5.1L18 10l-5.1 1.9L11 17l-1.9-5.1L4 10l5.1-1.9z', 'M19 14l.8 2.2 2.2.8-2.2.8L19 20l-.8-2.2-2.2-.8 2.2-.8z'],
    wifi: ['M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M2 9a15 15 0 0 1 20 0M12 20h.01'],
    trash: ['M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M6 6l1 14a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-14M10 11v6M14 11v6'],
    layout: ['M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z', 'M3 9h18M9 21V9'],
    grid: ['M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z'],
    list: ['M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01'],
    file: ['M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z', 'M14 3v5h5'],
    note: ['M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z', 'M14 3v5h5M9 13h6M9 17h4'],
    logout: ['M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9'],
    activity: ['M22 12h-4l-3 9L9 3l-3 9H2'],
    flame: ['M12 22a7 7 0 0 0 7-7c0-3-2-5-3.5-7.5C14.5 5.5 13.5 4 12 2c-.5 3-2.5 4.5-4 6.5C6.5 10 5 12 5 15a7 7 0 0 0 7 7z', 'M12 22a3 3 0 0 0 3-3c0-1.5-1-2.5-1.5-3.5-.5-.8-.9-1.5-1.5-2.5-.6 1-1 1.7-1.5 2.5C10 16.5 9 17.5 9 19a3 3 0 0 0 3 3z'],
    save: ['M5 3h11l4 4v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z', 'M7 3v6h8V3M7 21v-7h10v7'],
    refresh: ['M3 12a9 9 0 0 1 9-9 9 9 0 0 1 6.4 2.6L21 8M21 3v5h-5M21 12a9 9 0 0 1-9 9 9 9 0 0 1-6.4-2.6L3 16M3 21v-5h5'],
    repeat: ['M17 2l4 4-4 4M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4M21 13v1a4 4 0 0 1-4 4H3'],
    chevronDown: ['M6 9l6 6 6-6'],
    chevronUp: ['M18 15l-6-6-6 6'],
    chevronRight: ['M9 6l6 6-6 6'],
    arrowRight: ['M5 12h14M13 6l6 6-6 6'],
    bookmark: ['M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z'],
    clock: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', 'M12 7v5l3 2'],
    compass: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', 'M15.5 8.5l-2 5-5 2 2-5z'],
    clapper: ['M4 11h16v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z', 'M4 11l-.9-4.2 15.2-3.2.9 4.2L4 11z', 'M7.4 6.6l2.1 3.3M12.2 5.6l2.1 3.3'],
    pencil: ['M4 20h4L19 9l-4-4L4 16z'],
    globe: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', 'M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18'],
    grip: ['M9 6h.01M9 12h.01M9 18h.01M15 6h.01M15 12h.01M15 18h.01'],
    arrowUp: ['M12 19V5M5 12l7-7 7 7'],
    film: ['M4 3h16a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z', 'M7 3v18M17 3v18M3 8h4M3 12h4M3 16h4M17 8h4M17 12h4M17 16h4'],
    tv: ['M5 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z', 'M8 3l4 4 4-4'],
    star: ['F:M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z'],
    play: ['F:M7 4l13 8-13 8z'],
    trophy: ['M8 21h8M12 17v4M7 4h10v6a5 5 0 0 1-10 0z', 'M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3'],
    layers: ['M12 2l10 5-10 5L2 7z', 'M2 12l10 5 10-5M2 17l10 5 10-5'],
    zap: ['F:M13 2L4 14h7l-1 8 9-12h-7z'],
    home: ['M3 11l9-8 9 8', 'M5 10v10a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V10'],
    search: [_C(11, 11, 7), 'M21 21l-4.3-4.3'],
    heart: ['M20.8 5.6a5.5 5.5 0 0 0-7.8 0L12 6.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 22l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z'],
    rewind: ['F:M11 19L2 12l9-7z', 'F:M22 19l-9-7 9-7z'],
    shield: ['M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z'],
    medal: [_C(12, 9, 6), 'M8.2 14L7 22l5-3 5 3-1.2-8'],
    timer: [_C(12, 13, 8), 'M12 9v4l2 2M9 2h6M12 2v3'],
    hourglass: ['M5 22h14M5 2h14M17 22v-4.2a2 2 0 0 0-.6-1.4L12 12l-4.4 4.4a2 2 0 0 0-.6 1.4V22M7 2v4.2a2 2 0 0 0 .6 1.4L12 12l4.4-4.4a2 2 0 0 0 .6-1.4V2'],
    snowflake: ['M12 2v20M2 12h20M4.9 4.9l14.2 14.2M19.1 4.9L4.9 19.1'],
    target: [_C(12, 12, 9), _C(12, 12, 5), _C(12, 12, 1)]
};

function icPaths(name) {
    const list = ICONS[name];
    if (!list) { console.warn('Missing icon:', name); return ''; }
    return list.map(d => d.startsWith('F:') ? `<path d="${d.slice(2)}" fill="currentColor"/>` : `<path d="${d}"/>`).join('');
}

function ic(name, cls) {
    return `<svg class="ic${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true">${icPaths(name)}</svg>`;
}

function hydrateIcons(root) {
    (root || document).querySelectorAll('svg[data-ic]').forEach(el => {
        el.setAttribute('viewBox', '0 0 24 24'); el.setAttribute('aria-hidden', 'true');
        el.innerHTML = icPaths(el.dataset.ic); el.removeAttribute('data-ic');
    });
}

hydrateIcons();

/* Safe confetti wrapper: never breaks the app if the library failed to load */
function fireConfetti(opts) {
    try {
        if (typeof settings !== 'undefined' && settings.confetti === false) return;
        if (typeof confetti === 'function') confetti(opts);
        else console.warn('canvas-confetti did not load (CDN blocked or offline).');
    } catch (e) { console.warn('Confetti error:', e); }
}
