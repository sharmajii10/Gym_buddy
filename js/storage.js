const STORAGE_KEY = 'gymBuddy:data';
const SCHEMA_VERSION = 1;

function defaultData() {
  const workoutGroups = [
    { id: 'grp_back', name: 'Back' },
    { id: 'grp_abs', name: 'Abs' },
    { id: 'grp_chest', name: 'Chest' },
    { id: 'grp_triceps', name: 'Triceps' },
    { id: 'grp_shoulders', name: 'Shoulders' },
    { id: 'grp_legs', name: 'Legs' },
    { id: 'grp_biceps', name: 'Biceps' },
  ];

  const exercises = [
    { id: 'ex_lat_pulldown', groupId: 'grp_back', name: 'Lat Pulldown', order: 0 },
    { id: 'ex_cg_pulldown', groupId: 'grp_back', name: 'Close Grip Pulldown', order: 1 },
    { id: 'ex_seated_row', groupId: 'grp_back', name: 'Seated Cable Row', order: 2 },
    { id: 'ex_leg_raise', groupId: 'grp_abs', name: 'Hanging Leg Raise', order: 0 },
    { id: 'ex_bench_press', groupId: 'grp_chest', name: 'Flat Bench Press', order: 0 },
    { id: 'ex_incline_db', groupId: 'grp_chest', name: 'Incline Dumbbell Press', order: 1 },
    { id: 'ex_tricep_pushdown', groupId: 'grp_triceps', name: 'Tricep Pushdown', order: 0 },
    { id: 'ex_ohp', groupId: 'grp_shoulders', name: 'Overhead Press', order: 0 },
    { id: 'ex_squat', groupId: 'grp_legs', name: 'Squat', order: 0 },
    { id: 'ex_leg_press', groupId: 'grp_legs', name: 'Leg Press', order: 1 },
    { id: 'ex_barbell_curl', groupId: 'grp_biceps', name: 'Barbell Curl', order: 0 },
  ];

  const schedule = {
    0: [],
    1: ['grp_back', 'grp_abs'],
    2: ['grp_chest', 'grp_triceps', 'grp_shoulders'],
    3: ['grp_legs'],
    4: ['grp_back', 'grp_biceps'],
    5: ['grp_chest', 'grp_shoulders', 'grp_triceps'],
    6: [],
  };

  return { schemaVersion: SCHEMA_VERSION, workoutGroups, exercises, schedule, logEntries: [] };
}

export function loadData() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    const fresh = defaultData();
    saveData(fresh);
    return fresh;
  }
  try {
    const parsed = JSON.parse(raw);
    if (!parsed.schemaVersion) throw new Error('missing schemaVersion');
    return parsed;
  } catch (err) {
    console.error('Stored data was unreadable, resetting to defaults.', err);
    const fresh = defaultData();
    saveData(fresh);
    return fresh;
  }
}

export function saveData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}
