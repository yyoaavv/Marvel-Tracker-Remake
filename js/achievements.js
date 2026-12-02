/* achievements.js: Achievements: definitions, unlock tracking and their page. */

/* ==============================================================
   ACHIEVEMENTS: computed live from your data; first-unlock dates are kept in userData.__ach
============================================================== */
function bumpStat(k) { const st = userData.__stats || (userData.__stats = {}); st[k] = (st[k] || 0) + 1; persist(); checkAchievements(); }

function dayIdx(ts) { const d = new Date(ts); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000); }

function achStats() {
    const rows = dataRows(), w = rows.filter(r => r.status === 'watched'), rated = rows.filter(r => r.rating > 0), movies = w.filter(r => !r.isShow), shows = w.filter(r => r.isShow);
    const dated = w.filter(r => r.at), us = userData.__stats || {}, main = rows.filter(r => !r.item.excludeProgress);
    const events = rows.flatMap(r => watchEvents(r.item)), rwCounts = rows.map(r => ((userData[r.item.id] || {}).rewatches || []).length);
    const perDay = {}; events.forEach(e => { const k = dayIdx(e.at); perDay[k] = (perDay[k] || 0) + 1; });
    const days = Object.keys(perDay).map(Number).sort((a, b) => a - b); let streak = 0, run = 0;
    days.forEach((d, i) => { run = i && d === days[i - 1] + 1 ? run + 1 : 1; streak = Math.max(streak, run); });
    const avg = rated.length ? dtSum(rated, r => r.rating) / rated.length : 0, ddAll = rows.filter(r => r.item.dd), ddw = ddAll.filter(r => r.status === 'watched').length;
    return {
        watched: w.length, movies: movies.length, shows: shows.length, episodes: dtSum(rows.filter(r => r.isShow), r => r.epsW), hours: Math.floor(dtSum(rows, r => r.watchedMin) / 60),
        mainPct: main.length ? Math.round(main.filter(r => r.status === 'watched').length / main.length * 100) : 0,
        rated: rated.length, tens: rated.filter(r => r.rating >= 10).length, nineUp: rated.filter(r => r.rating >= 9).length, lows: rated.filter(r => r.rating <= 3).length,
        kinds: new Set(rated.map(r => Math.round(r.rating))).size, avg, ratedWatched: w.filter(r => r.rating > 0).length,
        notes: rows.filter(r => r.note.trim()).length, longNotes: rows.filter(r => r.note.trim().length >= 300).length,
        pc: dtSum(w, r => r.item.pc || 0), cats: new Set(w.map(r => r.cat)).size, totalCats: db.length, longMovie: Math.round(Math.max(0, ...movies.map(r => r.total))), shortMovies: movies.filter(r => r.total > 0 && r.total < 100).length,
        dated: dated.length, activeDays: days.length, streak, maxDay: Math.max(0, ...Object.values(perDay)), months: new Set(dated.map(r => toDateInputValue(r.at).slice(0, 7))).size,
        weekend: dated.filter(r => [0, 6].includes(new Date(r.at).getDay())).length,
        ddw, ddt: ddAll.length, total: rows.length, rewatches: rwCounts.reduce((a, b) => a + b, 0), maxRewatch: Math.max(0, ...rwCounts),
        spins: us.spins || 0, queued: us.queued || 0, dataOpen: us.dataOpen || 0, exports: us.exports || 0, wrapped: us.wrapped || 0, planOpen: us.planOpen || 0, reminders: us.reminders || 0, statsCard: us.statsCard || 0,
        catProg: pred => { const set = rows.filter(r => pred(r.cat)); return [set.filter(r => r.status === 'watched').length, set.length]; }
    };
}

const A = (id, cat, name, desc, key, target, unit = '') => ({ id, cat, name, desc, key, target, unit });

const AF = (id, cat, name, desc, fn) => ({ id, cat, name, desc, fn });

const catDone = pred => st => { const [cur, max] = st.catProg(pred); return { cur, max, done: max > 0 && cur === max }; };

const phaseN = n => cat => cat.endsWith('Phase ' + n);

const ACH_CATS = [['start', 'Getting started', 'trophy'], ['media', 'Movies and shows', 'film'], ['time', 'Time spent', 'clock'], ['phases', 'Phases and sagas', 'layout'], ['universes', 'Universes', 'globe'],
    ['ratings', 'Ratings', 'star'], ['notes', 'Notes', 'pencil'], ['calendar', 'Calendar', 'calendar'], ['extras', 'Extras', 'sparkles']];

const ACH = [
    A('w1', 'start', 'First Step', 'Watch your first title', 'watched', 1), A('w10', 'start', 'Getting Hooked', 'Watch 10 titles', 'watched', 10), A('w25', 'start', 'Rookie Avenger', 'Watch 25 titles', 'watched', 25),
    A('w50', 'start', 'Half Century', 'Watch 50 titles', 'watched', 50), A('w75', 'start', 'Seasoned Hero', 'Watch 75 titles', 'watched', 75), A('w100', 'start', 'Triple Digits', 'Watch 100 titles', 'watched', 100),
    A('w150', 'start', 'Deep Dive', 'Watch 150 titles', 'watched', 150), A('w200', 'start', 'Double Century', 'Watch 200 titles', 'watched', 200),
    A('p25', 'start', 'Quarter Way', 'Finish 25% of the main universe', 'mainPct', 25, '%'), A('p50', 'start', 'Halfway There', 'Finish 50% of the main universe', 'mainPct', 50, '%'),
    A('p75', 'start', 'Almost There', 'Finish 75% of the main universe', 'mainPct', 75, '%'), A('p100', 'start', 'Completionist', 'Finish 100% of the main universe', 'mainPct', 100, '%'),
    AF('all', 'start', 'True Completionist', 'Watch every single title, canon or not', st => ({ cur: st.watched, max: st.total, done: st.total > 0 && st.watched === st.total })),

    A('m1', 'media', 'Movie Night', 'Watch 1 movie', 'movies', 1), A('m10', 'media', 'Cinephile', 'Watch 10 movies', 'movies', 10), A('m25', 'media', 'Popcorn Pro', 'Watch 25 movies', 'movies', 25), A('m50', 'media', 'Box Office Regular', 'Watch 50 movies', 'movies', 50),
    A('s1', 'media', 'Series Starter', 'Finish 1 show or season', 'shows', 1), A('s5', 'media', 'Small Screen Fan', 'Finish 5 shows or seasons', 'shows', 5), A('s10', 'media', 'Series Addict', 'Finish 10 shows or seasons', 'shows', 10), A('s25', 'media', 'Couch Commander', 'Finish 25 shows or seasons', 'shows', 25),
    A('e100', 'media', 'Episode Collector', 'Watch 100 episodes', 'episodes', 100), A('e500', 'media', 'Episode Hunter', 'Watch 500 episodes', 'episodes', 500), A('e1000', 'media', 'Thousand Episodes', 'Watch 1,000 episodes', 'episodes', 1000), A('e1500', 'media', 'Never-Ending Story', 'Watch 1,500 episodes', 'episodes', 1500),
    A('long', 'media', 'Endurance Run', 'Watch a movie of 2.5 hours or longer', 'longMovie', 150, ' min'), A('short', 'media', 'Quick Watch', 'Watch 5 movies shorter than 100 minutes', 'shortMovies', 5),

    A('h24', 'time', 'A Full Day', 'Spend 24 hours watching', 'hours', 24, ' h'), A('h168', 'time', 'A Week Well Spent', 'Spend 7 days watching', 'hours', 168, ' h'), A('h336', 'time', 'Fortnight', 'Spend 14 days watching', 'hours', 336, ' h'),
    A('h720', 'time', 'A Month of Marvel', 'Spend 30 days watching', 'hours', 720, ' h'), A('h1200', 'time', 'Fifty Days', 'Spend 50 days watching', 'hours', 1200, ' h'), A('h2400', 'time', 'One Hundred Days', 'Spend 100 days watching', 'hours', 2400, ' h'),

    AF('ph1', 'phases', "Earth's Mightiest", 'Finish Phase 1', catDone(phaseN(1))), AF('ph2', 'phases', 'Age of Heroes', 'Finish Phase 2', catDone(phaseN(2))), AF('ph3', 'phases', 'Road to Endgame', 'Finish Phase 3', catDone(phaseN(3))),
    AF('ph4', 'phases', 'Into the Multiverse', 'Finish Phase 4', catDone(phaseN(4))), AF('ph5', 'phases', "Kang's Era", 'Finish Phase 5', catDone(phaseN(5))), AF('ph6', 'phases', 'Doomsday Bound', 'Finish Phase 6', catDone(phaseN(6))),
    AF('infinity', 'phases', 'Infinity Collector', 'Finish the whole Infinity Saga', catDone(cat => cat.includes('Infinity Saga'))), AF('multiverse', 'phases', 'Multiverse Master', 'Finish the whole Multiverse Saga', catDone(cat => cat.includes('Multiverse Saga'))),
    AF('sagas', 'phases', 'Both Sagas', 'Finish the Infinity and Multiverse Sagas', catDone(cat => cat.includes('Saga - Phase'))),
    AF('dd50', 'phases', 'Doomsday Scout', 'Watch half of the Doomsday prep titles', st => ({ cur: st.ddw, max: Math.ceil(st.ddt / 2), done: st.ddt > 0 && st.ddw >= Math.ceil(st.ddt / 2) })),
    AF('dd100', 'phases', 'Doomsday Ready', 'Watch every Doomsday prep title', st => ({ cur: st.ddw, max: st.ddt, done: st.ddt > 0 && st.ddw === st.ddt })),

    AF('u_one', 'universes', 'One-Shot Wonder', 'Finish all the Marvel One-Shots', catDone(cat => cat === 'Marvel One-Shots')), AF('u_def', 'universes', "Hell's Kitchen Regular", 'Finish the Defenders Saga', catDone(cat => cat === 'The Defenders Saga')),
    AF('u_fox', 'universes', 'Mutant Fan', "Finish Fox's X-Men", catDone(cat => cat.startsWith("Fox's X-Men"))), AF('u_ff', 'universes', 'First Family', "Finish Fox's Fantastic Four", catDone(cat => cat === "Fox's Fantastic Four")),
    AF('u_sony', 'universes', 'Web Slinger', "Finish Sony's Spider-Man Legacy", catDone(cat => cat === "Sony's Spider-Man Legacy")), AF('u_tv', 'universes', 'Small Screen Hero', 'Finish Legacy Marvel Television', catDone(cat => cat === 'Legacy Marvel Television')),
    AF('u_std', 'universes', 'Strays Collector', 'Finish the Multiverse Legacy and Standalones', catDone(cat => cat === 'Multiverse Legacy & Standalones')), AF('u_ani', 'universes', 'Cartoon Hero', 'Finish Marvel Animated Legacy', catDone(cat => cat === 'Marvel Animated Legacy')),
    A('c5', 'universes', 'Universe Traveler', 'Watch something in 5 different phases or universes', 'cats', 5), A('c10', 'universes', 'Multiverse Hopper', 'Watch something in 10 different phases or universes', 'cats', 10),
    AF('call', 'universes', 'Everywhere at Once', 'Watch something in every phase and universe', st => ({ cur: st.cats, max: st.totalCats, done: st.cats >= st.totalCats })),

    A('r1', 'ratings', 'First Impression', 'Rate your first title', 'rated', 1), A('r10', 'ratings', 'Critic', 'Rate 10 titles', 'rated', 10), A('r25', 'ratings', 'Seasoned Critic', 'Rate 25 titles', 'rated', 25),
    A('r50', 'ratings', 'Review Machine', 'Rate 50 titles', 'rated', 50), A('r100', 'ratings', 'Master Critic', 'Rate 100 titles', 'rated', 100),
    A('t1', 'ratings', 'Perfect 10', 'Give a title a 10', 'tens', 1), A('t5', 'ratings', 'Ten Club', 'Give five titles a 10', 'tens', 5), A('n10', 'ratings', 'Hall of Fame', 'Give 10 titles a 9 or higher', 'nineUp', 10),
    A('l1', 'ratings', 'Tough Critic', 'Give a title a 3 or lower', 'lows', 1), A('l5', 'ratings', 'Brutally Honest', 'Give five titles a 3 or lower', 'lows', 5),
    A('k8', 'ratings', 'Full Spectrum', 'Use 8 different ratings', 'kinds', 8), A('k10', 'ratings', 'Every Shade', 'Use all 10 ratings', 'kinds', 10),
    AF('gen', 'ratings', 'Generous Soul', 'Average 8 or higher across at least 10 ratings', st => ({ cur: Math.round(st.avg * 10) / 10, max: 8, done: st.rated >= 10 && st.avg >= 8, text: st.rated ? `average ${st.avg.toFixed(1)}, ${st.rated} rated` : 'no ratings yet' })),
    AF('picky', 'ratings', 'Hard to Please', 'Average 6 or lower across at least 10 ratings', st => ({ cur: st.rated >= 10 ? 1 : st.rated, max: st.rated >= 10 ? 1 : 10, done: st.rated >= 10 && st.avg <= 6, text: st.rated ? `average ${st.avg.toFixed(1)}, ${st.rated} rated` : 'no ratings yet' })),
    AF('full', 'ratings', 'Fully Rated', 'Rate every title you have watched (20 or more watched)', st => ({ cur: st.ratedWatched, max: st.watched, done: st.watched >= 20 && st.ratedWatched === st.watched })),

    A('nt1', 'notes', 'First Thoughts', 'Write your first note', 'notes', 1), A('nt10', 'notes', 'Journal Keeper', 'Write 10 notes', 'notes', 10), A('nt25', 'notes', "Critic's Diary", 'Write 25 notes', 'notes', 25),
    A('nt50', 'notes', 'Essayist', 'Write 50 notes', 'notes', 50), A('ntl', 'notes', 'Deep Thoughts', 'Write a note of 300 characters or more', 'longNotes', 1),

    A('d25', 'calendar', 'Date Keeper', 'Save a watch date on 25 titles', 'dated', 25), A('d100', 'calendar', 'Archivist', 'Save a watch date on 100 titles', 'dated', 100),
    AF('dall', 'calendar', 'Perfect Record', 'Every watched title has a date (10 or more watched)', st => ({ cur: st.dated, max: st.watched, done: st.watched >= 10 && st.dated === st.watched })),
    A('st3', 'calendar', 'Hat Trick', 'Watch something 3 days in a row', 'streak', 3, ' days'), A('st7', 'calendar', 'Week Streak', 'Watch something 7 days in a row', 'streak', 7, ' days'),
    A('st14', 'calendar', 'Fortnight Streak', 'Watch something 14 days in a row', 'streak', 14, ' days'), A('st30', 'calendar', 'Unbroken', 'Watch something 30 days in a row', 'streak', 30, ' days'),
    A('bd3', 'calendar', 'Binge Day', 'Watch 3 titles in one day', 'maxDay', 3), A('bd5', 'calendar', 'Marathon Day', 'Watch 5 titles in one day', 'maxDay', 5), A('bd8', 'calendar', 'Marathon Madness', 'Watch 8 titles in one day', 'maxDay', 8),
    A('ad10', 'calendar', 'Regular', 'Watch on 10 different days', 'activeDays', 10), A('ad30', 'calendar', 'Dedicated', 'Watch on 30 different days', 'activeDays', 30), A('ad60', 'calendar', 'Devoted', 'Watch on 60 different days', 'activeDays', 60),
    A('mo3', 'calendar', 'Three Months Strong', 'Watch in 3 different months', 'months', 3), A('mo6', 'calendar', 'Half Year Fan', 'Watch in 6 different months', 'months', 6), A('mo12', 'calendar', 'Year-Round Fan', 'Watch in 12 different months', 'months', 12),
    A('we10', 'calendar', 'Weekend Watcher', 'Watch 10 titles on weekends', 'weekend', 10),

    A('pc1', 'extras', 'Stayed for the Scene', 'See a post-credit scene', 'pc', 1), A('pc10', 'extras', 'Post-Credit Pro', 'See 10 post-credit scenes', 'pc', 10), A('pc25', 'extras', 'Never Leaves Early', 'See 25 post-credit scenes', 'pc', 25),
    A('sp1', 'extras', 'Roll the Dice', 'Spin the wheel once', 'spins', 1), A('sp10', 'extras', 'Wheel Regular', 'Spin the wheel 10 times', 'spins', 10), A('sp25', 'extras', 'Wheel of Fortune', 'Spin the wheel 25 times', 'spins', 25),
    A('q1', 'extras', 'Planner', 'Pin a title to Watch next', 'queued', 1), A('q10', 'extras', 'Queue Master', 'Pin 10 titles to Watch next', 'queued', 10),
    A('do1', 'extras', 'Data Nerd', 'Open the Data dashboard', 'dataOpen', 1), A('ex1', 'extras', "Archivist's Copy", 'Export your data as a CSV file', 'exports', 1), A('wr1', 'extras', 'Wrapped Fan', 'Open Marvel Wrapped', 'wrapped', 1),
    A('rw1', 'extras', 'Comfort Watch', 'Log a rewatch', 'rewatches', 1), A('rw10', 'extras', 'Déjà Vu', 'Log 10 rewatches', 'rewatches', 10),
    A('rw3', 'extras', 'On Repeat', 'Watch the same title 4 times', 'maxRewatch', 3),
    A('pl1', 'extras', 'Battle Plan', 'Open your countdown watch plan', 'planOpen', 1), A('rm1', 'extras', 'Mark Your Calendar', 'Set a release reminder', 'reminders', 1),
    A('sc1', 'extras', 'Show-Off', 'Make your stats card', 'statsCard', 1)
];

function achProgress(a, st) {
    if (a.fn) { const p = a.fn(st); return { cur: p.cur, max: p.max, done: !!p.done, text: p.text || `${p.cur} / ${p.max}` }; }
    const cur = st[a.key] || 0, shown = Math.min(Math.round(cur * 10) / 10, a.target);
    return { cur: shown, max: a.target, done: cur >= a.target, text: `${shown} / ${a.target}${a.unit}` };
}

function checkAchievements() {
    if (typeof dataRows !== 'function') return;
    const st = achStats(), first = !userData.__ach, rec = userData.__ach || (userData.__ach = {}), fresh = [];
    ACH.forEach(a => { if (achProgress(a, st).done && rec[a.id] === undefined) { rec[a.id] = first ? 0 : Date.now(); if (!first) fresh.push(a); } });
    if (first || fresh.length) persist();
    if (fresh.length && sandboxBackup === null) toastAch(fresh);
}

function toastAch(list) {
    const box = document.getElementById('toasts'); if (!box) return;
    const add = (title, sub, icon) => {
        const el = document.createElement('div'); el.className = 'toast';
        el.innerHTML = `<span class="ach-ico">${ic(icon)}</span><div><small>${sub}</small><b>${escHtml(title)}</b></div>`;
        el.onclick = () => { el.remove(); openAchievements(); };
        box.appendChild(el); setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 320); }, 5200);
    };
    list.slice(0, 3).forEach(a => add(a.name, 'Achievement unlocked', (ACH_CATS.find(c => c[0] === a.cat) || [])[2] || 'trophy'));
    if (list.length > 3) add(`${list.length - 3} more achievements`, 'Tap to see them all', 'trophy');
}

function achCounts() { const st = achStats(); return { st, done: ACH.filter(a => achProgress(a, st).done).length }; }

function achSummary() { const { done } = achCounts(); return `${done} of ${ACH.length} achievements unlocked`; }

function dtAchievements() {
    const { st, done } = achCounts(), rec = userData.__ach || {}, f = DATA.ach;
    const pct = Math.round(done / ACH.length * 100);
    let html = `<div class="ach-sum"><div><b>${done} / ${ACH.length}</b><span>unlocked</span></div><span class="dt-bar ach-bar"><i style="width:${pct}%"></i></span><b>${pct}%</b></div>`, shown = 0;
    ACH_CATS.forEach(([key, label, icon]) => {
        const all = ACH.filter(a => a.cat === key), list = all.filter(a => { const d = achProgress(a, st).done; return f === 'all' || (f === 'done' ? d : !d); });
        if (!list.length) return; shown += list.length;
        const dn = all.filter(a => achProgress(a, st).done).length;
        html += `<h3 class="dt-h">${label} · ${dn} / ${all.length}</h3><div class="ach-grid">${list.map(a => {
            const p = achProgress(a, st), when = rec[a.id];
            return `<div class="ach${p.done ? ' done' : ''}"><span class="ach-ico">${ic(icon)}</span><div class="ach-body"><b>${escHtml(a.name)}</b><span>${escHtml(a.desc)}</span>${p.done
                ? `<small class="ach-when">Unlocked${when ? ' · ' + dtDate(when) : ''}</small>`
                : `<div class="ach-prog"><span class="dt-bar"><i style="width:${p.max ? Math.min(100, Math.round(p.cur / p.max * 100)) : 0}%"></i></span><small>${escHtml(p.text)}</small></div>`}</div></div>`;
        }).join('')}</div>`;
    });
    return shown ? html : html + dtEmpty(f === 'done' ? 'Nothing unlocked yet. Go watch something!' : 'Everything is unlocked. Legend.');
}

/* ==============================================================
   ACHIEVEMENTS: their own page (used to be a tab inside Data)
============================================================== */
function achRender() {
    document.getElementById('ach-sub').innerText = achSummary();
    document.getElementById('ach-controls').innerHTML = `<div class="seg">${[['all', 'All'], ['done', 'Unlocked'], ['todo', 'Locked']].map(([v, l]) => `<button type="button" class="${DATA.ach === v ? 'on' : ''}" onclick="achSet('${v}')">${l}</button>`).join('')}</div>`;
    document.getElementById('ach-body').innerHTML = dtAchievements();
}

function achSet(v) { DATA.ach = v; achRender(); }

function openAchievements() { pageEnter('achievements'); document.getElementById('ach-modal').style.display = 'flex'; achRender(); }
