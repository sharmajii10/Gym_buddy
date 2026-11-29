import { getState, mutate } from '../state.js';
import { getHistoryForExercise, isTimedExercise } from '../models.js';
import { renderProgressChartHTML, wireProgressChart } from '../components/progressChart.js';

// Ephemeral UI state (not persisted): which sub-tab (list/chart) is active.
// Resets to 'list' whenever a different exercise is opened.
let activeTab = 'list';
let activeExerciseId = null;

export function renderHistory(container, exerciseId) {
  if (exerciseId !== activeExerciseId) {
    activeExerciseId = exerciseId;
    activeTab = 'list';
  }

  const state = getState();
  const exercise = state.exercises.find((e) => e.id === exerciseId);

  if (!exercise) {
    container.innerHTML = `
      <section class="page">
        <a href="#/exercises" class="back-link">&larr; Back</a>
        <p class="empty-state">Exercise not found.</p>
      </section>`;
    return;
  }

  const entries = getHistoryForExercise(state, exerciseId);
  const timed = isTimedExercise(exercise);

  container.innerHTML = `
    <section class="page">
      <a href="#/exercises" class="back-link">&larr; Back</a>
      <h2>${exercise.name}</h2>
      ${entries.length === 0 ? '' : renderTabs()}
      ${entries.length === 0 ? '<p class="empty-state">No previous session yet.</p>' : renderActiveTab(entries, timed)}
      ${entries.length > 0 ? '<button type="button" id="clear-exercise-history" class="btn-danger">Clear history for this exercise</button>' : ''}
    </section>`;

  container.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeTab = btn.dataset.tab;
      renderHistory(container, exerciseId);
    });
  });

  if (activeTab === 'chart' && entries.length > 1) {
    wireProgressChart(container, entries, timed);
  }

  const clearBtn = container.querySelector('#clear-exercise-history');
  clearBtn?.addEventListener('click', () => {
    const confirmed = window.confirm(
      `Delete all ${entries.length} logged session(s) for "${exercise.name}"? This can't be undone.`
    );
    if (!confirmed) return;
    mutate((data) => {
      data.logEntries = data.logEntries.filter((e) => e.exerciseId !== exerciseId);
    });
  });
}

function renderTabs() {
  return `
    <div class="tab-row">
      <button type="button" class="tab-btn${activeTab === 'list' ? ' active' : ''}" data-tab="list">List</button>
      <button type="button" class="tab-btn${activeTab === 'chart' ? ' active' : ''}" data-tab="chart">Chart</button>
    </div>`;
}

function renderActiveTab(entries, timed) {
  if (activeTab === 'chart') {
    return renderProgressChartHTML(entries, timed);
  }

  return `
    <ul class="history-list">
      ${entries
        .map(
          (entry) => `
        <li>
          <span class="history-date">${entry.date}</span>
          <span class="history-sets">${
            timed
              ? entry.sets.map((s) => `${s.seconds}s`).join(', ')
              : entry.sets.map((s) => `${s.reps}&times;${s.weight}${s.unit}`).join(', ')
          }</span>
        </li>`
        )
        .join('')}
    </ul>`;
}
