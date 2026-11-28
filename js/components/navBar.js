const ITEMS = [
  { route: 'today', label: 'Today' },
  { route: 'schedule', label: 'Schedule' },
  { route: 'exercises', label: 'Manage' },
];

export function renderNavBar(activeRoute) {
  return ITEMS.map((item) => {
    const isActive = item.route === activeRoute;
    return `
    <a href="#/${item.route}" class="nav-item${isActive ? ' active' : ''}"${
      isActive ? ' aria-current="page"' : ''
    }>${item.label}</a>`;
  }).join('');
}
