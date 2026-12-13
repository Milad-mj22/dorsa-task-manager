import re
from datetime import timedelta
from urllib.parse import urlencode

import jdatetime
from django.utils.dateparse import parse_date


def jalali_date_label(value):
    return jdatetime.date.fromgregorian(date=value).strftime('%Y/%m/%d')


def parse_report_date(value, calendar):
    digits = str.maketrans('۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩', '01234567890123456789')
    value = value.strip().translate(digits)
    if calendar == 'jalali':
        parts = re.fullmatch(r'([0-9]{4})[/-]([0-9]{1,2})[/-]([0-9]{1,2})', value)
        if parts:
            return jdatetime.date(*map(int, parts.groups())).togregorian()
    else:
        parsed = parse_date(value)
        if parsed is not None:
            return parsed
    raise ValueError('Invalid report date')


def report_date_shortcuts(today, selected_range, units):
    yesterday = today - timedelta(days=1)
    month = jdatetime.date.fromgregorian(date=today)
    ranges = (
        ('امروز', today, today),
        ('دیروز', yesterday, yesterday),
        ('۷ روز گذشته', today - timedelta(days=7), yesterday),
        ('۳۰ روز گذشته', today - timedelta(days=30), yesterday),
        ('از ابتدای ماه شمسی', month.replace(day=1).togregorian(), today),
    )
    for label, start, end in ranges:
        yield {
            'label': label,
            'active': (start, end) == selected_range,
            'query': urlencode([
                ('date_calendar', 'jalali'),
                ('start_date', jalali_date_label(start)),
                ('end_date', jalali_date_label(end)),
                *(('units', unit) for unit in units),
            ]),
        }
