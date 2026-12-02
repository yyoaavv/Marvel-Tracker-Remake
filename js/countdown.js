/* countdown.js: The countdown banner (Doomsday, then Secret Wars). */

/* Countdown banner: counts down to the next big event (Doomsday, then Secret Wars) and moves on by itself */
const COUNTDOWN_IDS = [213, 942];

function nextCountdown() {
    const now = new Date();
    return COUNTDOWN_IDS.map(id => itemById(id)).filter(i => i && relExact(i.rel) && relDate(i.rel) > now)
        .sort((a, b) => relDate(a.rel) - relDate(b.rel))[0] || null;
}

let _doomTimer = 0;

function initDoomsdayClock() {
    clearInterval(_doomTimer);
    const clock = document.getElementById('doom-clock'), label = document.querySelector('#doomsday-timer > span');
    const target = nextCountdown();
    if (typeof refreshPlanNav === 'function') refreshPlanNav();
    if (!target) { label.textContent = 'The Multiverse Saga'; clock.textContent = 'Complete. What a ride.'; return; }
    const name = target.title.replace(/\s\(\d{4}\)/, '').replace(/^Avengers:\s*/, '');
    label.textContent = `${name} approaches`;
    const end = relDate(target.rel).getTime();
    const tick = () => {
        const distance = end - Date.now();
        if (distance <= 0) { clearInterval(_doomTimer); clock.textContent = `${name.toUpperCase()} HAS ARRIVED.`; setTimeout(initDoomsdayClock, 36e5 * 24); return; }
        const days = Math.floor(distance / 864e5), hours = Math.floor(distance % 864e5 / 36e5),
              minutes = Math.floor(distance % 36e5 / 6e4), seconds = Math.floor(distance % 6e4 / 1e3);
        clock.textContent = `${days}d ${hours}h ${minutes}m ${seconds}s`;
    };
    tick(); _doomTimer = setInterval(tick, 1000);
}
