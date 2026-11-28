import { getState, mutate } from '../state.js';
import { getGroupsForWeekday, getExercisesForGroup, getLastSession, isPersonalRecord, makeId } from '../models.js';
import { fireConfetti } from '../components/confetti.js';

export function renderToday(container) {
  const state = getState();
  const weekday = new Date().getDay();
  const dayName = new Date().toLocaleDateString(undefined, { weekday: 'long' });
  const groups = getGroupsForWeekday(state, weekday);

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
        <div class="group-block">
          <h3 class="group-title">${group.name}</h3>
          ${getExercisesForGroup(state, group.id)
            .map((ex) => renderExerciseCard(state, ex))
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

function renderExerciseCard(state, exercise) {
  const last = getLastSession(state, exercise.id);
  const lastText = last
    ? `Last: ${formatSets(last.sets)} &middot; ${last.date}`
    : 'No previous session yet';
  const prefillReps = last?.sets[0]?.reps ?? '';
  const prefillWeight = last?.sets[0]?.weight ?? '';

  return `
    <div class="exercise-card">
      <div class="exercise-head">
        <a href="#/history/${exercise.id}" class="exercise-name">${exercise.name}</a>
        <span class="last-session">${lastText}</span>
      </div>
      <form class="log-form" data-exercise-id="${exercise.id}">
        <input type="number" name="reps" placeholder="Reps" value="${prefillReps}" required min="0" />
        <input type="number" name="weight" placeholder="Weight (kg)" value="${prefillWeight}" required min="0" step="0.5" />
        <button type="submit" class="btn-accent">Log set</button>
      </form>
    </div>`;
}

function formatSets(sets) {
  return sets.map((s) => `${s.reps}&times;${s.weight}${s.unit}`).join(', ');
}

function handleLogSubmit(form) {
  const exerciseId = form.dataset.exerciseId;
  const reps = Number(form.reps.value);
  const weight = Number(form.weight.value);
  const newSets = [{ reps, weight, unit: 'kg' }];

  const state = getState();
  const isPr = isPersonalRecord(state, exerciseId, newSets);

  mutate((data) => {
    data.logEntries.push({
      id: makeId('log'),
      exerciseId,
      date: new Date().toISOString().slice(0, 10),
      timestamp: Date.now(),
      sets: newSets,
      notes: '',
    });
  });

  if (isPr) {
    fireConfetti('New PR!');
  }
}
