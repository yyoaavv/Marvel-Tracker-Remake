/* features.js: Coming soon + release reminders + calendar files, the countdown watch plan, the stats card, and Undo last import. */

const dayStart = (d = new Date()) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const daysUntil = d => Math.round((dayStart(d) - dayStart()) / 864e5);
const cleanName = it => it.title.replace(/\s\(\d{4}\)/, '');
const fmtDay = d => d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
const fmtRel = it => relExact(it.rel) ? relDate(it.rel).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
    : it.rel ? relDate(it.rel).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) : 'Date TBA';

/* ==============================================================
   CALENDAR FILES (.ics): work in Google Calendar, Apple Calendar and Outlook, no account or server needed
============================================================== */
const icsDate = d => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
const icsText = s => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
function icsEvent({ uid, date, title, desc, alarm }) {
    const end = new Date(date); end.setDate(end.getDate() + 1);
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    return ['BEGIN:VEVENT', `UID:${uid}@marvel-tracker`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${icsDate(date)}`, `DTEND;VALUE=DATE:${icsDate(end)}`,
        `SUMMARY:${icsText(title)}`, desc ? `DESCRIPTION:${icsText(desc)}` : '', ...(alarm ? ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsText(title)}`, `TRIGGER:${alarm}`, 'END:VALARM'] : []),
        'END:VEVENT'].filter(Boolean).join('\r\n');
}
function downloadICS(filename, events) {
    const body = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Marvel Tracker//EN', 'CALSCALE:GREGORIAN', ...events, 'END:VCALENDAR'].join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([body], { type: 'text/calendar;charset=utf-8' })); a.download = filename;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const releaseEvent = it => icsEvent({ uid: 'release-' + it.id, date: relDate(it.rel), title: `${cleanName(it)} ${it.episodes ? 'premieres' : 'releases'}`,
    desc: `From your Marvel Tracker. ${LIVE_URL}`, alarm: '-PT15H' });      // reminder at 9:00 the day before
function downloadReleaseICS(id) { const it = itemById(id); if (it && relExact(it.rel)) downloadICS(cleanName(it).replace(/[^\w]+/g, '-') + '.ics', [releaseEvent(it)]); }
function downloadReleasesICS() {
    const list = upcomingList().filter(i => relExact(i.rel));
    if (!list.length) { toastMsg('Nothing to add', 'No upcoming title has an exact date yet.', 'calendar'); return; }
    downloadICS('marvel-releases.ics', list.map(releaseEvent));
    toastMsg('Calendar file ready', `${list.length} release${list.length === 1 ? '' : 's'}: open the file to add them.`, 'calendar');
}

/* ==============================================================
   COMING SOON + RELEASE REMINDERS
   Reminders fire when the tracker is opened on or after release day (there is no server to push them),
   so the calendar file is the way to get a reminder even with the tracker closed.
============================================================== */
function upcomingList() {
    return allDbItems.filter(i => i.upcoming && (showNonCanon || isCanonItem(i)))
        .sort((a, b) => (relDate(a.rel) || 9e15) - (relDate(b.rel) || 9e15));
}
const reminded = id => (userData.__remind || []).map(String).includes(String(id));

function soonItemsHTML(list) {
    return list.map(it => {
        const exact = relExact(it.rel), n = exact ? daysUntil(relDate(it.rel)) : null, on = reminded(it.id);
        const when = exact ? `${fmtRel(it)} · ${n === 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`}` : fmtRel(it);
        return `<li class="soon-item"><i class="dt-dot" style="--pc:${it.sectionColor}"></i>
            <button type="button" class="q-title" onclick="openInfo(${JSON.stringify(it.title).replace(/"/g, '&quot;')})"><span class="q-name">${escHtml(cleanName(it))}</span><small>${when}</small></button>
            <button type="button" class="q-btn soon-bell${on ? ' on' : ''}" aria-pressed="${on}" aria-label="${on ? 'Turn off reminder' : 'Remind me'} for ${escHtml(cleanName(it))}" title="${on ? 'Reminder on' : 'Remind me when it is out'}" onclick="toggleRemind(${it.id})">${ic('bell')}</button>
            ${exact ? `<button type="button" class="q-btn" aria-label="Add ${escHtml(cleanName(it))} to your calendar" title="Add to calendar" onclick="downloadReleaseICS(${it.id})">${ic('calendar')}</button>` : ''}
        </li>`;
    }).join('');
}
function renderSoon() { const ul = document.getElementById('soon-list'); if (ul) ul.innerHTML = soonItemsHTML(upcomingList()); }

async function toggleRemind(id) {
    const list = (userData.__remind || []).map(String), on = list.includes(String(id));
    userData.__remind = on ? list.filter(x => x !== String(id)) : list.concat(String(id));
    persist(); renderSoon();
    if (on) return;
    bumpStat('reminders');
    const it = itemById(id);
    if ('Notification' in window && Notification.permission === 'default') { try { await Notification.requestPermission(); } catch (e) {} }
    const can = 'Notification' in window && Notification.permission === 'granted';
    toastMsg(`Reminder set: ${cleanName(it)}`, can ? 'You get a notification when you open the tracker on release day.' : 'You will see it here on release day. Add it to your calendar too.', 'bell');
}

async function notify(title, body) {
    try {
        if (!('Notification' in window) || Notification.permission !== 'granted') return;
        const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration();
        if (reg && reg.showNotification) await reg.showNotification(title, { body, icon: 'apple-touch-icon.png', tag: title });
        else new Notification(title, { body, icon: 'apple-touch-icon.png' });
    } catch (e) {}
}

function checkReleaseAlerts() {
    const done = new Set((userData.__notified || []).map(String)); let changed = false;
    (userData.__remind || []).forEach(id => {
        const it = itemById(id); if (!it || done.has(String(id))) return;
        const d = relDate(it.rel); if (!d || d > new Date()) return;
        toastMsg(`${cleanName(it)} is out now`, 'Release reminder', 'zap');
        notify(`${cleanName(it)} is out now`, it.episodes ? 'New Marvel series, ready to watch.' : 'Time to watch it. Then rate it in your tracker!');
        done.add(String(id)); changed = true;
    });
    if (changed) { userData.__notified = [...done]; persist(); }
}
setInterval(checkReleaseAlerts, 36e5);

/* ==============================================================
   COUNTDOWN WATCH PLAN: fit the prep titles you haven't seen into the days before the next big release
============================================================== */
const PLAN_DEFAULT = { min: 120, order: 'release', days: [0, 1, 2, 3, 4, 5, 6] };
const planPrefs = () => Object.assign({}, PLAN_DEFAULT, userData.__plan || {});
function planSet(k, v) { userData.__plan = Object.assign(planPrefs(), { [k]: v }); persist(); renderPlan(); }
function planToggleDay(d) { const days = planPrefs().days; planSet('days', days.includes(d) ? days.filter(x => x !== d) : days.concat(d)); }

function planPool(order) {
    const items = allDbItems.filter(i => i.dd && !i.upcoming);
    return order === 'chrono' ? items.filter(i => i.c !== undefined).sort((a, b) => a.c - b.c) : releaseSorted(items);
}

function buildPlan() {
    const p = planPrefs(), target = nextCountdown();
    const chunks = [];
    planPool(p.order).forEach(item => {
        const u = userData[item.id] || {}; if (u.watched) return;
        const total = u.exactRuntime || item.r || 0;
        if (item.episodes) { const per = total / item.episodes; for (let e = 0; e < item.episodes; e++) if (!(u.watchedEps || [])[e]) chunks.push({ item, ep: e, min: per }); }
        else chunks.push({ item, min: total });
    });
    const watchDays = p.days.length ? p.days : PLAN_DEFAULT.days;
    const days = [], d = dayStart(); let i = 0, guard = 0;
    while (i < chunks.length && guard++ < 1000) {
        if (watchDays.includes(d.getDay())) {
            let left = p.min; const day = { date: new Date(d), parts: [], min: 0 };
            while (i < chunks.length && (chunks[i].min <= left || !day.parts.length)) { day.parts.push(chunks[i]); left -= chunks[i].min; day.min += chunks[i].min; i++; }
            // group back-to-back episodes of one show: "Loki S1 · Ep 2-4"
            day.entries = [];
            day.parts.forEach(c => { const last = day.entries[day.entries.length - 1];
                if (last && c.ep !== undefined && last.item === c.item) { last.eps.push(c.ep); last.min += c.min; }
                else day.entries.push({ item: c.item, eps: c.ep !== undefined ? [c.ep] : null, min: c.min }); });
            days.push(day);
        }
        d.setDate(d.getDate() + 1);
    }
    const total = chunks.reduce((t, c) => t + c.min, 0);
    const deadline = target ? dayStart(relDate(target.rel)) : null;             // watch up to the day before release
    let slots = 0;
    if (deadline) for (const x = dayStart(); x < deadline; x.setDate(x.getDate() + 1)) if (watchDays.includes(x.getDay())) slots++;
    const finish = days.length ? days[days.length - 1].date : null;
    return { p, target, days, total, count: new Set(chunks.map(c => c.item.id)).size, deadline, slots, finish, need: slots ? total / slots : Infinity };
}

function openPlan() {
    pageEnter('plan'); bumpStat('planOpen');
    const m = document.getElementById('plan-modal'); m.style.display = 'flex'; m.scrollTop = 0;
    renderPlan();
}

function renderPlan() {
    const body = document.getElementById('plan-body'); if (!body) return;
    const P = buildPlan(), { p, target } = P;
    const name = target ? cleanName(target).replace(/^Avengers:\s*/, '') : 'Countdown';
    document.getElementById('plan-title').textContent = `${name} plan`;
    const left = target ? daysUntil(relDate(target.rel)) : 0;
    document.getElementById('plan-sub').textContent = target
        ? `${left} day${left === 1 ? '' : 's'} until ${cleanName(target)}. Your prep titles, laid out day by day.`
        : 'No big release is counting down right now.';

    const dayNames = [1, 2, 3, 4, 5, 6, 0].map(d => [d, new Date(2026, 10, 1 + d).toLocaleDateString(undefined, { weekday: 'short' })]);   // Nov 1 2026 is a Sunday
    let verdict;
    if (!P.total) verdict = `<div class="plan-verdict ok">${ic('checkCircle')}<div><b>You're ready.</b><span>Every prep title is watched. Let ${escHtml(name)} come.</span></div></div>`;
    else if (!target) verdict = `<div class="plan-verdict">${ic('calendar')}<div><b>Done ${P.finish ? fmtDay(P.finish) : ''}</b><span>${P.count} titles, ${fmtDur(P.total)} at this pace.</span></div></div>`;
    else {
        const spare = Math.round((P.deadline - dayStart(P.finish)) / 864e5) - 1;
        verdict = spare === -1
            ? `<div class="plan-verdict late">${ic('alert')}<div><b>You finish on release day itself (${fmtDay(P.finish)}).</b><span>A little more each day gets you ready the day before: about ${fmtDur(Math.ceil(P.need / 15) * 15)}. <button type="button" class="ro-link" onclick="planSet('min', ${Math.min(960, Math.ceil(P.need / 15) * 15)})">Use that</button></span></div></div>`
            : spare >= 0
            ? `<div class="plan-verdict ok">${ic('checkCircle')}<div><b>Ready on ${fmtDay(P.finish)}${spare ? `, ${spare} day${spare === 1 ? '' : 's'} to spare` : ', just in time'}.</b><span>${P.count} titles, ${fmtDur(P.total)} to watch.</span></div></div>`
            : `<div class="plan-verdict late">${ic('alert')}<div><b>At this pace you finish ${fmtDay(P.finish)}, ${-spare} day${spare === -1 ? '' : 's'} late.</b><span>${P.slots ? `You'd need about ${fmtDur(Math.ceil(P.need / 15) * 15)} a day.` : 'There are no watch days left before release.'} <button type="button" class="ro-link" onclick="planSet('min', ${Math.min(960, Math.ceil(P.need / 15) * 15)})">Use that</button></span></div></div>`;
    }

    const dayHTML = P.days.map(day => {
        const n = daysUntil(day.date), late = P.deadline && day.date >= P.deadline;
        const label = n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : fmtDay(day.date);
        return `<section class="plan-day${late ? ' late' : ''}"><header><b>${label}</b><span>${fmtDur(day.min)}${late ? ' · after release' : ''}</span></header>
            ${day.entries.map(e => {
                const what = e.eps ? `Ep ${e.eps[0] + 1}${e.eps.length > 1 ? `–${e.eps[e.eps.length - 1] + 1}` : ''} of ${e.item.episodes}` : (e.item.episodes ? '' : 'Movie');
                return `<div class="plan-entry"><i class="dt-dot" style="--pc:${e.item.sectionColor}"></i><div class="pe-main"><b>${escHtml(cleanName(e.item))}</b><small>${what} · ${fmtDur(e.min)}</small></div>
                    <button type="button" class="ghost-btn pe-done" onclick="planMark(${e.item.id}, '${e.eps ? e.eps.join(',') : ''}')">${ic('check')} Watched</button></div>`;
            }).join('')}</section>`;
    }).join('');

    body.innerHTML = `
        <div class="plan-top">
            <div class="plan-card plan-controls">
                <div class="ro-group"><div class="ro-head"><span class="set-label">Time per day</span><b>${fmtDur(p.min)}</b></div>
                    <input type="range" min="15" max="480" step="15" value="${Math.min(480, p.min)}" aria-label="Watch time per day" oninput="this.previousElementSibling.lastElementChild.textContent = fmtDur(this.value)" onchange="planSet('min', +this.value)"></div>
                <div class="ro-group"><span class="set-label">Watch days</span><div class="ro-chips">${dayNames.map(([d, l]) => `<button type="button" class="ro-chip${p.days.includes(d) ? ' on' : ''}" style="--pc:var(--accent)" aria-pressed="${p.days.includes(d)}" onclick="planToggleDay(${d})"><i></i>${l}</button>`).join('')}</div></div>
                <div class="ro-group"><span class="set-label">Order</span><div class="seg"><button type="button" class="${p.order === 'release' ? 'on' : ''}" onclick="planSet('order','release')">Release order</button><button type="button" class="${p.order === 'chrono' ? 'on' : ''}" onclick="planSet('order','chrono')">Timeline</button></div></div>
            </div>
            <div class="plan-card plan-summary">${verdict}
                ${P.total ? `<div class="plan-actions"><button type="button" class="sd-btn primary" onclick="planToQueue()">Put it in Watch next</button><button type="button" class="sd-btn" onclick="planToCalendar()">${ic('calendar')} Add to calendar</button></div>` : ''}
            </div>
        </div>
        <div class="plan-days">${dayHTML}</div>`;
}

function planMark(id, eps) {
    const it = itemById(id), u = userData[id]; if (!it || !u) return;
    if (eps && it.episodes) {
        eps.split(',').map(Number).forEach(e => { u.watchedEps[e] = true; });
        u.watched = u.watchedEps.every(Boolean); u.inProgress = !u.watched;
    } else { u.watched = true; u.inProgress = false; if (u.watchedEps) u.watchedEps.fill(true); }
    if (u.watched) unqueueItem(id);
    save(); syncRows(); renderPlan();
    if (!buildPlan().total) fireConfetti({ particleCount: 160, spread: 90, origin: { y: 0.6 } });
}

function planToQueue() {
    const ids = [...new Set(buildPlan().days.flatMap(d => d.entries.map(e => e.item.id)))];
    userData.__queue = ids.concat(getQueue().filter(id => !ids.map(String).includes(String(id))));
    queueChanged();
    toastMsg('Added to Watch next', `${ids.length} titles, in plan order. Up next follows it.`, 'bookmark');
}

function planToCalendar() {
    const P = buildPlan();
    const events = P.days.map((d, n) => icsEvent({ uid: `plan-${icsDate(d.date)}-${n}`, date: d.date, title: `Marvel: ${d.entries.map(e => cleanName(e.item) + (e.eps ? ` ep ${e.eps[0] + 1}${e.eps.length > 1 ? '-' + (e.eps[e.eps.length - 1] + 1) : ''}` : '')).join(', ')}`,
        desc: `${fmtDur(d.min)} of watching from your Marvel Tracker plan.`, alarm: '-PT0M' }));
    if (P.target && relExact(P.target.rel)) events.push(releaseEvent(P.target));
    downloadICS('marvel-watch-plan.ics', events);
    toastMsg('Calendar file ready', 'Open it to add each watch day to your calendar.', 'calendar');
}

function refreshPlanNav() {
    const t = nextCountdown(), nav = document.getElementById('nav-plan'); if (!nav) return;
    nav.style.display = t ? '' : 'none';
    if (t) { const n = cleanName(t).replace(/^Avengers:\s*/, ''); document.getElementById('nav-plan-t').textContent = `${n} plan`; nav.title = `${n} watch plan`; }
}

/* ==============================================================
   STATS CARD: a shareable image of your whole journey (any time, not just Wrapped)
============================================================== */
async function statsCardCanvas() {
    try { await document.fonts.ready; } catch (e) {}
    const rows = dataRows(), main = rows.filter(r => !r.item.excludeProgress), w = rows.filter(r => r.status === 'watched');
    const pct = main.length ? Math.round(main.filter(r => r.status === 'watched').length / main.length * 100) : 0;
    const mins = rows.reduce((t, r) => t + r.watchedMin, 0), rated = rows.filter(r => r.rating > 0);
    const avg = rated.length ? rated.reduce((t, r) => t + r.rating, 0) / rated.length : 0;
    const top = [...rated].sort((a, b) => b.rating - a.rating || a.title.localeCompare(b.title)).slice(0, 3);
    const dd = rows.filter(r => r.item.dd), ddw = dd.filter(r => r.status === 'watched').length;
    const { done } = achCounts(), fav = (document.getElementById('stat-phase') || {}).textContent || 'None';
    const pal = (PALETTES.find(x => x.id === settings.palette) || PALETTES[0]).s, c1 = `rgb(${pal[0]})`, c2 = `rgb(${pal[1]})`;

    const c = document.createElement('canvas'); c.width = 1080; c.height = 1350;
    const x = c.getContext('2d'), F = "'Space Grotesk', 'Inter', system-ui, sans-serif", FI = "'Inter', system-ui, sans-serif";
    x.fillStyle = '#0b0a0f'; x.fillRect(0, 0, 1080, 1350);
    const band = x.createLinearGradient(0, 0, 1080, 0); band.addColorStop(0, c1); band.addColorStop(1, c2); x.fillStyle = band; x.fillRect(0, 0, 1080, 10);   // flat accent strip, no glow
    const rr = (px, py, pw, ph, r, fill, stroke) => { x.beginPath(); x.roundRect ? x.roundRect(px, py, pw, ph, r) : x.rect(px, py, pw, ph); if (fill) { x.fillStyle = fill; x.fill(); } if (stroke) { x.strokeStyle = stroke; x.lineWidth = 2; x.stroke(); } };
    const txt = (s, px, py, size, weight, col, align = 'left', font = F) => { x.font = `${weight} ${size}px ${font}`; x.fillStyle = col; x.textAlign = align; x.fillText(s, px, py); };
    const fit = (s, maxW, size, weight, font = F) => { x.font = `${weight} ${size}px ${font}`; if (x.measureText(s).width <= maxW) return s; while (s.length > 1 && x.measureText(s + '…').width > maxW) s = s.slice(0, -1); return s + '…'; };

    txt('MARVEL TRACKER', 80, 110, 34, 700, 'rgba(255,255,255,.9)');
    x.fillStyle = c1; x.fillRect(80, 128, 70, 6);
    txt(new Date().toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' }), 1000, 110, 28, 500, 'rgba(255,255,255,.55)', 'right', FI);

    // progress ring
    const cx = 255, cy = 370, R = 150;
    x.lineWidth = 30; x.lineCap = 'round'; x.strokeStyle = 'rgba(255,255,255,.1)'; x.beginPath(); x.arc(cx, cy, R, 0, Math.PI * 2); x.stroke();
    const rg = x.createLinearGradient(cx - R, cy - R, cx + R, cy + R); rg.addColorStop(0, c1); rg.addColorStop(1, c2);
    if (pct > 0) { x.strokeStyle = rg; x.beginPath(); x.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct / 100); x.stroke(); }
    txt(pct + '%', cx, cy + 30, 92, 700, '#fff', 'center');
    txt('UNIVERSE', cx, cy + 74, 24, 600, 'rgba(255,255,255,.55)', 'center', FI);

    txt(`${w.length}`, 480, 330, 120, 700, '#fff');
    txt(`titles watched of ${rows.length}`, 480, 380, 34, 500, 'rgba(255,255,255,.7)', 'left', FI);
    txt(fmtDur(mins), 480, 470, 64, 700, '#fff');
    txt('of Marvel watched', 480, 512, 30, 500, 'rgba(255,255,255,.6)', 'left', FI);

    // tiles
    const tiles = [['Movies', `${w.filter(r => !r.isShow).length}`], ['Episodes', `${rows.reduce((t, r) => t + (r.isShow ? r.epsW : 0), 0)}`],
        ['Avg rating', rated.length ? avg.toFixed(1) : '-'], ['Achievements', `${done}/${ACH.length}`]];
    tiles.forEach(([l, v], n) => {
        const tx = 80 + n * 235, ty = 600;
        rr(tx, ty, 215, 150, 26, 'rgba(255,255,255,.06)', 'rgba(255,255,255,.1)');
        txt(v, tx + 26, ty + 82, 56, 700, '#fff'); txt(l, tx + 26, ty + 122, 24, 500, 'rgba(255,255,255,.6)', 'left', FI);
    });

    // hall of fame
    txt('HALL OF FAME', 80, 835, 26, 700, 'rgba(255,255,255,.55)', 'left', FI);
    if (!top.length) txt('Rate some titles and your favourites show up here.', 80, 890, 30, 500, 'rgba(255,255,255,.6)', 'left', FI);
    top.forEach((r, n) => {
        const ty = 860 + n * 96;
        rr(80, ty, 920, 80, 22, 'rgba(255,255,255,.05)');
        x.fillStyle = r.color; x.fillRect(80, ty + 16, 6, 48);
        txt(`${n + 1}`, 120, ty + 53, 36, 700, c1);
        txt(fit(r.title, 640, 34, 600), 170, ty + 52, 34, 600, '#fff');
        txt(`${r.rating}/10`, 975, ty + 52, 34, 700, '#ffd166', 'right');
    });

    // readiness + favourite phase
    const by = 1180;
    txt('DOOMSDAY READY', 80, by, 24, 700, 'rgba(255,255,255,.55)', 'left', FI);
    rr(80, by + 18, 560, 22, 11, 'rgba(255,255,255,.1)');
    if (ddw) rr(80, by + 18, Math.max(22, 560 * ddw / dd.length), 22, 11, rg);
    txt(`${ddw}/${dd.length}`, 660, by + 38, 30, 700, '#fff');
    txt('FAVOURITE PHASE', 1000, by, 24, 700, 'rgba(255,255,255,.55)', 'right', FI);
    txt(fit(fav, 300, 34, 700), 1000, by + 40, 34, 700, '#fff', 'right');
    txt(LIVE_URL.replace(/^https?:\/\//, ''), 540, 1300, 24, 500, 'rgba(255,255,255,.4)', 'center', FI);
    return c;
}

let _cardBlob = null;
async function openStatsCard() {
    const m = document.getElementById('card-modal'), img = document.getElementById('card-preview');
    img.removeAttribute('src'); m.style.display = 'flex';
    const c = await statsCardCanvas();
    _cardBlob = await new Promise(res => c.toBlob(res, 'image/png'));
    if (img.dataset.url) URL.revokeObjectURL(img.dataset.url);
    img.dataset.url = URL.createObjectURL(_cardBlob); img.src = img.dataset.url;
    bumpStat('statsCard');
}
function downloadStatsCard() {
    if (!_cardBlob) return;
    const a = document.createElement('a'); a.href = URL.createObjectURL(_cardBlob); a.download = 'marvel-tracker-stats.png';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
async function shareStatsCard() {
    if (!_cardBlob) return;
    const file = new File([_cardBlob], 'marvel-tracker-stats.png', { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try { await navigator.share({ files: [file], title: 'My Marvel Tracker stats', text: `My Marvel journey so far. Track yours: ${LIVE_URL}` }); return; }
        catch (e) { if (e && e.name === 'AbortError') return; }
    }
    downloadStatsCard();
}

/* ==============================================================
   UNDO LAST IMPORT (Settings row, only shown when an earlier save was kept)
============================================================== */
function refreshUndoRow() {
    const row = document.getElementById('undo-row'); if (!row) return;
    let prev = null; try { prev = JSON.parse(localStorage.getItem(PREV_KEY) || 'null'); } catch (e) {}
    row.style.display = prev && prev.data ? '' : 'none';
    if (prev && prev.at) document.getElementById('undo-sub').textContent = `Put back the progress you had before ${({ file: 'importing a file', link: 'loading a link', dev: 'the JSON edit', undo: 'your last undo' })[prev.source] || 'the import'} (${new Date(prev.at).toLocaleDateString()}).`;
}
