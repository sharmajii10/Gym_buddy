const ITEMS = [
  { route: 'today', label: 'Today' },
  { route: 'schedule', label: 'Schedule' },
  { route: 'exercises', label: 'Manage' },
];

export function renderNavBar(activeRoute) {
  return ITEMS.map(
    (item) => `
    <a href="#/${item.route}" class="nav-item${item.route === activeRoute ? ' active' : ''}">${item.label}</a>`
  ).join('');
}
