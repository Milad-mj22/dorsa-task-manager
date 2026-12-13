from Constatns import Constants


def matches_navigation_path(url, path):
    target = url.split('#', 1)[0].split('?', 1)[0]
    return target.startswith('/') and not target.startswith('//') and target.rstrip('/') == path.rstrip('/')


def menu_items_processor(request):
    context = {
        'SITE_LOGO': Constants.LOGO_PATH,
        'SITE_NAME': Constants.NAME,
        'PWA_DESCRIPTION': Constants.PWA_DESCRIPTION,
        'TOPBAR_COLOR_START': Constants.TOPBAR_COLOR_START,
        'TOPBAR_COLOR_END': Constants.TOPBAR_COLOR_END,
        'menu_items': [],
        'navigation_items': [],
    }
    user = getattr(request, 'user', None)
    profile = getattr(user, 'profile', None) if user and user.is_authenticated else None
    job = getattr(profile, 'job_position', None)
    if job is None:
        return context

    items = list(job.items.filter(show=True).order_by('order', 'pk').prefetch_related('submenus'))
    for item in items:
        item.navigation_children = list(item.submenus.all())
        item.navigation_current = matches_navigation_path(item.url, request.path)
        for child in item.navigation_children:
            child.navigation_current = matches_navigation_path(child.url, request.path)
        item.navigation_open = item.navigation_current or any(
            child.navigation_current for child in item.navigation_children
        )
    context['menu_items'] = items
    context['navigation_items'] = items
    return context
