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
        if (!canvas || !window.Chart) return false;
        canvas.parentElement.hidden = false;
        new window.Chart(canvas, config);
        return true;
    }

    function renderCharts() {
        if (!window.Chart) return;
        const style = getComputedStyle(dashboard);
        const series = (index) => style.getPropertyValue(`--sheet-series-${index + 1}`).trim();
        const fontFamily = style.fontFamily;
        const labelColor = style.getPropertyValue('--sheet-muted').trim();

        const trend = data.daily_trend;
        if (trend.length && mountChart('chart-daily-trend', {
            type: 'line',
            data: {
                labels: trend.map(day => day.date_label),
                datasets: [
                    {
                        label: 'ساعات ثبت‌شده',
                        data: trend.map(day => day.hours),
                        borderColor: series(0),
                        backgroundColor: '#6446c720',
                        fill: true,
                        borderWidth: 2,
                        tension: .25,
                        pointRadius: trend.length > 40 ? 0 : 2,
                        pointHoverRadius: 4,
                    },
                    {
                        label: 'میانگین متحرک ۷ روزه',
                        data: trend.map(day => day.ma7),
                        borderColor: series(1),
                        borderWidth: 2,
                        borderDash: [4, 3],
                        pointRadius: 0,
                        tension: .25,
                        hidden: trend.length <= 7,
                    },
                ],
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: { intersect: false, mode: 'index' },
                scales: {
                    x: { grid: { display: false }, ticks: { maxTicksLimit: 7, color: labelColor, font: { family: fontFamily } } },
                    y: { beginAtZero: true, ticks: { color: labelColor, callback: value => numbers.format(value), font: { family: fontFamily } } },
                },
                plugins: {
                    legend: { position: 'bottom', rtl: true, labels: { color: labelColor, usePointStyle: true, font: { family: fontFamily } } },
                    tooltip: { rtl: true, titleFont: { family: fontFamily }, bodyFont: { family: fontFamily }, callbacks: { label: item => `${item.dataset.label} · ${hoursLabel(item.parsed.y)}` } },
                },
            },
        })) {
            document.getElementById('sheets-daily-values').open = false;
        }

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
