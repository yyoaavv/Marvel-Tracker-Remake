/* main.js: Start-up. */

window.onload = function() {
    buildSettingsUI();
    applySettings();
    if (settings.nonCanon) { showNonCanon = true; const b = document.getElementById('btn-toggle-noncanon'); if (b) { b.classList.add('active'); b.setAttribute('aria-checked', 'true'); } }
    setMode(settings.start || 'mcu');
    rebaseWatchSnap();
    initDoomsdayClock();
    checkIncomingSync();
    setupInstallUI();
    renderSoon();
    refreshDevNav();
    refreshPlanNav();
    checkReleaseAlerts();
    if (window.__saveWasBroken) toastMsg('Your save could not be read', 'It was kept aside as a backup. Starting fresh.', 'alert');
};
