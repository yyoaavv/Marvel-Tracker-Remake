/* wheel.js: Spin the wheel. */

function handleRandomizerSelect(title) {
    closeModal(null, 'random-modal', true);
    document.getElementById('search-input').value = '';
    setFilter('all');

    const el = document.querySelector(`.item-wrapper[data-full-title="${title.replace(/"/g, '\\"')}"]`);
    if (el) {
        revealPhaseOf(el);
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        const origBg = el.style.backgroundColor;
        el.style.backgroundColor = 'color-mix(in srgb, var(--accent) 18%, transparent)';
        el.style.transition = 'background-color 0.5s ease';
        setTimeout(() => el.style.backgroundColor = origBg, 1500);
    }
    openInfo(title);
}

/* ==============================================================
   RANDOMIZER: a real spinning wheel
============================================================== */
const RAND = { format: 'all', phases: null, maxLen: 255, unwatched: true, dd: false, slices: 8, wheel: [], angle: 0, spinning: false, winner: null, raf: 0 };

const RAND_NONCANON = ["Multiverse Legacy & Standalones", "Marvel Animated Legacy"];

const RAND_LABELS = { "Marvel One-Shots": "One-Shots", "The Defenders Saga": "Defenders", "Fox's X-Men Universe": "Fox X-Men", "Fox's Fantastic Four": "Fantastic Four", "Sony's Spider-Man Legacy": "Sony Spider-Man", "Legacy Marvel Television": "Legacy TV", "Multiverse Legacy & Standalones": "Standalones", "Marvel Animated Legacy": "Animated" };

function randLabel(cat) { const m = cat.match(/Phase (\d)/); return m ? 'Phase ' + m[1] : (RAND_LABELS[cat] || cat); }

function randFmtLen(m) { if (m >= 255) return 'Any'; const h = Math.floor(m / 60), mm = m % 60; return h ? (mm ? `${h}h ${mm}m` : `${h}h`) : `${mm}m`; }

function randItemLen(item) { const total = (userData[item.id] && userData[item.id].exactRuntime) || item.r || 0; return item.episodes ? total / item.episodes : total; }

function randPool() {
    return allDbItems.filter(item => {
        if (item.upcoming) return false;
        if (!RAND.phases.has(item.category)) return false;
        if (RAND.unwatched && userData[item.id].watched) return false;
        if (RAND.dd && !item.dd) return false;
        const isShow = !!item.episodes;
        if (RAND.format === 'movie' && isShow) return false;
        if (RAND.format === 'show' && !isShow) return false;
        if (RAND.maxLen < 255 && randItemLen(item) > RAND.maxLen) return false;
        return true;
    });
}

function randUI() {
    ['format', 'slices'].forEach(k => document.querySelectorAll('#rand-' + k + ' button').forEach(b => b.classList.toggle('on', b.dataset.val === String(RAND[k]))));
    document.querySelectorAll('#rand-phases .ro-chip').forEach(b => b.classList.toggle('on', RAND.phases.has(db[+b.dataset.i].category)));
    document.getElementById('rand-len').value = RAND.maxLen;
    document.getElementById('rand-len-val').innerText = randFmtLen(RAND.maxLen);
    document.getElementById('rand-unwatched').checked = RAND.unwatched;
    document.getElementById('rand-dd').checked = RAND.dd;
}

function randSet(key, val) { RAND[key] = val; randRefresh(true); }

function randLen(v) { RAND.maxLen = +v; randRefresh(true); }

function randPhase(i) { const cat = db[i].category; RAND.phases.has(cat) ? RAND.phases.delete(cat) : RAND.phases.add(cat); randRefresh(true); }

function randPhases(all) { RAND.phases = new Set(all ? db.map(s => s.category) : []); randRefresh(true); }

function randRefresh(reshuffle) {
    if (RAND.spinning) return;
    const pool = randPool();
    if (reshuffle || RAND.wheel.length === 0) {
        for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
        RAND.wheel = pool.slice(0, RAND.slices);
        RAND.winner = null;
        document.getElementById('rand-result').innerHTML = '';
    }
    randUI();
    const total = randPool().length;
    document.getElementById('rand-count').innerText = total === 0 ? 'No titles match these options.' : `${total} title${total === 1 ? '' : 's'} match` + (total > RAND.slices ? `, ${RAND.slices} on the wheel` : '');
    wheelDraw();
}

function openRandomizer() {
    pageEnter('wheel');
    if (!RAND.phases) RAND.phases = new Set(db.filter(s => !RAND_NONCANON.includes(s.category) || showNonCanon).map(s => s.category));
    document.getElementById('rand-phases').innerHTML = db.map((s, i) => `<button type="button" class="ro-chip" style="--pc:${s.color}" data-i="${i}" onclick="randPhase(${i})"><i></i>${randLabel(s.category)}</button>`).join('');
    document.getElementById('random-modal').style.display = 'flex';
    RAND.wheel = [];
    randRefresh(true);
}

let _probe;

function cssColor(v) {
    if (!_probe) { _probe = document.createElement('span'); _probe.style.display = 'none'; document.body.appendChild(_probe); }
    _probe.style.color = v; return getComputedStyle(_probe).color;
}

function wheelDraw() {
    const cv = document.getElementById('wheel'); if (!cv) return;
    const size = cv.clientWidth || 320, dpr = window.devicePixelRatio || 1;
    if (cv.width !== Math.round(size * dpr)) { cv.width = cv.height = Math.round(size * dpr); }
    const ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, size, size);
    const bg = cssColor('var(--modal-bg)'), accent = cssColor('var(--accent)'), muted = cssColor('var(--text-3)');
    const C = size / 2, R = C - 6, n = RAND.wheel.length, TAU = Math.PI * 2;
    if (!n) {
        ctx.beginPath(); ctx.arc(C, C, R, 0, TAU); ctx.fillStyle = cssColor('var(--n-1)'); ctx.fill();
        ctx.lineWidth = 3; ctx.strokeStyle = accent; ctx.stroke();
        ctx.fillStyle = muted; ctx.font = `600 ${14 * Math.max(1, size / 340)}px Inter, system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('No titles match', C, C + 54 * Math.max(1, size / 340)); return;
    }
    const k = Math.max(1, size / 340), step = TAU / n, fs = (n > 10 ? 11 : 13) * k;
    RAND.wheel.forEach((item, i) => {
        const a0 = RAND.angle + i * step;
        ctx.beginPath(); ctx.moveTo(C, C); ctx.arc(C, C, R, a0, a0 + step); ctx.closePath();
        ctx.fillStyle = item.sectionColor; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = bg; ctx.stroke();
        const hex = item.sectionColor.replace('#', ''), v = parseInt(hex.length === 3 ? hex.replace(/./g, '$&$&') : hex, 16);
        const lum = (0.299 * (v >> 16) + 0.587 * ((v >> 8) & 255) + 0.114 * (v & 255)) / 255;
        ctx.save(); ctx.translate(C, C); ctx.rotate(a0 + step / 2);
        ctx.fillStyle = lum > 0.62 ? '#14141a' : '#ffffff'; ctx.font = `600 ${fs}px Inter, system-ui, sans-serif`; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
        let t = item.title.replace(/\s\(\d{4}\)/, ''); const maxW = R * 0.66;
        while (ctx.measureText(t).width > maxW && t.length > 3) t = t.slice(0, -2);
        if (t !== item.title.replace(/\s\(\d{4}\)/, '')) t = t.trim() + '…';
        ctx.fillText(t, R - 14 * k, 0); ctx.restore();
    });
    ctx.beginPath(); ctx.arc(C, C, R, 0, TAU); ctx.lineWidth = 4; ctx.strokeStyle = accent; ctx.stroke();
}

function spinWheel() {
    if (RAND.spinning) return;
    if (!RAND.wheel.length) { randRefresh(true); if (!RAND.wheel.length) return; }
    const n = RAND.wheel.length, TAU = Math.PI * 2, step = TAU / n, w = Math.floor(Math.random() * n);
    const target = -Math.PI / 2 - (w + 0.5) * step + (Math.random() - 0.5) * step * 0.7;
    const start = RAND.angle; let end = target + TAU * Math.ceil((start - target) / TAU) + TAU * (5 + Math.floor(Math.random() * 3));
    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dur = reduce ? 1200 : 5200, t0 = performance.now();
    RAND.spinning = true; RAND.winner = null;
    bumpStat('spins');
    document.getElementById('random-modal').classList.add('is-spinning');
    document.getElementById('rand-result').innerHTML = '';
    const frame = now => {
        const t = Math.min(1, (now - t0) / dur);
        RAND.angle = start + (end - start) * (1 - Math.pow(1 - t, 4));
        wheelDraw();
        if (t < 1) { RAND.raf = requestAnimationFrame(frame); return; }
        RAND.angle = ((end % TAU) + TAU) % TAU; RAND.spinning = false; RAND.winner = RAND.wheel[w];
        document.getElementById('random-modal').classList.remove('is-spinning');
        wheelDraw();
        const it = RAND.winner, len = it.episodes ? `${it.episodes} eps, about ${randFmtLen(Math.round(randItemLen(it)))} each` : randFmtLen(Math.round(randItemLen(it)));
        document.getElementById('rand-result').innerHTML = `<small>Tonight you're watching</small><b>${escHtml(it.title.replace(/\s\(\d{4}\)/, ''))}</b><span class="rr-meta">${escHtml(randLabel(it.category))} · ${len}</span><div class="rr-actions"><button type="button" class="rr-go" onclick="randView()">View it</button><button type="button" onclick="spinWheel()">Spin again</button></div>`;
        fireConfetti({ particleCount: 80, spread: 60, origin: { y: 0.6 } });
    };
    RAND.raf = requestAnimationFrame(frame);
}

function randView() { if (RAND.winner) handleRandomizerSelect(RAND.winner.title); }
