from datetime import timedelta
from decimal import Decimal

import jdatetime
from django.core.paginator import Paginator
from django.db.models import Count, Q, Sum
from django.db.models.functions import TruncDate
from django.utils import timezone

from timeTracker.models import Task, TimeEntry


def personal_overview(user, *, task_page=None, time_page=None):
    tasks = Task.objects.filter(assigned_to=user, is_delete=False)
    counts = tasks.aggregate(
        total=Count('pk'),
        todo=Count('pk', filter=Q(status='todo')),
        doing=Count('pk', filter=Q(status='doing')),
        done=Count('pk', filter=Q(status='done')),
    )
    entries = TimeEntry.objects.filter(user=user)
    total_hours = entries.aggregate(total=Sum('hours_spent', default=Decimal(0)))['total']

    now = timezone.now()
    if timezone.is_aware(now):
        now = timezone.localtime(now)
    today = now.date()
    first_day = now.replace(hour=0, minute=0, second=0, microsecond=0) - timedelta(days=6)
    daily_hours = dict(
        entries.filter(datetime__range=(first_day, now))
        .values(day=TruncDate('datetime')).annotate(total=Sum('hours_spent'))
        .values_list('day', 'total')
    )
    peak = max(Decimal('0.01'), max(daily_hours.values(), default=Decimal(0)))
    week = []
    for offset in range(7):
        day = first_day.date() + timedelta(days=offset)
        hours = daily_hours.get(day, Decimal(0))
        week.append({
            'label': jdatetime.date.fromgregorian(date=day).strftime('%m/%d'),
            'date': day,
            'hours': hours,
            'percent': max(0, round(100 * hours / peak)),
        })

    task_history = tasks.select_related('story__project').annotate(
        personal_hours=Sum('timeentry__hours_spent', filter=Q(timeentry__user=user), default=Decimal(0)),
    ).order_by('-created_at', '-pk')
    time_history = entries.select_related('task__story__project').order_by('-datetime', '-pk')

    return {
        'counts': counts,
        'total_hours': total_hours,
        'weekly_hours': sum(daily_hours.values(), Decimal(0)),
        'has_weekly_entries': bool(daily_hours),
        'week': week,
        'today_label': jdatetime.date.fromgregorian(date=today).strftime('%Y/%m/%d'),
        'tasks': Paginator(task_history, 10).get_page(task_page),
        'entries': Paginator(time_history, 10).get_page(time_page),
    }
