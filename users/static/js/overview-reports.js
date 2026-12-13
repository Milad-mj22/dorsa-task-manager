(() => {
    const controls = document.querySelector('[data-report-controls]');
    const result = document.querySelector('[data-report-result]');
    const status = document.querySelector('[data-report-status]');
    if (!window.jQuery) return;

    let pending;
    controls.addEventListener('click', (event) => {
        const link = event.target.closest('a');
        if (!link || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        pending?.abort();
        status.hidden = false;
        status.textContent = 'در حال بارگذاری گزارش…';
        result.setAttribute('aria-busy', 'true');
        pending = window.jQuery.get(link.href).done((report) => {
            window.jQuery(result).empty().append(report);
            controls.querySelector('[aria-current]')?.removeAttribute('aria-current');
            link.setAttribute('aria-current', 'true');
            status.textContent = `${link.textContent.trim()} بارگذاری شد.`;
            status.classList.add('overview-screen-reader');
        }).fail((_response, reason) => {
            if (reason !== 'abort') status.textContent = 'گزارش بارگذاری نشد. دوباره تلاش کنید.';
        }).always(() => result.removeAttribute('aria-busy'));
        status.classList.remove('overview-screen-reader');
    });
})();
