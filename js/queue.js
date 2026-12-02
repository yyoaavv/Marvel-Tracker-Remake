/* queue.js: Watch next queue. */

/* ==============================================================
   WATCH NEXT QUEUE: pin titles, drag them into order. "Up next" follows the queue first.
   Stored inside userData (userData.__queue), so backups, imports and the sandbox include it.
============================================================== */
function getQueue() { if (!Array.isArray(userData.__queue)) userData.__queue = []; return userData.__queue; }

function queueIndex(id) { return getQueue().findIndex(x => String(x) === String(id)); }

function queueHas(id) { return queueIndex(id) >= 0; }

function pruneQueue() {
    const q = getQueue(), keep = q.filter(id => { const it = itemById(id); return it && !it.upcoming && userData[it.id]; });
    if (keep.length !== q.length) { userData.__queue = keep; persist(); }
}

function unqueueItem(id) {
    const q = getQueue(), i = queueIndex(id);
    if (i >= 0) { q.splice(i, 1); persist(); }
}

function queueChanged() { persist(); updateUpNext(); renderQueue(); refreshQueueIcons(); if (document.getElementById('phase-grid')) markPhaseCards(); }

function toggleQueue(id) {
    const it = itemById(id); if (!it) return;
    const q = getQueue(), i = queueIndex(id);
    if (i >= 0) q.splice(i, 1); else q.push(it.id);
    queueChanged();
    if (i < 0) bumpStat('queued');
}

function queueMove(id, dir) {
    const q = getQueue(), i = queueIndex(id), j = i + dir;
    if (i < 0 || j < 0 || j >= q.length) return;
    [q[i], q[j]] = [q[j], q[i]]; queueChanged();
}

function queueClear() { if (getQueue().length && confirm('Clear your whole Watch next queue?')) { userData.__queue = []; queueChanged(); } }

let _qDrag = null;

function queueDragStart(e, id) { _qDrag = String(id); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', _qDrag); } catch (x) {} e.currentTarget.classList.add('dragging'); }

function queueDragOver(e) {
    if (_qDrag === null) return; e.preventDefault();
    const li = e.currentTarget, r = li.getBoundingClientRect(), after = e.clientY > r.top + r.height / 2;
    li.classList.toggle('drop-after', after); li.classList.toggle('drop-before', !after);
}

function queueDragLeave(e) { e.currentTarget.classList.remove('drop-before', 'drop-after'); }

function queueDrop(e, id) {
    e.preventDefault();
    const r = e.currentTarget.getBoundingClientRect(), after = e.clientY > r.top + r.height / 2;
    const q = getQueue(), from = queueIndex(_qDrag); _qDrag = null;
    if (from < 0 || String(q[from]) === String(id)) { renderQueue(); return; }
    const [m] = q.splice(from, 1); let to = queueIndex(id); if (to < 0) to = q.length;
    q.splice(after ? to + 1 : to, 0, m); queueChanged();
}

function queueDragEnd() { _qDrag = null; renderQueue(); }

function queueLen(it) { const u = userData[it.id] || {}, t = u.exactRuntime || it.r || 0; return it.episodes ? `${it.episodes} eps` : fmtDur(t); }

function renderQueue() {
    const list = document.getElementById('queue-list'); if (!list) return;
    const q = getQueue();
    document.getElementById('queue-empty').style.display = q.length ? 'none' : '';
    document.getElementById('queue-clear').style.display = q.length ? '' : 'none';
    list.innerHTML = q.map((id, i) => {
        const it = itemById(id); if (!it) return '';
        const clean = escHtml(it.title.replace(/\s\(\d{4}\)/, ''));
        return `<li class="q-item" draggable="true" ondragstart="queueDragStart(event,'${it.id}')" ondragover="queueDragOver(event)" ondragleave="queueDragLeave(event)" ondrop="queueDrop(event,'${it.id}')" ondragend="queueDragEnd()">
            <span class="q-grip" title="Drag to reorder">${ic('grip')}</span>
            <span class="q-n">${i + 1}</span>
            <button type="button" class="q-title" title="Jump to ${clean}" onclick="jumpToItem('${it.id}')"><span class="q-name">${titleHTML(it)}</span><small>${escHtml(shortPhaseName(it.category))} · ${queueLen(it)}</small></button>
            <button type="button" class="q-btn" title="Move up" ${i === 0 ? 'disabled' : ''} onclick="queueMove('${it.id}',-1)">${ic('arrowUp')}</button>
            <button type="button" class="q-btn" title="Remove from queue" onclick="toggleQueue('${it.id}')">${ic('x')}</button>
        </li>`;
    }).join('');
}

function queueBtn(item) {
    if (item.upcoming) return '';
    const i = queueIndex(item.id);
    return `<button type="button" class="queue-icon ${i >= 0 ? 'active' : ''}" data-id="${item.id}" aria-pressed="${i >= 0}" title="${i >= 0 ? `In your queue (#${i + 1}). Click to remove` : 'Add to Watch next'}" aria-label="${i >= 0 ? 'Remove from Watch next' : 'Add to Watch next'}" onclick="toggleQueue('${item.id}')">${ic('bookmark')}</button>`;
}

function refreshQueueIcons() {
    document.querySelectorAll('.queue-icon').forEach(el => {
        const i = queueIndex(el.dataset.id);
        el.classList.toggle('active', i >= 0);
        el.title = i >= 0 ? `In your queue (#${i + 1}). Click to remove` : 'Add to Watch next';
        el.setAttribute('aria-pressed', i >= 0); el.setAttribute('aria-label', i >= 0 ? 'Remove from Watch next' : 'Add to Watch next');
    });
}

new MutationObserver(muts => muts.forEach(({ target: m }) => {
    if (!m.classList || !m.classList.contains('modal') || m.classList.contains('page-view')) return;
    const open = m.style.display && m.style.display !== 'none';
    if (open && !_dlgReturn.has(m)) {
        _dlgReturn.set(m, document.activeElement);
        setTimeout(() => { const f = dialogFocusables(m); const first = f.find(el => !el.classList.contains('close-btn')) || f[0]; if (first && !m.contains(document.activeElement)) first.focus({ preventScroll: true }); }, 30);
    } else if (!open && _dlgReturn.has(m)) {
        const back = _dlgReturn.get(m); _dlgReturn.delete(m);
        if (back && document.contains(back) && typeof back.focus === 'function') back.focus({ preventScroll: true });
    }
})).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['style'] });

document.addEventListener('keydown', e => {
    const m = topDialog(); if (!m) return;
    if (e.key === 'Escape') { e.stopImmediatePropagation(); if (m.id === 'sync-modal') cancelIncomingSync(); else closeModal(null, m.id, true); return; }
    if (e.key !== 'Tab') return;
    const f = dialogFocusables(m); if (!f.length) return;
    const i = f.indexOf(document.activeElement);
    if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
}, true);
