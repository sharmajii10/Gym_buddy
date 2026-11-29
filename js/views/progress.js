import { getState } from '../state.js';
import { getExercisesForGroup, getWeekProgressSoFar } from '../models.js';

export function renderProgress(container) {
  const state = getState();
  const groups = state.workoutGroups.filter((g) => !g.deleted);
  const { completed, planned } = getWeekProgressSoFar(state);

  container.innerHTML = `
    <section class="page">
      <h2>Progress</h2>
      <div class="week-progress-card">
        <div class="week-progress-count">${completed} of ${planned}</div>
        <div class="week-progress-label">planned workout${planned === 1 ? '' : 's'} done this week</div>
      </div>
      <p class="sync-hint">Tap any exercise to see its history and trend chart.</p>
      ${groups.map((group) => renderGroupSection(state, group)).join('')}
    </section>`;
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
