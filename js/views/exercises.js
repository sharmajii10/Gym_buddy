import { getState, mutate, replaceState } from '../state.js';
import { makeId, getExercisesForGroup } from '../models.js';
import {
  getSyncCode,
  setSyncCode,
  clearSyncCode,
  generateSyncCode,
  getLastSyncedAt,
  pushToCloud,
  pullFromCloud,
  syncNow,
  isSupabaseConfigured,
} from '../sync.js';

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
      ${renderSyncSection()}
      ${renderBackupSection()}
      ${renderDangerZone(state)}
    </section>`;

  bindEvents(container);
  bindSyncEvents(container);
  bindBackupEvents(container);
  bindDangerZoneEvents(container);
}

function renderBackupSection() {
  return `
    <div class="group-block sync-block">
      <h3>Backup</h3>
      <p class="sync-hint">Everything lives only in this browser unless you set up sync above. Download a backup file as a just-in-case, or restore from one.</p>
      <div class="sync-actions">
        <button type="button" id="export-data" class="btn-secondary">Export data</button>
        <label class="btn-secondary file-label">
          Import data
          <input type="file" id="import-data-input" accept="application/json" />
        </label>
      </div>
      <p id="backup-status" class="sync-status"></p>
    </div>`;
}

function bindBackupEvents(container) {
  const setStatus = (msg, isError = false) => {
    const el = container.querySelector('#backup-status');
    if (!el) return;
    el.textContent = isError ? `⚠ ${msg}` : msg;
    el.classList.toggle('sync-error', isError);
  };

  container.querySelector('#export-data')?.addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(getState(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `spotter-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatus('Backup downloaded.');
  });

  container.querySelector('#import-data-input')?.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      let parsed;
      try {
        parsed = JSON.parse(reader.result);
      } catch (err) {
        setStatus('That file is not valid JSON.', true);
        return;
      }
      if (!Array.isArray(parsed.exercises) || !Array.isArray(parsed.logEntries)) {
        setStatus('That file doesn’t look like a Spotter backup.', true);
        return;
      }
      if (!window.confirm('Replace all current data with this backup? This can’t be undone.')) return;
      replaceState(parsed);
    };
    reader.readAsText(file);
    e.target.value = '';
  });
}

function renderDangerZone(state) {
  const totalLogs = state.logEntries.length;
  return `
    <div class="group-block sync-block">
      <h3>Reset</h3>
      <p class="sync-hint">${
        totalLogs === 0
          ? 'No logged workouts yet.'
          : `Permanently delete all ${totalLogs} logged workout session(s) across every exercise. Groups, exercises, and your schedule stay as they are.`
      }</p>
      <button type="button" id="clear-all-history" class="btn-danger" ${totalLogs === 0 ? 'disabled' : ''}>Clear all workout history</button>
    </div>`;
}

function bindDangerZoneEvents(container) {
  const btn = container.querySelector('#clear-all-history');
  btn?.addEventListener('click', () => {
    const state = getState();
    const syncWarning = getSyncCode()
      ? ' This device is synced, so the next sync will also erase it on your other device(s).'
      : '';
    const confirmed = window.confirm(
      `Delete all ${state.logEntries.length} logged workout session(s)? This can't be undone.${syncWarning}`
    );
    if (!confirmed) return;
    mutate((data) => {
      data.logEntries = [];
    });
  });
}

function renderSyncSection() {
  if (!isSupabaseConfigured()) {
    return `
      <div class="group-block sync-block">
        <h3>Sync Across Devices</h3>
        <p class="empty-state">Sync isn't set up for this app yet.</p>
      </div>`;
  }

  const code = getSyncCode();
  const lastSynced = getLastSyncedAt();

  if (!code) {
    return `
      <div class="group-block sync-block">
        <h3>Sync Across Devices</h3>
        <p class="sync-hint">Carry your history to a new phone with a sync code — no account needed. Anyone who has the code can read or overwrite that data, so treat it like a password.</p>
        <button type="button" id="sync-create" class="btn-accent">Start syncing on this device</button>
        <form id="sync-connect-form" class="inline-form">
          <input type="text" name="code" placeholder="Already have a code? Enter it" required />
          <button type="submit">Connect</button>
        </form>
        <p id="sync-status" class="sync-status"></p>
      </div>`;
  }

  return `
    <div class="group-block sync-block">
      <h3>Sync Across Devices</h3>
      <p class="sync-hint">Your sync code — enter this on your other device to pull this history down:</p>
      <p class="sync-code">${code}</p>
      <p class="last-session">${lastSynced ? `Last synced: ${lastSynced.toLocaleString()}` : 'Not synced yet'}</p>
      <div class="sync-actions">
        <button type="button" id="sync-now" class="btn-accent">Sync now</button>
        <button type="button" id="sync-forget" class="btn-text">Forget this code</button>
      </div>
      <p id="sync-status" class="sync-status"></p>
    </div>`;
}

function bindSyncEvents(container) {
  const setStatus = (msg, isError = false) => {
    const el = container.querySelector('#sync-status');
    if (!el) return;
    el.textContent = isError ? `⚠ ${msg}` : msg;
    el.classList.toggle('sync-error', isError);
  };

  const createBtn = container.querySelector('#sync-create');
  createBtn?.addEventListener('click', async () => {
    const code = generateSyncCode();
    setStatus('Setting up…');
    try {
      await pushToCloud(code, getState());
      setSyncCode(code);
      renderExercises(container);
    } catch (err) {
      console.error('Sync setup failed', err);
      setStatus('Could not reach the sync server. Check your connection and try again.', true);
    }
  });

  const connectForm = container.querySelector('#sync-connect-form');
  connectForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const code = connectForm.code.value.trim();
    if (!code) return;
    setStatus('Connecting…');
    try {
      const remoteData = await pullFromCloud(code);
      if (!remoteData) {
        setStatus('No data found for that code. Double-check it, or use "Start syncing" instead.', true);
        return;
      }
      setSyncCode(code);
      replaceState(remoteData);
    } catch (err) {
      console.error('Sync connect failed', err);
      setStatus('Could not reach the sync server. Check your connection and try again.', true);
    }
  });

  const syncNowBtn = container.querySelector('#sync-now');
  syncNowBtn?.addEventListener('click', async () => {
    setStatus('Syncing…');
    try {
      const result = await syncNow(getSyncCode(), getState());
      if (result.action === 'pulled') {
        replaceState(result.data);
      } else {
        renderExercises(container);
      }
    } catch (err) {
      console.error('Manual sync failed', err);
      setStatus('Sync failed. Check your connection and try again.', true);
    }
  });

  const forgetBtn = container.querySelector('#sync-forget');
  forgetBtn?.addEventListener('click', () => {
    clearSyncCode();
    renderExercises(container);
  });
}

function renderGroupBlock(state, group) {
  const exercises = getExercisesForGroup(state, group.id);

  return `
    <div class="group-block">
      <div class="group-head">
        <h3>${group.name}</h3>
        <button type="button" class="btn-danger delete-group" data-group-id="${group.id}">Delete group</button>
      </div>
      <ul class="exercise-list">
        ${exercises
          .map(
            (ex) => `
          <li>
            <a href="#/history/${ex.id}">${ex.name}</a>
            <button type="button" class="btn-danger delete-exercise" data-exercise-id="${ex.id}">Remove</button>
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
