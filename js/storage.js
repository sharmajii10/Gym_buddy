const STORAGE_KEY = 'gymBuddy:data';
const SCHEMA_VERSION = 4; // v2: real exercise list. v3: Cable Fly. v4: bodyweight exercise type.

// Exercises that should move from the default 'strength' (weight + reps) type
// to 'bodyweight' (reps only) — applied as a targeted patch during migration so
// it doesn't require wiping anyone's customized exercises/groups/schedule.
const BODYWEIGHT_EXERCISE_IDS = ['ex_pullups', 'ex_russian_twist', 'ex_crunches', 'ex_dips_nonweighted'];

function defaultData() {
  const workoutGroups = [
    { id: 'grp_back', name: 'Back' },
    { id: 'grp_abs', name: 'Abs' },
    { id: 'grp_chest', name: 'Chest' },
    { id: 'grp_shoulders', name: 'Shoulders' },
    { id: 'grp_triceps', name: 'Triceps' },
    { id: 'grp_biceps', name: 'Biceps' },
    { id: 'grp_legs', name: 'Legs' },
    { id: 'grp_kettlebell', name: 'Kettlebell' },
  ];

  const exercises = [
    // Back
    { id: 'ex_lat_pulldown', groupId: 'grp_back', name: 'Lat Pulldown', order: 0 },
    { id: 'ex_pullups', groupId: 'grp_back', name: 'Pullups', order: 1, logType: 'bodyweight' },
    { id: 'ex_cg_pulldown', groupId: 'grp_back', name: 'Close Grip Pulldown', order: 2 },
    { id: 'ex_bent_row', groupId: 'grp_back', name: 'Bent Row', order: 3 },
    { id: 'ex_straight_arm_hybrid', groupId: 'grp_back', name: 'Straight Arm Hybrid', order: 4 },
    { id: 'ex_shrugs', groupId: 'grp_back', name: 'Shrugs', order: 5 },
    { id: 'ex_wide_grip_row', groupId: 'grp_back', name: 'Wide Grip Row', order: 6 },
    { id: 'ex_close_grip_row', groupId: 'grp_back', name: 'Close Grip Row', order: 7 },
    // Abs
    { id: 'ex_crunches', groupId: 'grp_abs', name: 'Crunches', order: 0, logType: 'bodyweight' },
    { id: 'ex_hollow_hold', groupId: 'grp_abs', name: 'Hollow Hold', order: 1, logType: 'timed' },
    { id: 'ex_russian_twist', groupId: 'grp_abs', name: 'Russian Twist', order: 2, logType: 'bodyweight' },
    // Chest
    { id: 'ex_incline_press', groupId: 'grp_chest', name: 'Incline Press', order: 0 },
    { id: 'ex_flat_press', groupId: 'grp_chest', name: 'Flat Press', order: 1 },
    { id: 'ex_pec_deck_fly', groupId: 'grp_chest', name: 'Pec Deck Fly', order: 2 },
    { id: 'ex_cable_fly', groupId: 'grp_chest', name: 'Cable Fly', order: 3 },
    // Shoulders
    { id: 'ex_ohp', groupId: 'grp_shoulders', name: 'Overhead Shoulder Press', order: 0 },
    { id: 'ex_lateral_raise_db', groupId: 'grp_shoulders', name: 'Lateral Raise (Dumbbell)', order: 1 },
    { id: 'ex_lateral_raise_machine', groupId: 'grp_shoulders', name: 'Lateral Raise (Machine)', order: 2 },
    { id: 'ex_rear_delt', groupId: 'grp_shoulders', name: 'Rear Delt', order: 3 },
    // Triceps
    { id: 'ex_tricep_pushdown', groupId: 'grp_triceps', name: 'Tricep Pushdown', order: 0 },
    { id: 'ex_tricep_overhead', groupId: 'grp_triceps', name: 'Tricep Overhead', order: 1 },
    { id: 'ex_tricep_kickback', groupId: 'grp_triceps', name: 'Tricep Kickback (Single Arm)', order: 2 },
    { id: 'ex_dips_weighted', groupId: 'grp_triceps', name: 'Dips (Weighted)', order: 3 },
    { id: 'ex_dips_nonweighted', groupId: 'grp_triceps', name: 'Dips (Non-weighted)', order: 4, logType: 'bodyweight' },
    // Biceps
    { id: 'ex_bicep_curls', groupId: 'grp_biceps', name: 'Bicep Curls', order: 0 },
    { id: 'ex_hammer_curls', groupId: 'grp_biceps', name: 'Hammer Curls', order: 1 },
    { id: 'ex_barbell_curls', groupId: 'grp_biceps', name: 'Barbell Curls', order: 2 },
    { id: 'ex_preacher_curls', groupId: 'grp_biceps', name: 'Preacher Curls', order: 3 },
    // Legs
    { id: 'ex_leg_press', groupId: 'grp_legs', name: 'Leg Press', order: 0 },
    { id: 'ex_rdl', groupId: 'grp_legs', name: 'RDL', order: 1 },
    { id: 'ex_bulgarian_split_squat', groupId: 'grp_legs', name: 'Bulgarian Split Squat', order: 2 },
    { id: 'ex_hip_thrust', groupId: 'grp_legs', name: 'Hip Thrust', order: 3 },
    { id: 'ex_lying_leg_curl', groupId: 'grp_legs', name: 'Lying Leg Curl', order: 4 },
    { id: 'ex_leg_extension', groupId: 'grp_legs', name: 'Leg Extension', order: 5 },
    { id: 'ex_calf_raises', groupId: 'grp_legs', name: 'Calf Raises', order: 6 },
    // Kettlebell
    { id: 'ex_kettlebell_workout', groupId: 'grp_kettlebell', name: 'Kettlebell Workout', order: 0 },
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

  return {
    schemaVersion: SCHEMA_VERSION,
    workoutGroups,
    exercises,
    schedule,
    dayExerciseOverrides: {},
    skippedExercises: {},
    logEntries: [],
    completedDays: [],
  };
}

// Merge-based migration: keeps everything the user already has (custom
// exercises, schedule, per-day overrides) and only adds whatever's missing by
// id from the current defaults, plus any targeted field patches (like the
// bodyweight reclassification below). A full replace was fine back when this
// was all still placeholder data; it isn't once real customization exists.
function migrate(oldData) {
  const fresh = defaultData();

  const existingGroupIds = new Set((oldData.workoutGroups || []).map((g) => g.id));
  const workoutGroups = [
    ...(oldData.workoutGroups || []),
    ...fresh.workoutGroups.filter((g) => !existingGroupIds.has(g.id)),
  ];

  const existingExerciseIds = new Set((oldData.exercises || []).map((e) => e.id));
  const exercises = [
    ...(oldData.exercises || []).map((ex) =>
      BODYWEIGHT_EXERCISE_IDS.includes(ex.id) && ex.logType !== 'bodyweight'
        ? { ...ex, logType: 'bodyweight' }
        : ex
    ),
    ...fresh.exercises.filter((e) => !existingExerciseIds.has(e.id)),
  ];

  const migrated = {
    schemaVersion: SCHEMA_VERSION,
    workoutGroups,
    exercises,
    schedule: oldData.schedule || fresh.schedule,
    dayExerciseOverrides: oldData.dayExerciseOverrides || {},
    skippedExercises: oldData.skippedExercises || {},
    logEntries: oldData.logEntries || [],
    completedDays: oldData.completedDays || [],
  };
  saveData(migrated);
  return migrated;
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
    if (parsed.schemaVersion < SCHEMA_VERSION) {
      return migrate(parsed);
    }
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
