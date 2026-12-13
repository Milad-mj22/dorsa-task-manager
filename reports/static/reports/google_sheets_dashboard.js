(() => {
    const dashboard = document.getElementById('sheets-dashboard');
    const dataElement = document.getElementById('chart-data');
    if (!dashboard || !dataElement) return;

    const data = JSON.parse(dataElement.textContent);
    const numbers = new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 2 });
    const hoursLabel = (hours) => `${numbers.format(hours)} ساعت`;
    const dialog = document.getElementById('projectDetailModal');
    const dialogTitle = document.getElementById('projectModalTitle');
    const dialogBody = document.getElementById('projectModalBody');

    function initializeDateFields() {
        if (!window.jQuery?.fn.persianDatepicker) return;
        window.jQuery('#start_date, #end_date').each(function () {
            window.jQuery(this).persianDatepicker({
                calendarType: 'persian',
                format: 'YYYY/MM/DD',
                initialValue: false,
                initialValueType: 'persian',
                autoClose: true,
                calendar: { persian: { leapYearMode: 'astronomical' } },
            });
        });
    }

    function makeElement(tag, text, className) {
        const element = document.createElement(tag);
        if (className) element.className = className;
        if (text) element.textContent = text;
        return element;
    }

    function renderContributor(project, user) {
        const tasks = data.user_task_details[`${project}||${user.name}`] ?? [];
        const details = makeElement('details', '', 'sheets-contributor');
        const summary = makeElement('summary');
        summary.append(makeElement('bdi', user.name), ' ', makeElement('span', `· ${hoursLabel(user.hours)}`));
        details.append(summary);
        if (tasks.length === 0) {
            details.append(makeElement('p', 'جزئیات تسکی برای این فرد در شیت موجود نیست.'));
            return details;
        }

        const list = makeElement('ul', '', 'sheets-task-list');
        for (const task of tasks) {
            const item = makeElement('li');
            item.append(makeElement('strong', task.wbs || 'بدون عنوان'), ` · ${hoursLabel(task.hours)}`);
            if (task.description && task.description !== 'بدون توضیح') item.append(makeElement('p', task.description));
            if (task.result && task.result !== 'بدون نتیجه') item.append(makeElement('p', `خروجی ${task.result}`));
            if (task.obstacle && task.obstacle !== 'بدون مانع') item.append(makeElement('p', `مانع ${task.obstacle}`));
            list.append(item);
        }
        details.append(list);
        return details;
    }

    function showProject(project) {
        const projectData = Object.hasOwn(data.project_user_details, project) ? data.project_user_details[project] : null;
        dialogTitle.textContent = project;
        if (projectData?.users.length) {
            const contributors = [...projectData.users].sort((a, b) => b.hours - a.hours);
            dialogBody.replaceChildren(
                makeElement('p', `${hoursLabel(projectData.total_hours)} · ${numbers.format(contributors.length)} نفر`, 'sheets-dialog__total'),
                ...contributors.map(user => renderContributor(project, user)),
            );
        } else {
            dialogBody.replaceChildren(makeElement('p', 'جزئیات افراد برای این پروژه در شیت موجود نیست.'));
        }
        if (!dialog.open) dialog.showModal();
    }

    dashboard.addEventListener('click', (event) => {
        const button = event.target.closest('[data-sheet-project]');
        if (button) showProject(button.dataset.sheetProject);
    });
    dialog.addEventListener('click', (event) => {
        if (event.target === dialog) dialog.close();
    });

    function mountChart(id, config) {
        const canvas = document.getElementById(id);
        if (!canvas || !window.Chart) return null;
        canvas.parentElement.hidden = false;
        return new window.Chart(canvas, config);
    }

    function renderTrend(series, fontFamily, labelColor) {
        const trend = data.daily_trend;
        const view = document.getElementById('sheets-trend-view');
        if (!view || !trend.length) return;

        const kind = document.getElementById('sheets-trend-kind');
        const mode = document.getElementById('sheets-trend-mode');
        const average = document.getElementById('sheets-trend-average');
        const zoomIn = document.getElementById('sheets-trend-zoom-in');
        const zoomOut = document.getElementById('sheets-trend-zoom-out');
        const previous = document.getElementById('sheets-trend-prev');
        const next = document.getElementById('sheets-trend-next');
        const reset = document.getElementById('sheets-trend-reset');
        const range = document.getElementById('sheets-trend-range');
        const expand = document.getElementById('sheets-trend-expand');
        const trendDialog = document.getElementById('sheets-trend-dialog');
        const trendDialogBody = document.getElementById('sheets-trend-dialog-body');
        const home = view.parentElement;
        const dailyValues = document.getElementById('sheets-daily-values');

        let start = 0;
        let size = trend.length;
        let totalCents = 0;
        const cumulativeHours = trend.map(day => {
            totalCents += Math.round(Number(day.hours) * 100);
            return totalCents / 100;
        });
        average.checked = trend.length > 7;

        function visibleData() {
            const end = start + size;
            const days = trend.slice(start, end);
            const cumulative = mode.value === 'cumulative';
            const bar = kind.value === 'bar';
            const datasets = [{
                type: bar ? 'bar' : 'line',
                label: cumulative ? 'ساعات تجمعی از ابتدای گزارش' : 'ساعات ثبت‌شده',
                data: cumulative ? cumulativeHours.slice(start, end) : days.map(day => day.hours),
                borderColor: series(0),
                backgroundColor: bar ? series(0) : '#6446c720',
                fill: kind.value === 'area',
                borderWidth: 2,
                borderRadius: 4,
                tension: .25,
                pointRadius: days.length > 40 ? 0 : 2,
                pointHoverRadius: 4,
            }];
            if (!cumulative && average.checked) {
                datasets.push({
                    type: 'line',
                    label: 'میانگین ۷ روزِ دارای ثبت',
                    data: days.map(day => day.ma7),
                    borderColor: series(1),
                    borderWidth: 2,
                    borderDash: [4, 3],
                    pointRadius: 0,
                    tension: .25,
                    order: -1,
                });
            }
            return { labels: days.map(day => day.date_label), datasets };
        }

        view.hidden = false;
        const chart = mountChart('chart-daily-trend', {
            type: 'line',
            data: visibleData(),
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: { intersect: false, mode: 'index' },
                scales: {
                    x: { grid: { display: false }, ticks: { maxTicksLimit: 7, color: labelColor, font: { family: fontFamily } } },
                    y: { beginAtZero: true, ticks: { color: labelColor, callback: value => numbers.format(value), font: { family: fontFamily } } },
                },
                plugins: {
                    legend: { position: 'bottom', rtl: true, onClick: null, labels: { color: labelColor, usePointStyle: true, font: { family: fontFamily } } },
                    tooltip: { rtl: true, titleFont: { family: fontFamily }, bodyFont: { family: fontFamily }, callbacks: { label: item => `${item.dataset.label} · ${hoursLabel(item.parsed.y)}` } },
                },
            },
        });
        if (!chart) {
            view.hidden = true;
            return;
        }
        dailyValues.open = false;
        expand.hidden = false;

        function syncControls() {
            const end = start + size;
            const first = trend[start].date_label;
            const last = trend[end - 1].date_label;
            range.textContent = first === last ? first : `${first} تا ${last}`;
            zoomIn.disabled = size <= 1;
            zoomOut.disabled = reset.disabled = size === trend.length;
            previous.disabled = start === 0;
            next.disabled = end === trend.length;
            average.disabled = mode.value === 'cumulative' || trend.length < 2;
        }

        function updateChart() {
            const visible = visibleData();
            chart.data.labels = visible.labels;
            chart.data.datasets = visible.datasets;
            chart.options.scales.x.offset = kind.value === 'bar';
            chart.canvas.setAttribute('aria-label', visible.datasets[0].label);
            chart.update('none');
            syncControls();
        }

        function showRange(first, length) {
            size = Math.min(trend.length, length);
            start = Math.max(0, Math.min(first, trend.length - size));
            updateChart();
        }

        function zoom(length) {
            showRange(start + Math.floor((size - length) / 2), length);
        }

        [kind, mode, average].forEach(field => field.addEventListener('change', updateChart));
        zoomIn.addEventListener('click', () => zoom(Math.ceil(size / 2)));
        zoomOut.addEventListener('click', () => zoom(size * 2));
        previous.addEventListener('click', () => showRange(start - Math.ceil(size / 2), size));
        next.addEventListener('click', () => showRange(start + Math.ceil(size / 2), size));
        reset.addEventListener('click', () => showRange(0, trend.length));
        expand.addEventListener('click', () => {
            if (trendDialog.open) return;
            trendDialogBody.append(view);
            trendDialog.showModal();
            requestAnimationFrame(() => chart.resize());
        });
        trendDialog.addEventListener('close', () => {
            home.insertBefore(view, dailyValues);
            expand.focus();
            requestAnimationFrame(() => chart.resize());
        });
        syncControls();
    }

    function renderCharts() {
        if (!window.Chart) return;
        const style = getComputedStyle(dashboard);
        const series = (index) => style.getPropertyValue(`--sheet-series-${index + 1}`).trim();
        const fontFamily = style.fontFamily;
        const labelColor = style.getPropertyValue('--sheet-muted').trim();

        renderTrend(series, fontFamily, labelColor);
        const distribution = data.distribution;
        if (distribution.length) mountChart('chart-distribution', {
            type: 'doughnut',
            data: {
                labels: distribution.map(project => project.name),
                datasets: [{ data: distribution.map(project => project.hours), backgroundColor: distribution.map((_, index) => series(index)), borderWidth: 2, borderColor: '#fff', hoverOffset: 3 }],
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: '67%',
                onClick: (_event, elements) => {
                    const project = distribution[elements[0]?.index];
                    if (project && !project.is_aggregate) showProject(project.name);
                },
                plugins: {
                    legend: { display: false },
                    tooltip: { rtl: true, titleFont: { family: fontFamily }, bodyFont: { family: fontFamily }, callbacks: { label: item => `${item.label} · ${hoursLabel(item.parsed)}` } },
                },
            },
        });
    }

    initializeDateFields();
    renderCharts();
})();
