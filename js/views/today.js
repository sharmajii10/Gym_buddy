import { getState, mutate } from '../state.js';
import {
  getGroupsForWeekday,
  getExercisesForGroupOnDay,
  getPreviousSession,
  getTodaysEntries,
  isPersonalRecord,
  isTimedExercise,
  isDayComplete,
  countSetsLoggedOn,
  makeId,
} from '../models.js';
import { fireConfetti } from '../components/confetti.js';

const CHECK_SVG =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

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
        <p class="empty-state">Rest day. Add a workout for today.</p>
        <a href="#/schedule" class="btn-secondary">Plan today</a>
      </section>`;
    return;
  }

  const groupsWithExercises = groups
    .map((group) => ({ group, exercises: getExercisesForGroupOnDay(state, group.id, weekday) }))
    .filter(({ exercises }) => exercises.length > 0);

  if (groupsWithExercises.length === 0) {
    container.innerHTML = `
      <section class="page">
        <h2>${dayName}</h2>
        <p class="empty-state">No exercises picked for today yet.</p>
        <a href="#/schedule" class="btn-secondary">Choose exercises</a>
      </section>`;
    return;
  }

  const todaysExercises = groupsWithExercises.flatMap(({ exercises }) => exercises);
  const exerciseIds = todaysExercises.map((ex) => ex.id);
  const setsLoggedToday = countSetsLoggedOn(state, exerciseIds, dateStr);
  const dayComplete = isDayComplete(state, dateStr);

  container.innerHTML = `
    <section class="page">
      <h2>${dayName}</h2>
      ${renderGlimpseStrip(state, todaysExercises, dateStr)}
      ${groupsWithExercises
        .map(
          ({ group, exercises }) => `
        <div class="day-group">
          <h3 class="group-title">${group.name}</h3>
          ${exercises
            .map((ex) => renderExerciseCard(state, ex, dateStr))
            .join('')}
        </div>`
        )
        .join('')}
      ${renderCompleteSection(dayComplete, setsLoggedToday)}
    </section>`;

  container.querySelectorAll('form.log-form').forEach((form) => {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      handleLogSubmit(form);
    });
  });

  container.querySelectorAll('.glimpse-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      document
        .getElementById(`exercise-${chip.dataset.target}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  container.querySelector('#complete-workout')?.addEventListener('click', () => {
    mutate((data) => {
      data.completedDays = data.completedDays || [];
      if (!data.completedDays.includes(dateStr)) data.completedDays.push(dateStr);
    });
  });

  container.querySelector('#undo-complete')?.addEventListener('click', () => {
    mutate((data) => {
      data.completedDays = (data.completedDays || []).filter((d) => d !== dateStr);
    });
  });
}

function shortLabel(name) {
  return name.length > 14 ? `${name.slice(0, 13)}…` : name;
}

function renderGlimpseStrip(state, exercises, dateStr) {
  if (exercises.length === 0) return '';
  return `
    <div class="glimpse-strip">
      ${exercises
        .map((ex) => {
          const done = getTodaysEntries(state, ex.id, dateStr).length > 0;
          return `<button type="button" class="chip glimpse-chip${done ? ' done' : ''}" data-target="${ex.id}" title="${ex.name}">${shortLabel(ex.name)}</button>`;
        })
        .join('')}
    </div>`;
}

function renderCompleteSection(dayComplete, setsLoggedToday) {
  if (dayComplete) {
    return `
      <div class="complete-banner">
        <span>Workout complete</span>
        <button type="button" id="undo-complete" class="btn-text">Undo</button>
      </div>`;
  }

  const canComplete = setsLoggedToday > 0;
  return `
    <div class="complete-section">
      <button type="button" id="complete-workout" class="btn-accent" ${canComplete ? '' : 'disabled'}>Complete workout</button>
      ${canComplete ? '' : '<p class="sync-hint">Log at least one set to complete today’s workout.</p>'}
    </div>`;
}

function renderExerciseCard(state, exercise, dateStr) {
  const timed = isTimedExercise(exercise);
  const previous = getPreviousSession(state, exercise.id, dateStr);
  const todaysEntries = getTodaysEntries(state, exercise.id, dateStr);
  const nextSetNumber = todaysEntries.length + 1;

  const previousText = previous
    ? `Last time: ${formatSets(previous.sets, timed)} &middot; ${previous.date}`
    : 'No previous session yet';

  const todaysSetsHtml = todaysEntries.length
    ? `<div class="set-list">
        ${todaysEntries.map((entry, idx) => renderSetRow(entry, idx, timed)).join('')}
      </div>`
    : '';

  const formFields = timed
    ? `<input type="number" name="seconds" placeholder="Seconds" required min="0" />`
    : `
      <input type="number" name="reps" placeholder="Reps" required min="0" />
      <input type="number" name="weight" placeholder="kg" required min="0" step="0.5" />`;

  return `
    <div class="exercise-card" id="exercise-${exercise.id}">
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

function renderSetRow(entry, idx, timed) {
  const boxes = timed
    ? `<div class="set-box" style="grid-column: span 2;"><small>seconds</small><b>${entry.sets[0].seconds}</b></div>`
    : `
      <div class="set-box"><small>kg</small><b>${entry.sets[0].weight}</b></div>
      <div class="set-box"><small>reps</small><b>${entry.sets[0].reps}</b></div>`;

  return `
    <div class="set-row">
      <span class="sn">${idx + 1}</span>
      ${boxes}
      <div class="set-done" role="img" aria-label="Done">${CHECK_SVG}</div>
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
    const message = timed
      ? `New best: ${newSets[0].seconds}s`
      : `New best: ${newSets[0].weight}kg × ${newSets[0].reps}`;
    fireConfetti(message);
  }
}
