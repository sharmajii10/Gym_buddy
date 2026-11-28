import { getState, mutate } from '../state.js';
import {
  getGroupsForWeekday,
  getExercisesForGroup,
  getPreviousSession,
  getTodaysEntries,
  isPersonalRecord,
  isTimedExercise,
  makeId,
} from '../models.js';
import { fireConfetti } from '../components/confetti.js';

function todayDateStr() {
  return new Date().toISOString().slice(0, 10);
}

export function renderToday(container) {
  const state = getState();
  const weekday = new Date().getDay();
  const dayName = new Date().toLocaleDateString(undefined, { weekday: 'long' });
  const groups = getGroupsForWeekday(state, weekday);
  const dateStr = todayDateStr();

  if (groups.length === 0) {
    container.innerHTML = `
      <section class="page">
        <h2>${dayName}</h2>
        <p class="empty-state">Rest day — nothing scheduled. Add workouts for today in Schedule.</p>
      </section>`;
    return;
  }

  container.innerHTML = `
    <section class="page">
      <h2>${dayName}</h2>
      ${groups
        .map(
          (group) => `
        <div class="day-group">
          <h3 class="group-title">${group.name}</h3>
          ${getExercisesForGroup(state, group.id)
            .map((ex) => renderExerciseCard(state, ex, dateStr))
            .join('')}
        </div>`
        )
        .join('')}
    </section>`;

  container.querySelectorAll('form.log-form').forEach((form) => {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      handleLogSubmit(form);
    });
  });
}

function renderExerciseCard(state, exercise, dateStr) {
  const timed = isTimedExercise(exercise);
  const previous = getPreviousSession(state, exercise.id, dateStr);
  const todaysEntries = getTodaysEntries(state, exercise.id, dateStr);
  const nextSetNumber = todaysEntries.length + 1;

  const previousText = previous
    ? `Previous: ${formatSets(previous.sets, timed)} &middot; ${previous.date}`
    : 'No previous session yet';

  const todaysSetsHtml = todaysEntries.length
    ? `<ul class="set-list">
        ${todaysEntries
          .map((entry, idx) => `<li>Set ${idx + 1}: ${formatSets(entry.sets, timed)}</li>`)
          .join('')}
      </ul>`
    : '';

  const formFields = timed
    ? `<input type="number" name="seconds" placeholder="Seconds" required min="0" />`
    : `
      <input type="number" name="reps" placeholder="Reps" required min="0" />
      <input type="number" name="weight" placeholder="Weight (kg)" required min="0" step="0.5" />`;

  return `
    <div class="exercise-card">
      <div class="exercise-head">
        <a href="#/history/${exercise.id}" class="exercise-name">${exercise.name}</a>
        <span class="last-session">${previousText}</span>
      </div>
      ${todaysSetsHtml}
      <form class="log-form" data-exercise-id="${exercise.id}" data-timed="${timed}">
        ${formFields}
        <button type="submit" class="btn-accent">Log set ${nextSetNumber}</button>
      </form>
    </div>`;
}

function formatSets(sets, timed) {
  if (timed) return sets.map((s) => `${s.seconds}s`).join(', ');
  return sets.map((s) => `${s.reps}&times;${s.weight}${s.unit}`).join(', ');
}

function handleLogSubmit(form) {
  const exerciseId = form.dataset.exerciseId;
  const timed = form.dataset.timed === 'true';
  const newSets = timed
    ? [{ seconds: Number(form.seconds.value) }]
    : [{ reps: Number(form.reps.value), weight: Number(form.weight.value), unit: 'kg' }];

  const state = getState();
  const isPr = isPersonalRecord(state, exerciseId, newSets);

  mutate((data) => {
    data.logEntries.push({
      id: makeId('log'),
      exerciseId,
      date: todayDateStr(),
      timestamp: Date.now(),
      sets: newSets,
      notes: '',
    });
  });

  if (isPr) {
    fireConfetti('New PR!');
  }
}
