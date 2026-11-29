import { subscribe, getState } from './state.js';
import { renderNavBar } from './components/navBar.js';
import { renderToday } from './views/today.js';
import { renderSchedule, resetScheduleScroll } from './views/schedule.js';
import { renderExercises } from './views/exercises.js';
import { renderHistory } from './views/history.js';
import { renderProgress } from './views/progress.js';
import { scheduleAutoPush } from './sync.js';

const ROUTES = {
  today: renderToday,
  schedule: renderSchedule,
  exercises: renderExercises,
  progress: renderProgress,
};

function parseHash() {
  const hash = window.location.hash.replace(/^#\/?/, '');
  const [route, param] = hash.split('/');
  return { route: route || 'today', param };
}

let lastRoute = null;

function render() {
  const { route, param } = parseHash();
  const app = document.getElementById('app');
  const nav = document.getElementById('nav');

  if (route === 'schedule' && lastRoute !== 'schedule') {
    resetScheduleScroll();
  }
  lastRoute = route;

  nav.innerHTML = renderNavBar(route === 'history' ? 'exercises' : route);

  if (route === 'history' && param) {
    renderHistory(app, param);
  } else if (ROUTES[route]) {
    ROUTES[route](app);
  } else {
    renderToday(app);
  }
}

function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js', { scope: './' }).catch((err) => {
      console.error('Service worker registration failed', err);
    });
  }
}

window.addEventListener('hashchange', render);
window.addEventListener('DOMContentLoaded', () => {
  subscribe(render);
  subscribe(() => scheduleAutoPush(getState));
  render();
  registerServiceWorker();
});
