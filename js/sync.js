import { SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_TABLE, isSupabaseConfigured } from './supabaseConfig.js';

const SYNC_CODE_KEY = 'gymBuddy:syncCode';
const LAST_SYNCED_KEY = 'gymBuddy:lastSyncedAt';
const WORDS = [
  'atlas', 'ember', 'quartz', 'raven', 'comet', 'delta', 'nova', 'pixel',
  'onyx', 'maple', 'tiger', 'sable', 'cobalt', 'lumen', 'orbit', 'zephyr',
];

export { isSupabaseConfigured };

export function getSyncCode() {
  return localStorage.getItem(SYNC_CODE_KEY);
}

export function setSyncCode(code) {
  localStorage.setItem(SYNC_CODE_KEY, code);
}

export function clearSyncCode() {
  localStorage.removeItem(SYNC_CODE_KEY);
  localStorage.removeItem(LAST_SYNCED_KEY);
}

export function getLastSyncedAt() {
  const raw = localStorage.getItem(LAST_SYNCED_KEY);
  return raw ? new Date(Number(raw)) : null;
}

function markSynced() {
  localStorage.setItem(LAST_SYNCED_KEY, Date.now().toString());
}

export function generateSyncCode() {
  const pick = () => WORDS[Math.floor(Math.random() * WORDS.length)];
  const num = Math.floor(100 + Math.random() * 900);
  return `${pick()}-${pick()}-${num}`;
}

function headers() {
  return {
    apikey: SUPABASE_ANON_KEY,
    Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
    'Content-Type': 'application/json',
    Prefer: 'resolution=merge-duplicates',
  };
}

export async function pushToCloud(code, data) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({ sync_code: code, data, updated_at: new Date().toISOString() }),
  });
  if (!res.ok) throw new Error(`Sync push failed (${res.status})`);
  markSynced();
}

async function fetchRow(code) {
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}?sync_code=eq.${encodeURIComponent(code)}&select=data,updated_at`,
    { headers: headers() }
  );
  if (!res.ok) throw new Error(`Sync pull failed (${res.status})`);
  const rows = await res.json();
  return rows.length ? rows[0] : null;
}

export async function pullFromCloud(code) {
  const row = await fetchRow(code);
  if (!row) return null;
  markSynced();
  return row.data;
}

// Reconciles local and remote by last-write-wins: whichever side changed more
// recently becomes the truth for both. Returns { action: 'pulled' | 'pushed', data }.
export async function syncNow(code, localState) {
  const remote = await fetchRow(code);
  if (!remote) {
    await pushToCloud(code, localState);
    return { action: 'pushed', data: localState };
  }

  const remoteTime = new Date(remote.updated_at).getTime();
  const localTime = localState.updatedAt || 0;

  if (remoteTime > localTime) {
    markSynced();
    return { action: 'pulled', data: remote.data };
  }

  await pushToCloud(code, localState);
  return { action: 'pushed', data: localState };
}

let debounceTimer = null;

export function scheduleAutoPush(getState) {
  const code = getSyncCode();
  if (!code || !isSupabaseConfigured()) return;
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    pushToCloud(code, getState()).catch((err) => console.error('Auto-sync push failed', err));
  }, 1500);
}
