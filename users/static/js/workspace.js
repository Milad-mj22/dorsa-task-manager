(() => {
    const sidebar = document.getElementById('workspace-sidebar');
    if (!sidebar) return;

    const toggle = document.getElementById('workspace-menu-toggle');
    const backdrop = document.querySelector('.workspace-backdrop');
    const stage = document.querySelector('.workspace-stage');
    const closeButton = sidebar.querySelector('[data-close-navigation]');
    const mobile = window.matchMedia('(max-width: 62rem)');

    function setOpen(open, restoreFocus = false) {
        const wasOpen = sidebar.classList.contains('is-open');
        sidebar.classList.toggle('is-open', open);
        sidebar.inert = mobile.matches && !open;
        stage.inert = open;
        backdrop.hidden = !open;
        toggle.setAttribute('aria-expanded', String(open));
        if (open) {
            sidebar.setAttribute('role', 'dialog');
            sidebar.setAttribute('aria-modal', 'true');
            requestAnimationFrame(() => {
                if (sidebar.classList.contains('is-open')) closeButton.focus();
            });
        } else {
            sidebar.removeAttribute('role');
            sidebar.removeAttribute('aria-modal');
            if (restoreFocus && wasOpen && mobile.matches) toggle.focus();
        }
    }

    toggle.addEventListener('click', () => setOpen(true));
    closeButton.addEventListener('click', () => setOpen(false, true));
    backdrop.addEventListener('click', () => setOpen(false, true));
    mobile.addEventListener('change', () => setOpen(false));
    document.addEventListener('keydown', (event) => {
        if (!sidebar.classList.contains('is-open')) return;
        if (event.key === 'Escape') {
            event.preventDefault();
            setOpen(false, true);
        }
        if (event.key !== 'Tab') return;
        const links = [...sidebar.querySelectorAll('a[href], summary, button')]
            .filter((element) => element.getClientRects().length > 0);
        const first = links[0];
        const last = links[links.length - 1];
        if (!sidebar.contains(document.activeElement)) {
            event.preventDefault();
            closeButton.focus();
        } else if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
        }
    });
    setOpen(false);
})();
