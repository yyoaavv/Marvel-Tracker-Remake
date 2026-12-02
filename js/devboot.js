/* devboot.js: runs before everything else. Developer time travel (a fake clock for this tab) and the error log. */
(function () {
    // Time travel: only with developer mode on, and only for this browser tab (sessionStorage)
    try {
        const off = localStorage.getItem('marvelTrackerDev') === '1' ? +(sessionStorage.getItem('marvelTrackerTimeOffset') || 0) : 0;
        window.__realDate = Date; window.__timeOffset = off || 0;
        if (off) {
            const RealDate = Date;
            class FakeDate extends RealDate {
                constructor(...a) { if (a.length) super(...a); else super(RealDate.now() + off); }
                static now() { return RealDate.now() + off; }
            }
            window.Date = FakeDate;
        }
    } catch (e) {}
    // Error log: the last 50 errors, shown in Developer > Diagnostics
    window.__devErrors = [];
    const push = (msg, src) => {
        window.__devErrors.push({ at: Date.now(), msg: String(msg).slice(0, 500), src: src || '' });
        if (window.__devErrors.length > 50) window.__devErrors.shift();
    };
    window.addEventListener('error', e => push(e.message, e.filename ? `${e.filename.split('/').pop()}:${e.lineno}` : ''));
    window.addEventListener('unhandledrejection', e => push('Unhandled promise: ' + ((e.reason && e.reason.message) || e.reason)));
})();
