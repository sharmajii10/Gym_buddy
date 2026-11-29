import { getState, mutate } from '../state.js';
import { makeId, getExercisesForGroup } from '../models.js';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// Ephemeral UI state (not persisted): which day's exercise-override panel is
// expanded, so it doesn't collapse every time a checkbox inside it is toggled
// and the page re-renders from scratch.
let openDetailsWeekday = null;

// Scroll to today's row once per navigation into this page (not on every
// re-render a checkbox toggle triggers) so "Plan today" actually lands near
// today instead of the top of the whole week.
let shouldAutoScrollToToday = true;

export function resetScheduleScroll() {
  shouldAutoScrollToToday = true;
}

export function renderSchedule(container) {
  const state = getState();
  const activeGroups = state.workoutGroups.filter((g) => !g.deleted);

  container.innerHTML = `
    <section class="page">
      <h2>Weekly Schedule</h2>
      ${WEEKDAYS.map((name, idx) => renderDayRow(state, idx, name, activeGroups)).join('')}
      <form id="add-group-form" class="inline-form">
        <input type="text" name="groupName" placeholder="New workout group (e.g. Forearms)" required />
        <button type="submit">Add group</button>
      </form>
    </section>`;

  if (shouldAutoScrollToToday) {
    shouldAutoScrollToToday = false;
    requestAnimationFrame(() => {
      container.querySelector('.day-row.is-today')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  container.querySelectorAll('.group-check').forEach((checkbox) => {
    checkbox.addEventListener('change', () => {
      const weekday = Number(checkbox.dataset.weekday);
      const groupId = checkbox.dataset.groupId;
      mutate((data) => {
        const assigned = new Set(data.schedule[weekday] || []);
        if (checkbox.checked) assigned.add(groupId);
        else assigned.delete(groupId);
        data.schedule[weekday] = Array.from(assigned);
      });
    });
  });

  container.querySelectorAll('.exercise-override-check').forEach((checkbox) => {
    checkbox.addEventListener('change', () => {
      const weekday = checkbox.dataset.weekday;
      const groupId = checkbox.dataset.groupId;
      const exerciseId = checkbox.dataset.exerciseId;
      mutate((data) => {
        const state = data;
        const allIds = getExercisesForGroup(state, groupId).map((ex) => ex.id);
        data.dayExerciseOverrides = data.dayExerciseOverrides || {};
        data.dayExerciseOverrides[weekday] = data.dayExerciseOverrides[weekday] || {};
        const current = new Set(data.dayExerciseOverrides[weekday][groupId] || allIds);
        if (checkbox.checked) current.add(exerciseId);
        else current.delete(exerciseId);
        data.dayExerciseOverrides[weekday][groupId] = allIds.filter((id) => current.has(id));
      });
    });
  });

  container.querySelectorAll('details.overrides').forEach((details) => {
    details.addEventListener('toggle', () => {
      openDetailsWeekday = details.open ? Number(details.dataset.weekday) : null;
    });
  });

  container.querySelector('#add-group-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = e.target.groupName.value.trim();
    if (!name) return;
    mutate((data) => {
      data.workoutGroups.push({ id: makeId('grp'), name });
    });
    e.target.reset();
  });
}

function renderDayRow(state, weekday, name, groups) {
  const assignedIds = state.schedule[weekday] || [];
  const assigned = new Set(assignedIds);
  const assignedGroups = groups.filter((g) => assigned.has(g.id));
  const todayClass = new Date().getDay() === weekday ? ' is-today' : '';

  return `
    <div class="day-row${todayClass}">
      <h3>${name}</h3>
      <div class="group-checks">
        ${groups
          .map(
            (g) => `
          <label class="chip">
            <input type="checkbox" class="group-check" data-weekday="${weekday}" data-group-id="${g.id}" ${
              assigned.has(g.id) ? 'checked' : ''
            } />
            ${g.name}
          </label>`
          )
          .join('')}
      </div>
      ${assignedGroups.length > 0 ? renderExerciseOverrides(state, weekday, assignedGroups) : ''}
    </div>`;
}

function renderExerciseOverrides(state, weekday, assignedGroups) {
  return `
    <details class="overrides" data-weekday="${weekday}" ${weekday === openDetailsWeekday ? 'open' : ''}>
      <summary>Which exercises on ${WEEKDAYS[weekday]}?</summary>
      ${assignedGroups
        .map((group) => {
          const allExercises = getExercisesForGroup(state, group.id);
          const override = state.dayExerciseOverrides?.[weekday]?.[group.id];
          const includedIds = new Set(override ?? allExercises.map((ex) => ex.id));

          return `
            <div class="overrides-group">
              <p class="overrides-group-title">${group.name}</p>
              <div class="group-checks">
                ${allExercises
                  .map(
                    (ex) => `
                  <label class="chip">
                    <input
                      type="checkbox"
                      class="exercise-override-check"
                      data-weekday="${weekday}"
                      data-group-id="${group.id}"
                      data-exercise-id="${ex.id}"
                      ${includedIds.has(ex.id) ? 'checked' : ''}
                    />
                    ${ex.name}
                  </label>`
                  )
                  .join('')}
              </div>
            </div>`;
        })
        .join('')}
    </details>`;
}
