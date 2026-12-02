/* dashboard.js: Data page: overview, ratings, history, heatmap, all titles, journal, CSV export. */

/* ==============================================================
   DATA DASHBOARD: every number the tracker can give you
============================================================== */
const DATA = { ach: 'all', jsort: 'new', jq: '', hm: 'last', tab: 'overview', fmt: 'all', phase: 'all', rsort: 'high', hsort: 'new', q: '', tsort: 'title', tdir: 1 };

const DT_TABS = [['overview', 'Overview'], ['ratings', 'Ratings'], ['history', 'Watch history'], ['heatmap', 'Heatmap'], ['titles', 'All titles'], ['journal', 'Journal'], ['soon', 'Coming soon']];

function dtDate(ts) { return new Date(ts).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }); }

function dtMonthLabel(key) { const [y, m] = key.split('-').map(Number); return new Date(y, m - 1, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }); }

const dtSum = (a, f) => a.reduce((t, x) => t + f(x), 0);

function dataRows() {
    return allDbItems.filter(i => !i.upcoming).map(item => {
        const u = userData[item.id] || {}, isShow = !!item.episodes;
        const total = u.exactRuntime || item.r || 0, perEp = isShow ? total / item.episodes : total;
        const epsW = isShow ? (u.watched ? item.episodes : (u.watchedEps || []).filter(Boolean).length) : (u.watched ? 1 : 0);
        return {
            item, full: item.title, title: item.title.replace(/\s\(\d{4}\)/, ''), cat: item.category, phase: shortPhaseName(item.category), color: item.sectionColor,
            isShow, total, eps: item.episodes || 0, epsW, status: u.watched ? 'watched' : (u.inProgress ? 'progress' : 'unwatched'),
            rating: u.rating || 0, at: u.watchedAt || 0, note: u.note || '',
            watchedMin: isShow ? perEp * epsW : (u.watched ? total : 0), remainMin: isShow ? perEp * (item.episodes - epsW) : (u.watched ? 0 : total)
        };
    });
}

function dataFiltered() { return dataRows().filter(x => (DATA.fmt === 'all' || (DATA.fmt === 'show') === x.isShow) && (DATA.phase === 'all' || x.cat === DATA.phase)); }

function phaseGroups(rows) { return db.map(s => ({ name: shortPhaseName(s.category), color: s.color, rows: rows.filter(r => r.cat === s.category) })).filter(g => g.rows.length); }

const dtEmpty = msg => `<div class="dt-empty">${msg}</div>`;

const dtStatus = st => `<span class="dt-st dt-st-${st}">${({ watched: 'Watched', progress: 'Watching', unwatched: 'Not watched' })[st]}</span>`;

const dtTitleCell = r => `<td><i class="dt-dot" style="--pc:${r.color}"></i>${escHtml(r.title)}</td>`;

const dtRateCell = r => r.rating ? `<td><span class="dt-bar"><i style="width:${r.rating * 10}%"></i></span><span class="dt-rate">${r.rating}/10</span></td>` : '<td class="dt-dim">Not rated</td>';

function dataRender() {
    document.getElementById('dt-tabs').innerHTML = DT_TABS.map(([k, l]) => `<button type="button" class="${DATA.tab === k ? 'on' : ''}" onclick="dataSet('tab','${k}')">${l}</button>`).join('');
    const seg = (key, items) => `<div class="seg">${items.map(([v, l]) => `<button type="button" class="${String(DATA[key]) === v ? 'on' : ''}" onclick="dataSet('${key}','${v}')">${l}</button>`).join('')}</div>`;
    let ctl = seg('fmt', [['all', 'All formats'], ['movie', 'Movies'], ['show', 'Shows']]);
    ctl += `<select class="dt-select" onchange="dataSet('phase',this.value)"><option value="all">All phases</option>${db.map(sec => `<option value="${escHtml(sec.category)}"${DATA.phase === sec.category ? ' selected' : ''}>${escHtml(shortPhaseName(sec.category))}</option>`).join('')}</select>`;
    if (DATA.tab === 'ratings') ctl += seg('rsort', [['high', 'Highest first'], ['low', 'Lowest first']]);
    if (DATA.tab === 'history') ctl += seg('hsort', [['new', 'Newest first'], ['old', 'Oldest first']]);
    if (DATA.tab === 'heatmap') {
        const yrs = [...new Set(dataRows().filter(r => r.status === 'watched' && r.at).map(r => toDateInputValue(r.at).slice(0, 4)))].sort().reverse();
        ctl += seg('hm', [['last', 'Last 12 months'], ...yrs.map(y => [y, y])]);
    }
    if (DATA.tab === 'journal') ctl += `<input class="dt-search" type="search" placeholder="Search notes" value="${escHtml(DATA.jq)}" oninput="DATA.jq=this.value;dataBody()">` + seg('jsort', [['new', 'Newest'], ['high', 'Highest rated'], ['az', 'A to Z']]);
    if (DATA.tab === 'titles') ctl += `<input class="dt-search" type="search" placeholder="Search titles or phases" value="${escHtml(DATA.q)}" oninput="DATA.q=this.value;dataBody()">`;
    if (DATA.tab === 'soon') ctl = '<button type="button" class="ghost-btn" onclick="downloadReleasesICS()">Add all to calendar</button>';
    document.getElementById('dt-controls').innerHTML = ctl;
    dataBody();
}

function dataSet(k, v) { DATA[k] = v; dataRender(); }

function dataSort(col) { if (DATA.tsort === col) DATA.tdir *= -1; else { DATA.tsort = col; DATA.tdir = 1; } dataBody(); }

function dataBody() {
    const rows = dataFiltered();
    document.getElementById('dt-sub').innerText = `${rows.length} title${rows.length === 1 ? '' : 's'} in view`;
    document.getElementById('dt-body').innerHTML = ({ overview: dtOverview, ratings: dtRatings, history: dtHistory, heatmap: dtHeatmap, titles: dtTitles, journal: dtJournal, soon: dtSoon })[DATA.tab](rows);
}

function openData(tab) { pageEnter('data'); if (tab) DATA.tab = tab; document.getElementById('data-modal').style.display = 'flex'; dataRender(); bumpStat('dataOpen'); }

function dtOverview(rows) {
    if (!rows.length) return dtEmpty('Nothing matches these options.');
    const watched = rows.filter(r => r.status === 'watched'), rated = rows.filter(r => r.rating > 0), prog = rows.filter(r => r.status === 'progress');
    const movies = rows.filter(r => !r.isShow), shows = rows.filter(r => r.isShow);
    const mw = movies.filter(r => r.status === 'watched').length, sw = shows.filter(r => r.status === 'watched').length;
    const epsW = dtSum(shows, r => r.epsW), epsT = dtSum(shows, r => r.eps);
    const wMin = dtSum(rows, r => r.watchedMin), rMin = dtSum(rows, r => r.remainMin);
    const avg = rated.length ? dtSum(rated, r => r.rating) / rated.length : 0;
    const dd = rows.filter(r => r.item.dd), ddw = dd.filter(r => r.status === 'watched').length;
    const pct = Math.round(watched.length / rows.length * 100);
    const kpi = (l, v, s) => `<div class="kpi"><span>${l}</span><b>${v}</b>${s ? `<small>${s}</small>` : ''}</div>`;
    const kpis = [
        kpi('Titles watched', watched.length, `of ${rows.length} · ${pct}%`), kpi('Time watched', fmtDur(wMin), `${Math.round(wMin / 60)} hours in total`),
        kpi('Time left', fmtDur(rMin), `${Math.round(rMin / 60)} hours to finish everything`), kpi('Average rating', rated.length ? avg.toFixed(2) + '/10' : 'None yet', `${rated.length} rated`),
        kpi('Movies watched', `${mw} / ${movies.length}`), kpi('Shows watched', `${sw} / ${shows.length}`), kpi('Episodes watched', `${epsW} / ${epsT}`),
        kpi('In progress', prog.length), kpi('Doomsday prep', `${ddw} / ${dd.length}`, 'titles watched'),
        kpi('Post-credit scenes seen', dtSum(watched, r => r.item.pc || 0)), kpi('Notes written', rows.filter(r => r.note.trim()).length), kpi('Watched with a date', watched.filter(r => r.at).length, `of ${watched.length}`),
        (() => { const rw = rows.map(r => ({ r, n: ((userData[r.item.id] || {}).rewatches || []).length })).filter(x => x.n), n = dtSum(rw, x => x.n), m = dtSum(rw, x => x.n * x.r.total);
            return kpi('Rewatches', n, n ? `${fmtDur(m)} of extra watching` : 'Log them from a title\'s date button'); })()
    ].join('');

    const bins = Array.from({ length: 10 }, (_, i) => rated.filter(r => Math.round(r.rating) === i + 1).length), maxBin = Math.max(1, ...bins);
    const hist = rated.length ? `<div class="dt-hist">${bins.map((n, i) => `<div class="dt-col"><em>${n || ''}</em><i style="height:${Math.round(n / maxBin * 110)}px"></i><u>${i + 1}</u></div>`).join('')}</div>` : dtEmpty('No ratings yet.');

    const groups = phaseGroups(rows);
    const phaseTable = `<div class="dt-scroll"><table class="dt-table"><thead><tr><th>Phase</th><th>Watched</th><th>Progress</th><th>Avg rating</th><th>Time watched</th></tr></thead><tbody>${groups.map(g => {
        const w = g.rows.filter(r => r.status === 'watched').length, p = Math.round(w / g.rows.length * 100), rt = g.rows.filter(r => r.rating > 0);
        return `<tr><td><i class="dt-dot" style="--pc:${g.color}"></i>${escHtml(g.name)}</td><td>${w} / ${g.rows.length}</td><td><span class="dt-bar"><i style="width:${p}%;background:${g.color}"></i></span>${p}%</td><td class="dt-rate">${rt.length ? (dtSum(rt, r => r.rating) / rt.length).toFixed(1) : '-'}</td><td>${fmtDur(dtSum(g.rows, r => r.watchedMin))}</td></tr>`;
    }).join('')}</tbody></table></div>`;

    const rec = [], names = arr => arr.slice(0, 3).map(r => r.title).join(', ') + (arr.length > 3 ? ` +${arr.length - 3} more` : '');
    if (rated.length) {
        const hi = Math.max(...rated.map(r => r.rating)), lo = Math.min(...rated.map(r => r.rating)), mode = bins.indexOf(Math.max(...bins)) + 1;
        rec.push(['Highest rated', hi + '/10', names(rated.filter(r => r.rating === hi))], ['Lowest rated', lo + '/10', names(rated.filter(r => r.rating === lo))], ['Most common rating', mode + '/10', `${bins[mode - 1]} titles`]);
        const pa = groups.map(g => ({ name: g.name, rt: g.rows.filter(r => r.rating > 0) })).filter(g => g.rt.length >= 2).map(g => ({ name: g.name, avg: dtSum(g.rt, r => r.rating) / g.rt.length })).sort((a, b) => b.avg - a.avg);
        if (pa.length > 1) rec.push(['Best phase', pa[0].avg.toFixed(2) + '/10', pa[0].name], ['Lowest phase', pa[pa.length - 1].avg.toFixed(2) + '/10', pa[pa.length - 1].name]);
    }
    const mv = movies.filter(r => r.status === 'watched').sort((a, b) => b.total - a.total);
    if (mv.length) rec.push(['Longest movie watched', fmtDur(mv[0].total), mv[0].title], ['Shortest movie watched', fmtDur(mv[mv.length - 1].total), mv[mv.length - 1].title]);
    const sh = shows.filter(r => r.watchedMin > 0).sort((a, b) => b.watchedMin - a.watchedMin);
    if (sh.length) rec.push(['Most time on one show', fmtDur(sh[0].watchedMin), sh[0].title]);
    const dated = watched.filter(r => r.at).sort((a, b) => a.at - b.at);
    if (dated.length) {
        const byDay = {}, byMonth = {};
        dated.forEach(r => { const d = toDateInputValue(r.at); byDay[d] = (byDay[d] || 0) + 1; byMonth[d.slice(0, 7)] = (byMonth[d.slice(0, 7)] || 0) + 1; });
        const bd = Object.entries(byDay).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0], bm = Object.entries(byMonth).sort((a, b) => b[1] - a[1])[0];
        const idx = k => { const [y, m, d] = k.split('-').map(Number); return Date.UTC(y, m - 1, d) / 86400000; };
        const days = Object.keys(byDay).map(idx).sort((a, b) => a - b); let best = 1, run = 1;
        for (let i = 1; i < days.length; i++) { run = days[i] === days[i - 1] + 1 ? run + 1 : 1; best = Math.max(best, run); }
        const now = idx(toDateInputValue(Date.now())); let cur = 0, k = days.length - 1;
        if (days[k] >= now - 1) { cur = 1; while (k > 0 && days[k - 1] === days[k] - 1) { cur++; k--; } }
        rec.push(['First watched', dtDate(dated[0].at), dated[0].title], ['Most recent', dtDate(dated[dated.length - 1].at), dated[dated.length - 1].title],
            ['Busiest day', dtDate(new Date(bd[0] + 'T12:00:00').getTime()), `${bd[1]} title${bd[1] === 1 ? '' : 's'}`], ['Busiest month', dtMonthLabel(bm[0]), `${bm[1]} titles`],
            ['Longest streak', `${best} day${best === 1 ? '' : 's'}`, 'in a row with something watched'], ['Current streak', `${cur} day${cur === 1 ? '' : 's'}`, cur ? 'keep it going' : 'no title watched today or yesterday']);
    }
    const records = rec.length ? `<div class="dt-recs">${rec.map(([l, v, d]) => `<div class="dt-rec"><span>${l}</span><b>${escHtml(v)}</b><small>${escHtml(d)}</small></div>`).join('')}</div>` : dtEmpty('Records appear once you watch and rate a few titles.');
    // Hall of fame + Recently watched (they used to sit in the side column)
    const fame = [...rated].sort((a, b) => b.rating - a.rating || a.title.localeCompare(b.title)).slice(0, 10);
    const recent = watched.flatMap(r => watchEvents(r.item).map(e => ({ r, e }))).sort((a, b) => b.e.at - a.e.at).slice(0, 10);
    const fameHTML = fame.length ? `<ol class="dt-rank">${fame.map(r => `<li><i class="dt-dot" style="--pc:${r.color}"></i><span>${escHtml(r.title)}</span><b>${r.rating}/10</b></li>`).join('')}</ol>` : dtEmpty('Rate a few titles and your favourites show up here.');
    const recentHTML = recent.length ? `<ol class="dt-rank recent">${recent.map(({ r, e }) => `<li><i class="dt-dot" style="--pc:${r.color}"></i><span>${escHtml(e.label)}</span><b>${dtDate(e.at)}</b></li>`).join('')}</ol>` : dtEmpty('Tick a title and it shows up here with its date.');
    const pair = `<div class="dt-pair"><div><h3 class="dt-h">Hall of fame</h3>${fameHTML}</div><div><h3 class="dt-h">Recently watched</h3>${recentHTML}</div></div>`;
    return `<div class="kpis">${kpis}</div>${pair}<h3 class="dt-h">Rating spread</h3>${hist}<h3 class="dt-h">By phase</h3>${phaseTable}<h3 class="dt-h">Records</h3>${records}`;
}

function dtRatings(rows) {
    const rated = rows.filter(r => r.rating > 0).sort((a, b) => (DATA.rsort === 'high' ? b.rating - a.rating : a.rating - b.rating) || a.title.localeCompare(b.title));
    if (!rated.length) return dtEmpty('No ratings in this view yet.');
    const unrated = rows.filter(r => r.status === 'watched' && !r.rating).length;
    const note = `<p class="dt-note">${rated.length} rated · average ${(dtSum(rated, r => r.rating) / rated.length).toFixed(2)}/10${unrated ? ` · ${unrated} watched title${unrated === 1 ? '' : 's'} not rated yet` : ''}</p>`;
    return note + `<div class="dt-scroll"><table class="dt-table"><thead><tr><th>#</th><th>Title</th><th>Phase</th><th>Type</th><th>Rating</th><th>Watched on</th></tr></thead><tbody>${rated.map((r, i) =>
        `<tr><td class="dt-dim">${i + 1}</td>${dtTitleCell(r)}<td>${escHtml(r.phase)}</td><td>${r.isShow ? 'Show' : 'Movie'}</td>${dtRateCell(r)}<td>${r.at ? dtDate(r.at) : '<span class="dt-dim">No date</span>'}</td></tr>`).join('')}</tbody></table></div>`;
}

function dtHistory(rows) {
    const watched = rows.filter(r => r.status === 'watched'), dated = watched.filter(r => r.at).sort((a, b) => DATA.hsort === 'new' ? b.at - a.at : a.at - b.at);
    const undated = watched.filter(r => !r.at);
    if (!watched.length) return dtEmpty('Nothing watched in this view yet.');
    const counts = {}; dated.forEach(r => { const k = toDateInputValue(r.at).slice(0, 7); counts[k] = (counts[k] || 0) + 1; });
    const keys = Object.keys(counts).sort().slice(-18), max = Math.max(1, ...keys.map(k => counts[k]));
    const chart = keys.length ? `<h3 class="dt-h">Titles watched per month</h3><div class="dt-hist dt-hist-m">${keys.map(k => `<div class="dt-col"><em>${counts[k]}</em><i style="height:${Math.round(counts[k] / max * 110)}px"></i><u>${new Date(+k.slice(0, 4), +k.slice(5) - 1, 1).toLocaleDateString(undefined, { month: 'short' })}</u></div>`).join('')}</div>` : '';
    let html = chart, cur = '';
    const row = r => `<tr><td class="dt-when">${r.at ? dtDate(r.at) : 'No date'}</td>${dtTitleCell(r)}<td>${escHtml(r.phase)}</td>${dtRateCell(r)}</tr>`;
    const head = '<div class="dt-scroll"><table class="dt-table"><tbody>';
    let open = false;
    dated.forEach(r => {
        const k = toDateInputValue(r.at).slice(0, 7);
        if (k !== cur) { if (open) html += '</tbody></table></div>'; cur = k; html += `<h3 class="dt-h">${dtMonthLabel(k)} · ${counts[k]} title${counts[k] === 1 ? '' : 's'}</h3>` + head; open = true; }
        html += row(r);
    });
    if (open) html += '</tbody></table></div>';
    if (undated.length) html += `<h3 class="dt-h">No date saved · ${undated.length}</h3>` + head + undated.sort((a, b) => a.title.localeCompare(b.title)).map(row).join('') + '</tbody></table></div>';
    return html;
}

function dtTitles(rows) {
    const q = DATA.q.trim().toLowerCase(), col = DATA.tsort, dir = DATA.tdir, ord = { watched: 0, progress: 1, unwatched: 2 };
    const idx = {}; db.forEach((s, i) => idx[s.category] = i);
    let list = rows.filter(r => !q || r.title.toLowerCase().includes(q) || r.phase.toLowerCase().includes(q));
    const empties = { rating: r => !r.rating, date: r => !r.at };
    const cmps = { title: (a, b) => a.title.localeCompare(b.title), phase: (a, b) => idx[a.cat] - idx[b.cat] || a.title.localeCompare(b.title), type: (a, b) => (a.isShow - b.isShow) || a.title.localeCompare(b.title),
        length: (a, b) => a.total - b.total, rating: (a, b) => a.rating - b.rating, status: (a, b) => ord[a.status] - ord[b.status] || a.title.localeCompare(b.title), date: (a, b) => a.at - b.at };
    list.sort((a, b) => { const e = empties[col]; if (e) { if (e(a) && e(b)) return 0; if (e(a)) return 1; if (e(b)) return -1; } return cmps[col](a, b) * dir; });
    if (!list.length) return dtEmpty('No titles match your search.');
    const th = (k, l) => `<th class="sortable" aria-sort="${col === k ? (dir === 1 ? 'ascending' : 'descending') : 'none'}" onclick="dataSort('${k}')">${l}</th>`;
    return `<div class="dt-scroll"><table class="dt-table"><thead><tr>${th('title', 'Title')}${th('phase', 'Phase')}${th('type', 'Type')}${th('length', 'Length')}${th('rating', 'Rating')}${th('status', 'Status')}${th('date', 'Watched on')}</tr></thead><tbody>${list.map(r =>
        `<tr>${dtTitleCell(r)}<td>${escHtml(r.phase)}</td><td>${r.isShow ? 'Show' : 'Movie'}</td><td>${fmtDur(r.total)}${r.isShow ? `<span class="dt-dim"> · ${r.eps} eps</span>` : ''}</td>${dtRateCell(r)}<td>${dtStatus(r.status)}${r.isShow && r.status !== 'unwatched' ? `<span class="dt-dim"> ${r.epsW}/${r.eps}</span>` : ''}</td><td>${r.at ? dtDate(r.at) : '<span class="dt-dim">-</span>'}</td></tr>`).join('')}</tbody></table></div>`;
}

function dtHeatmap(rows) {
    const events = rows.flatMap(r => watchEvents(r.item).map(e => ({ ...e, title: e.label })));      // movies, each dated episode, rewatches
    if (!events.length) return dtEmpty('No dated watches in this view yet. Set a watch date on a title and it lights up here.');
    const byDay = {};
    events.forEach(e => { const k = toDateInputValue(e.at); (byDay[k] = byDay[k] || []).push(e); });
    const years = [...new Set(Object.keys(byDay).map(k => k.slice(0, 4)))];
    if (DATA.hm !== 'last' && !years.includes(DATA.hm)) DATA.hm = 'last';
    const today = new Date(); today.setHours(12, 0, 0, 0);
    let from, to;
    if (DATA.hm === 'last') { to = new Date(today); from = new Date(today); from.setDate(from.getDate() - 364); }
    else { from = new Date(+DATA.hm, 0, 1, 12); to = new Date(+DATA.hm, 11, 31, 12); }
    const first = new Date(from); first.setDate(first.getDate() - ((first.getDay() + 6) % 7));      // back up to a Monday
    const days = [];
    for (const d = new Date(first); d <= to || days.length % 7; d.setDate(d.getDate() + 1)) days.push({ date: new Date(d), inRange: d >= from && d <= to });
    const key = day => toDateInputValue(day.date.getTime()), cnt = day => day.inRange ? (byDay[key(day)] || []).length : 0;
    const max = Math.max(1, ...days.map(cnt)), weeks = days.length / 7;

    const cells = days.map(day => {
        if (!day.inRange) return '<i class="hm-c hm-x"></i>';
        const list = byDay[key(day)] || [], n = list.length, lv = n ? Math.min(4, Math.ceil(n / max * 4)) : 0;
        const tip = n ? `${dtDate(day.date.getTime())}: ${n} watch${n === 1 ? '' : 'es'} (${list.slice(0, 6).map(r => r.title).join(', ')}${n > 6 ? ', ...' : ''})` : `${dtDate(day.date.getTime())}: nothing watched`;
        return `<i class="hm-c hm-l${lv}" title="${escHtml(tip)}"></i>`;
    }).join('');
    let lastM = -1;
    const months = Array.from({ length: weeks }, (_, w) => {
        const wk = days.slice(w * 7, w * 7 + 7), ref = w === 0 ? (wk.find(x => x.inRange) || wk[0]) : wk.find(x => x.inRange && x.date.getDate() === 1);
        let label = '';
        if (ref && ref.date.getMonth() !== lastM) { label = ref.date.toLocaleDateString(undefined, { month: 'short' }); lastM = ref.date.getMonth(); }
        return `<span>${label}</span>`;
    }).join('');

    const inRange = days.filter(d => d.inRange), activeDays = inRange.filter(d => cnt(d) > 0), total = dtSum(inRange, cnt);
    let best = 0, run = 0; inRange.forEach(d => { run = cnt(d) > 0 ? run + 1 : 0; best = Math.max(best, run); });
    const busiest = inRange.reduce((b, d) => cnt(d) > cnt(b) ? d : b, inRange[0]);
    const wd = [0, 0, 0, 0, 0, 0, 0]; inRange.forEach(d => wd[(d.date.getDay() + 6) % 7] += cnt(d));
    const names = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], wmax = Math.max(1, ...wd), topDay = wd.indexOf(Math.max(...wd));
    const kpi = (l, v, sub) => `<div class="kpi"><span>${l}</span><b>${v}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
    const undated = watched.length - dated.length;
    return `<div class="kpis">${kpi('Active days', activeDays.length, `of ${inRange.length} days`)}${kpi('Titles watched', total)}
        ${kpi('Busiest day', cnt(busiest) ? dtDate(busiest.date.getTime()) : 'None', cnt(busiest) ? `${cnt(busiest)} title${cnt(busiest) === 1 ? '' : 's'}` : '')}
        ${kpi('Longest streak', `${best} day${best === 1 ? '' : 's'}`)}${kpi('Per active day', activeDays.length ? (total / activeDays.length).toFixed(1) : '0', 'titles on average')}
        ${kpi('Favorite weekday', total ? ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][topDay] : 'None', total ? `${wd[topDay]} titles` : '')}</div>
        <h3 class="dt-h">Calendar</h3>
        <div class="dt-scroll"><div class="hm">
            <div class="hm-days"><span></span><span>Mon</span><span></span><span>Wed</span><span></span><span>Fri</span><span></span></div>
            <div class="hm-main"><div class="hm-months">${months}</div><div class="hm-grid">${cells}</div></div>
        </div></div>
        <div class="hm-legend"><span>Less</span><i class="hm-c hm-l0"></i><i class="hm-c hm-l1"></i><i class="hm-c hm-l2"></i><i class="hm-c hm-l3"></i><i class="hm-c hm-l4"></i><span>More</span></div>
        <h3 class="dt-h">By weekday</h3>
        <div class="dt-hist">${wd.map((n, i) => `<div class="dt-col"><em>${n || ''}</em><i style="height:${Math.round(n / wmax * 110)}px"></i><u>${names[i]}</u></div>`).join('')}</div>
        ${undated ? `<p class="dt-note">${undated} watched title${undated === 1 ? ' has' : 's have'} no date saved, so ${undated === 1 ? "it isn't" : "they aren't"} on the calendar.</p>` : ''}`;
}

/* ==============================================================
   REVIEW JOURNAL
============================================================== */
function dtJournal(rows) {
    const withNote = rows.filter(r => r.note.trim());
    if (!withNote.length) return dtEmpty('No notes yet. Click the pencil on any title to write one, and it shows up here.');
    const q = DATA.jq.trim().toLowerCase();
    const list = withNote.filter(r => !q || r.note.toLowerCase().includes(q) || r.title.toLowerCase().includes(q));
    const srt = { new: (a, b) => (b.at || 0) - (a.at || 0) || a.title.localeCompare(b.title), high: (a, b) => b.rating - a.rating || a.title.localeCompare(b.title), az: (a, b) => a.title.localeCompare(b.title) };
    list.sort(srt[DATA.jsort]);
    if (!list.length) return dtEmpty('No notes match your search.');
    const noNote = rows.filter(r => r.status === 'watched' && !r.note.trim()).length;
    return `<p class="dt-note">${list.length} of ${withNote.length} note${withNote.length === 1 ? '' : 's'}${noNote ? ` · ${noNote} watched title${noNote === 1 ? ' has' : 's have'} no note yet` : ''}</p>` + list.map(r => `
        <article class="jr">
            <header><div><b><i class="dt-dot" style="--pc:${r.color}"></i>${escHtml(r.title)}</b><span class="jr-meta">${escHtml(r.phase)} · ${r.isShow ? 'Show' : 'Movie'}</span></div>
                <div class="jr-right">${r.rating ? `<span class="dt-rate">${r.rating}/10</span>` : '<span class="dt-dim">Not rated</span>'}<span class="dt-dim">${r.at ? dtDate(r.at) : 'No date'}</span></div></header>
            <p>${escHtml(r.note)}</p>
            <footer><button type="button" class="ro-link" onclick="journalOpen('${r.item.id}')">Open in list</button></footer>
        </article>`).join('');
}

function journalOpen(id) {
    closeModal(null, 'data-modal', true);
    jumpToItem(id);
    setTimeout(() => {
        const w = document.querySelector(`.item-wrapper[data-id="${id}"]`); if (!w) return;
        const nb = w.querySelector('.note-box'), icon = w.querySelector('.note-icon');
        if (nb && icon && getComputedStyle(nb).display === 'none') icon.click();
    }, 450);
}

function dataExportCSV() {
    bumpStat('exports');
    const esc = v => { v = String(v == null ? '' : v); return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    const head = ['Title', 'Phase', 'Type', 'Status', 'Rating (1-10)', 'Length (min)', 'Episodes watched', 'Episodes total', 'Watched on', 'Post-credit scenes', 'Doomsday prep', 'Chronological order', 'Notes'];
    const st = { watched: 'Watched', progress: 'In progress', unwatched: 'Not watched' };
    const lines = dataRows().map(r => [r.full, shortPhaseName(r.cat), r.isShow ? 'Show' : 'Movie', st[r.status], r.rating || '', Math.round(r.total), r.isShow ? r.epsW : '', r.isShow ? r.eps : '', r.at ? toDateInputValue(r.at) : '', r.item.pc || 0, r.item.dd ? 'Yes' : '', r.item.c !== undefined ? r.item.c : '', r.note].map(esc).join(','));
    const blob = new Blob(['\ufeff' + [head.map(esc).join(','), ...lines].join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'marvel_tracker_data.csv';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/* Coming soon (tab): every upcoming title with its date, a reminder bell and a calendar button */
function dtSoon() {
    const list = upcomingList();
    if (!list.length) return dtEmpty('Nothing announced right now.');
    return `<p class="dt-note">Tap the bell and the tracker reminds you when you open it on release day. The calendar button adds a reminder to your own calendar, which works even when the tracker is closed.</p><ul class="soon-list" id="soon-list">${soonItemsHTML(list)}</ul>`;
}
