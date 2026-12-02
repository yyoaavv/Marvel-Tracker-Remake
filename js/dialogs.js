/* dialogs.js: Pop-up dialogs (keyboard + focus handling) and toast messages. */

/* ---------- Pop-up dialogs: keyboard friendly ----------
   When a pop-up opens, focus moves into it; Tab stays inside; Esc closes it; focus goes back where it was. */
const _dlgReturn = new Map();

function topDialog() {
    return [...document.querySelectorAll('.modal:not(.page-view)')].filter(m => getComputedStyle(m).display !== 'none').pop() || null;
}

function dialogFocusables(m) {
    return [...m.querySelectorAll('button, [href], input:not([type=file]), select, textarea, [tabindex]:not([tabindex="-1"])')].filter(el => !el.disabled && el.offsetParent !== null);
}

function closeModal(event, modalId, force = false) {
    if (force || event.target.id === modalId) {
        const modal = document.getElementById(modalId);
        modal.style.display = "none";
        if (modalId === 'info-modal') {
            document.getElementById('modal-text').innerHTML = 'Loading...';
            document.getElementById('modal-img').innerHTML = '';
        }
        if ((modalId === 'random-modal' && curPage === 'wheel') || (modalId === 'data-modal' && curPage === 'data')) leavePage();
    }
}

function toastMsg(title, sub, icon) {
    const box = document.getElementById('toasts'); if (!box) return;
    const el = document.createElement('div'); el.className = 'toast';
    el.innerHTML = `<span class="ach-ico">${ic(icon)}</span><div><small>${escHtml(sub)}</small><b>${escHtml(title)}</b></div>`;
    el.onclick = () => el.remove();
    box.appendChild(el); setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 320); }, 3800);
}
