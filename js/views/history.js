import { getState } from '../state.js';
import { getHistoryForExercise } from '../models.js';

export function renderHistory(container, exerciseId) {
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

  container.innerHTML = `
    <section class="page">
      <a href="#/exercises" class="back-link">&larr; Back</a>
      <h2>${exercise.name}</h2>
      ${
        entries.length === 0
          ? '<p class="empty-state">No previous session yet.</p>'
          : `<ul class="history-list">
              ${entries
                .map(
                  (entry) => `
                <li>
                  <span class="history-date">${entry.date}</span>
                  <span class="history-sets">${entry.sets
                    .map((s) => `${s.reps}&times;${s.weight}${s.unit}`)
                    .join(', ')}</span>
                </li>`
                )
                .join('')}
            </ul>`
      }
    </section>`;
}
