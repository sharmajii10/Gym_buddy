import { getState, mutate } from '../state.js';
import { makeId } from '../models.js';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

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

  container.querySelectorAll('input[type=checkbox]').forEach((checkbox) => {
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
  const assigned = new Set(state.schedule[weekday] || []);
  const todayClass = new Date().getDay() === weekday ? ' is-today' : '';

  return `
    <div class="day-row${todayClass}">
      <h3>${name}</h3>
      <div class="group-checks">
        ${groups
          .map(
            (g) => `
          <label class="chip">
            <input type="checkbox" data-weekday="${weekday}" data-group-id="${g.id}" ${
              assigned.has(g.id) ? 'checked' : ''
            } />
            ${g.name}
          </label>`
          )
          .join('')}
      </div>
    </div>`;
}
