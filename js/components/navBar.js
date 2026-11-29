// Note: the design system this app is built against specifies a 3-tab bottom
// nav. Progress is a deliberate 4th-tab deviation, added because users wanted
// a direct destination for "how am I doing," not just per-exercise charts
// reachable one at a time via Manage or Today.
const ITEMS = [
  { route: 'today', label: 'Today' },
  { route: 'schedule', label: 'Schedule' },
  { route: 'progress', label: 'Progress' },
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
