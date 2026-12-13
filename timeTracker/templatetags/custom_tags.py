from django import template
from jalali_date import date2jalali, datetime2jalali
from datetime import date, datetime



register = template.Library()

@register.filter
def get_item(dictionary, key):
    return dictionary.get(key) if hasattr(dictionary, 'get') else None




@register.filter
def filter_status(tasks, status):
    """فیلتر کردن تسک‌ها بر اساس وضعیت"""
    if not tasks:
        return []
    return [task for task in tasks if task.status == status]


@register.filter
def to_jalali(value):
    if isinstance(value, str):
        try:
            # تلاش برای تبدیل رشته به datetime
            value = datetime.strptime(value, '%Y-%m-%d')
        except ValueError:
            return ''  # اگر فرمت اشتباه بود، برگرد رشته خالی

    if isinstance(value, datetime):
        return datetime2jalali(value).strftime('%Y/%m/%d')
    if isinstance(value, date):
        return date2jalali(value).strftime('%Y/%m/%d')
    
    return ''


@register.filter
def as_widget(field, css_class_name):
    return field.as_widget(attrs={'class': css_class_name})
