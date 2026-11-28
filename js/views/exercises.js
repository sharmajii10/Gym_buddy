import { getState, mutate } from '../state.js';
import { makeId, getExercisesForGroup } from '../models.js';

export function renderExercises(container) {
  const state = getState();
  const groups = state.workoutGroups.filter((g) => !g.deleted);

  container.innerHTML = `
    <section class="page">
      <h2>Manage Exercises</h2>
      <form id="add-group-form" class="inline-form">
        <input type="text" name="groupName" placeholder="New workout group" required />
        <button type="submit">Add group</button>
      </form>
      ${groups.map((g) => renderGroupBlock(state, g)).join('')}
    </section>`;

  bindEvents(container);
}

function renderGroupBlock(state, group) {
  const exercises = getExercisesForGroup(state, group.id);

  return `
    <div class="group-block">
      <div class="group-head">
        <h3>${group.name}</h3>
        <button type="button" class="btn-text delete-group" data-group-id="${group.id}">Delete group</button>
      </div>
      <ul class="exercise-list">
        ${exercises
          .map(
            (ex) => `
          <li>
            <a href="#/history/${ex.id}">${ex.name}</a>
            <button type="button" class="btn-text delete-exercise" data-exercise-id="${ex.id}">Remove</button>
          </li>`
          )
          .join('') || '<li class="empty-state">No exercises yet.</li>'}
      </ul>
      <form class="inline-form add-exercise-form" data-group-id="${group.id}">
        <input type="text" name="exerciseName" placeholder="New exercise" required />
        <button type="submit">Add</button>
      </form>
    </div>`;
}

function bindEvents(container) {
  container.querySelector('#add-group-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = e.target.groupName.value.trim();
    if (!name) return;
    mutate((data) => {
      data.workoutGroups.push({ id: makeId('grp'), name });
    });
    e.target.reset();
  });

  container.querySelectorAll('.add-exercise-form').forEach((form) => {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const groupId = form.dataset.groupId;
      const name = form.exerciseName.value.trim();
      if (!name) return;
      mutate((data) => {
        const order = data.exercises.filter((ex) => ex.groupId === groupId && !ex.deleted).length;
        data.exercises.push({ id: makeId('ex'), groupId, name, order });
      });
      form.reset();
    });
  });

  container.querySelectorAll('.delete-exercise').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.exerciseId;
      mutate((data) => {
        const ex = data.exercises.find((e) => e.id === id);
        if (ex) ex.deleted = true;
      });
    });
  });

  container.querySelectorAll('.delete-group').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.groupId;
      mutate((data) => {
        const group = data.workoutGroups.find((g) => g.id === id);
        if (group) group.deleted = true;
        Object.keys(data.schedule).forEach((day) => {
          data.schedule[day] = data.schedule[day].filter((gid) => gid !== id);
        });
      });
    });
  });
}
