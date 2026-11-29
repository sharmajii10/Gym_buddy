import { getState, mutate } from '../state.js';
import {
  getGroupsForWeekday,
  getExercisesForGroupOnDay,
  getPreviousSession,
  getTodaysEntries,
  getLogType,
  formatShortDate,
  isPersonalRecord,
  isSkippedToday,
  isDayComplete,
  countSetsLoggedOn,
  getTodaySummary,
  formatSets,
  makeId,
} from '../models.js';
import { fireConfetti } from '../components/confetti.js';
import { startRestTimer } from '../components/restTimer.js';

const CHECK_SVG =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

// Ephemeral UI state (not persisted): which logged set is currently open for
// editing, and whether the "skipped today" list is expanded.
let editingLogId = null;
let showSkipped = false;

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

  const allGroupsWithExercises = groups
    .map((group) => ({ group, exercises: getExercisesForGroupOnDay(state, group.id, weekday) }))
    .filter(({ exercises }) => exercises.length > 0);

  if (allGroupsWithExercises.length === 0) {
    container.innerHTML = `
      <section class="page">
        <h2>${dayName}</h2>
        <p class="empty-state">No exercises picked for today yet.</p>
        <a href="#/schedule" class="btn-secondary">Choose exercises</a>
      </section>`;
    return;
  }

  const skippedIds = new Set();
  const groupsWithExercises = allGroupsWithExercises
    .map(({ group, exercises }) => {
      const shown = exercises.filter((ex) => {
        if (isSkippedToday(state, ex.id, dateStr)) {
          skippedIds.add(ex.id);
          return false;
        }
        return true;
      });
      return { group, exercises: shown };
    })
    .filter(({ exercises }) => exercises.length > 0);

  const todaysExercises = allGroupsWithExercises.flatMap(({ exercises }) => exercises);
  const visibleExercises = groupsWithExercises.flatMap(({ exercises }) => exercises);
  const exerciseIds = todaysExercises.map((ex) => ex.id);
  const setsLoggedToday = countSetsLoggedOn(state, exerciseIds, dateStr);
  const dayComplete = isDayComplete(state, dateStr);

  container.innerHTML = `
    <section class="page">
      <h2>${dayName}</h2>
      ${renderGlimpseStrip(state, visibleExercises, dateStr)}
      ${
        groupsWithExercises.length === 0
          ? '<p class="empty-state">Everything for today is skipped.</p>'
          : groupsWithExercises
              .map(
                ({ group, exercises }) => `
        <div class="day-group">
          <h3 class="group-title">${group.name}</h3>
          ${exercises.map((ex) => renderExerciseCard(state, ex, dateStr)).join('')}
        </div>`
              )
              .join('')
      }
      ${renderSkippedSection(state, skippedIds)}
      ${renderCompleteSection(state, dayComplete, setsLoggedToday, exerciseIds, dateStr)}
    </section>`;

  bindEvents(container, dateStr, weekday);
}

function bindEvents(container, dateStr, weekday) {
  container.querySelectorAll('form.log-form').forEach((form) => {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      handleLogSubmit(form);
    });
  });

  container.querySelectorAll('form.edit-form').forEach((form) => {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      handleEditSave(form);
    });
  });

  container.querySelectorAll('.set-row').forEach((row) => {
    const openEdit = () => {
      editingLogId = row.dataset.logId;
      renderToday(container);
    };
    row.addEventListener('click', openEdit);
    row.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openEdit();
      }
    });
  });

  container.querySelectorAll('.edit-form').forEach((form) => {
    form.addEventListener('click', (e) => e.stopPropagation());
  });

  container.querySelectorAll('.edit-cancel').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      editingLogId = null;
      renderToday(container);
    });
  });

  container.querySelectorAll('.edit-delete').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const logId = btn.dataset.logId;
      if (!window.confirm('Delete this set? This can’t be undone.')) return;
      editingLogId = null;
      mutate((data) => {
        data.logEntries = data.logEntries.filter((entry) => entry.id !== logId);
      });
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

  container.querySelector('#toggle-skipped')?.addEventListener('click', () => {
    showSkipped = !showSkipped;
    renderToday(container);
  });

  container.querySelectorAll('.skip-today').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const exerciseId = btn.dataset.exerciseId;
      mutate((data) => {
        data.skippedExercises = data.skippedExercises || {};
        data.skippedExercises[dateStr] = data.skippedExercises[dateStr] || [];
        if (!data.skippedExercises[dateStr].includes(exerciseId)) {
          data.skippedExercises[dateStr].push(exerciseId);
        }
      });
    });
  });

  container.querySelectorAll('.unskip-today').forEach((btn) => {
    btn.addEventListener('click', () => {
      const exerciseId = btn.dataset.exerciseId;
      mutate((data) => {
        data.skippedExercises = data.skippedExercises || {};
        data.skippedExercises[dateStr] = (data.skippedExercises[dateStr] || []).filter(
          (id) => id !== exerciseId
        );
      });
    });
  });
}

function shortLabel(name) {
  if (name.length <= 16) return name;
  const words = name.split(' ');
  let out = '';
  for (const word of words) {
    if (`${out} ${word}`.trim().length > 16) break;
    out = `${out} ${word}`.trim();
  }
  return out ? `${out}…` : `${name.slice(0, 15)}…`;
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

function renderSkippedSection(state, skippedIds) {
  if (skippedIds.size === 0) return '';
  const names = [...skippedIds].map((id) => state.exercises.find((e) => e.id === id)?.name ?? id);

  if (!showSkipped) {
    return `
      <p class="empty-state">
        ${skippedIds.size} exercise${skippedIds.size === 1 ? '' : 's'} skipped today —
        <button type="button" id="toggle-skipped" class="btn-text">Show</button>
      </p>`;
  }

  return `
    <div class="group-block">
      <h3>Skipped today</h3>
      <ul class="exercise-list">
        ${[...skippedIds]
          .map(
            (id, i) => `
          <li>
            <span>${names[i]}</span>
            <button type="button" class="btn-text unskip-today" data-exercise-id="${id}">Add back</button>
          </li>`
          )
          .join('')}
      </ul>
    </div>`;
}

function renderCompleteSection(state, dayComplete, setsLoggedToday, exerciseIds, dateStr) {
  if (dayComplete) {
    const { sets, exercises } = getTodaySummary(state, exerciseIds, dateStr);
    return `
      <div class="complete-banner">
        <div>
          <div>Workout complete</div>
          <div class="complete-summary">${sets} set${sets === 1 ? '' : 's'} across ${exercises} exercise${exercises === 1 ? '' : 's'}</div>
        </div>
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
  const logType = getLogType(exercise);
  const previous = getPreviousSession(state, exercise.id, dateStr);
  const todaysEntries = getTodaysEntries(state, exercise.id, dateStr);
  const nextSetNumber = todaysEntries.length + 1;
  const prefillSource = todaysEntries[todaysEntries.length - 1] ?? previous;

  const previousText = previous
    ? `Last time: ${formatSets(previous.sets, logType)} &middot; ${formatShortDate(previous.date)}`
    : 'No previous session yet';

  const todaysSetsHtml = todaysEntries.length
    ? `<div class="set-list">
        ${todaysEntries.map((entry, idx) => renderSetRow(entry, idx, logType)).join('')}
      </div>`
    : '';

  return `
    <div class="exercise-card" id="exercise-${exercise.id}">
      <div class="exercise-head">
        <a href="#/history/${exercise.id}" class="exercise-name">${exercise.name}</a>
        <span class="last-session">${previousText}</span>
      </div>
      ${todaysSetsHtml}
      <form class="log-form" data-exercise-id="${exercise.id}" data-log-type="${logType}">
        ${renderFormFields(logType, prefillSource)}
        <button type="submit" class="btn-accent">Log set ${nextSetNumber}</button>
      </form>
      <button type="button" class="btn-text skip-today" data-exercise-id="${exercise.id}">Not today</button>
    </div>`;
}

function renderFormFields(logType, prefillSource) {
  const prefill = prefillSource?.sets?.[0] ?? {};
  if (logType === 'timed') {
    return `<input type="number" name="seconds" placeholder="Seconds" value="${prefill.seconds ?? ''}" required min="0" />`;
  }
  if (logType === 'bodyweight') {
    return `<input type="number" name="reps" placeholder="Reps" value="${prefill.reps ?? ''}" required min="0" />`;
  }
  return `
    <input type="number" name="weight" placeholder="kg" value="${prefill.weight ?? ''}" required min="0" step="0.5" />
    <input type="number" name="reps" placeholder="Reps" value="${prefill.reps ?? ''}" required min="0" />`;
}

function renderSetRow(entry, idx, logType) {
  if (entry.id === editingLogId) {
    return renderEditRow(entry, idx, logType);
  }

  const boxes =
    logType === 'timed'
      ? `<div class="set-box" style="grid-column: span 2;"><small>seconds</small><b>${entry.sets[0].seconds}</b></div>`
      : logType === 'bodyweight'
        ? `<div class="set-box" style="grid-column: span 2;"><small>reps</small><b>${entry.sets[0].reps}</b></div>`
        : `
        <div class="set-box"><small>kg</small><b>${entry.sets[0].weight}</b></div>
        <div class="set-box"><small>reps</small><b>${entry.sets[0].reps}</b></div>`;

  return `
    <div class="set-row" data-log-id="${entry.id}" role="button" tabindex="0" aria-label="Edit set ${idx + 1}">
      <span class="sn">${idx + 1}</span>
      ${boxes}
      <div class="set-done" role="img" aria-label="Done">${CHECK_SVG}</div>
    </div>`;
}

function renderEditRow(entry, idx, logType) {
  const s = entry.sets[0];
  const fields =
    logType === 'timed'
      ? `<input type="number" name="seconds" value="${s.seconds}" min="0" required />`
      : logType === 'bodyweight'
        ? `<input type="number" name="reps" value="${s.reps}" min="0" required />`
        : `
          <input type="number" name="weight" value="${s.weight}" min="0" step="0.5" required />
          <input type="number" name="reps" value="${s.reps}" min="0" required />`;

  return `
    <form class="edit-form" data-log-id="${entry.id}" data-log-type="${logType}">
      <span class="sn">${idx + 1}</span>
      ${fields}
      <button type="submit" class="btn-text">Save</button>
      <button type="button" class="btn-text edit-cancel">Cancel</button>
      <button type="button" class="btn-text edit-delete" data-log-id="${entry.id}">Delete</button>
    </form>`;
}

function handleEditSave(form) {
  const logId = form.dataset.logId;
  const logType = form.dataset.logType;
  const newSets =
    logType === 'timed'
      ? [{ seconds: Number(form.seconds.value) }]
      : logType === 'bodyweight'
        ? [{ reps: Number(form.reps.value) }]
        : [{ weight: Number(form.weight.value), reps: Number(form.reps.value), unit: 'kg' }];

  editingLogId = null;
  mutate((data) => {
    const entry = data.logEntries.find((e) => e.id === logId);
    if (entry) entry.sets = newSets;
  });
}

function handleLogSubmit(form) {
  const exerciseId = form.dataset.exerciseId;
  const logType = form.dataset.logType;
  const newSets =
    logType === 'timed'
      ? [{ seconds: Number(form.seconds.value) }]
      : logType === 'bodyweight'
        ? [{ reps: Number(form.reps.value) }]
        : [{ weight: Number(form.weight.value), reps: Number(form.reps.value), unit: 'kg' }];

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

  startRestTimer();

  if (isPr) {
    fireConfetti(`New best: ${formatSets(newSets, logType)}`);
  }
}
