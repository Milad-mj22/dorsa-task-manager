(() => {
    const panel = document.querySelector('[data-notifications]');
    const subscribe = panel.querySelector('[data-subscribe-button]');
    const test = panel.querySelector('[data-test-button]');
    const status = panel.querySelector('[data-notification-status]');

    function show(message) {
        status.textContent = message;
        status.hidden = false;
    }

    function applicationKey(key) {
        const padded = key + '='.repeat((4 - key.length % 4) % 4);
        return Uint8Array.from(atob(padded.replace(/-/g, '+').replace(/_/g, '/')), (value) => value.charCodeAt(0));
    }

    async function post(url, data) {
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-CSRFToken': panel.dataset.csrf },
            body: JSON.stringify(data),
        });
        if (!response.ok || response.redirected) throw new Error('Request failed');
    }

    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
        subscribe.disabled = true;
        test.disabled = true;
        show('مرورگر شما از اعلان پشتیبانی نمی‌کند.');
        return;
    }

    const worker = navigator.serviceWorker.register(panel.dataset.worker);
    async function updateSubscriptionLabel() {
        try {
            const registration = await worker;
            if (await registration.pushManager.getSubscription()) subscribe.textContent = 'اعلان فعال است';
        } catch {
            show('راه‌اندازی اعلان در این مرورگر ممکن نشد.');
        }
    }

    subscribe.addEventListener('click', async () => {
        subscribe.disabled = true;
        try {
            const permission = await Notification.requestPermission();
            if (permission !== 'granted') {
                show('مجوز اعلان داده نشد.');
                return;
            }
            const registration = await worker;
            const current = await registration.pushManager.getSubscription();
            const subscription = current || await registration.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: applicationKey(panel.dataset.key),
            });
            await post(panel.dataset.subscribe, subscription);
            subscribe.textContent = 'اعلان فعال است';
            show('اعلان با موفقیت فعال شد.');
        } catch {
            show('فعال‌سازی اعلان انجام نشد.');
        } finally {
            subscribe.disabled = false;
        }
    });

    test.addEventListener('click', async () => {
        test.disabled = true;
        try {
            await post(panel.dataset.test, { test: true });
            show('اعلان آزمایشی ارسال شد.');
        } catch {
            show('ارسال اعلان آزمایشی انجام نشد.');
        } finally {
            test.disabled = false;
        }
    });

    updateSubscriptionLabel();
})();
