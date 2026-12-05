import { getState } from '../state.js';
import {
  getExercisesForGroup,
  getTrainedDates,
  getLogSummaryForDate,
  formatLongDate,
  formatSets,
} from '../models.js';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const WEEKDAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

function todayDateStr() {
  return new Date().toISOString().slice(0, 10);
}

function dateKey(year, month, day) {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

// Ephemeral UI state (not persisted): which month is showing and which day is
// selected for the summary panel below the grid.
const today = new Date();
let viewYear = today.getFullYear();
let viewMonth = today.getMonth();
let selectedDate = todayDateStr();

export function renderProgress(container) {
  const state = getState();
  const groups = state.workoutGroups.filter((g) => !g.deleted);
  const trainedDates = getTrainedDates(state);

  container.innerHTML = `
    <section class="page">
      <h2>Progress</h2>
      ${renderCalendar(trainedDates)}
      ${renderDaySummary(state)}
      <p class="sync-hint">Tap any exercise below to see its full history and trend chart.</p>
      ${groups.map((group) => renderGroupSection(state, group)).join('')}
    </section>`;

  bindEvents(container);
}

function renderCalendar(trainedDates) {
  const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const todayStr = todayDateStr();

  const cells = [];
  for (let i = 0; i < firstWeekday; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  return `
    <div class="calendar">
      <div class="calendar-header">
        <button type="button" class="cal-nav" id="cal-prev" aria-label="Previous month">&larr;</button>
        <span class="calendar-month-label">${MONTH_NAMES[viewMonth]} ${viewYear}</span>
        <button type="button" class="cal-nav" id="cal-next" aria-label="Next month">&rarr;</button>
      </div>
      <div class="calendar-weekdays">
        ${WEEKDAY_LETTERS.map((l) => `<span>${l}</span>`).join('')}
      </div>
      <div class="calendar-grid">
        ${cells
          .map((day) => {
            if (day === null) return '<span class="cal-day empty"></span>';
            const key = dateKey(viewYear, viewMonth, day);
            const classes = ['cal-day'];
            if (trainedDates.has(key)) classes.push('trained');
            if (key === todayStr) classes.push('today');
            if (key === selectedDate) classes.push('selected');
            return `<button type="button" class="${classes.join(' ')}" data-date="${key}">${day}</button>`;
          })
          .join('')}
      </div>
    </div>`;
}

function renderDaySummary(state) {
  const summary = getLogSummaryForDate(state, selectedDate);

  if (summary.length === 0) {
    return `
      <div class="day-summary-card">
        <h3>${formatLongDate(selectedDate)}</h3>
        <p class="empty-state">No workout logged this day.</p>
      </div>`;
  }

  return `
    <div class="day-summary-card">
      <h3>${formatLongDate(selectedDate)}</h3>
      ${summary
        .map(
          (group) => `
        <p class="overrides-group-title">${group.groupName}</p>
        <ul class="history-list">
          ${group.exercises
            .map(
              (ex) => `
            <li>
              <span>${ex.name}</span>
              <span class="history-sets">${formatSets(ex.sets, ex.logType)}</span>
            </li>`
            )
            .join('')}
        </ul>`
        )
        .join('')}
    </div>`;
}

function renderGroupSection(state, group) {
  const exercises = getExercisesForGroup(state, group.id);
  if (exercises.length === 0) return '';

  return `
    <div class="group-block">
      <h3>${group.name}</h3>
      <ul class="exercise-list">
        ${exercises.map((ex) => `<li><a href="#/history/${ex.id}">${ex.name}</a></li>`).join('')}
      </ul>
    </div>`;
}

function bindEvents(container) {
  container.querySelector('#cal-prev')?.addEventListener('click', () => {
    viewMonth -= 1;
    if (viewMonth < 0) {
      viewMonth = 11;
      viewYear -= 1;
    }
    renderProgress(container);
  });

  container.querySelector('#cal-next')?.addEventListener('click', () => {
    viewMonth += 1;
    if (viewMonth > 11) {
      viewMonth = 0;
      viewYear += 1;
    }
    renderProgress(container);
  });

  container.querySelectorAll('.cal-day:not(.empty)').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedDate = btn.dataset.date;
      renderProgress(container);
    });
  });
}
