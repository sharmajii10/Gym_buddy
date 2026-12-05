export function makeId(prefix) {
  return `${prefix}_${crypto.randomUUID()}`;
}

export function getGroupsForWeekday(state, weekday) {
  const ids = state.schedule[weekday] || [];
  return ids
    .map((id) => state.workoutGroups.find((g) => g.id === id && !g.deleted))
    .filter(Boolean);
}

export function getExercisesForGroup(state, groupId) {
  return state.exercises
    .filter((e) => e.groupId === groupId && !e.deleted)
    .sort((a, b) => a.order - b.order);
}

// Same as getExercisesForGroup, but narrowed to whichever exercises are picked
// for this specific weekday, if the user has customized that day (otherwise
// every exercise in the group applies, same as before this existed).
export function getExercisesForGroupOnDay(state, groupId, weekday) {
  const all = getExercisesForGroup(state, groupId);
  const override = state.dayExerciseOverrides?.[weekday]?.[groupId];
  if (!override) return all;
  const includedIds = new Set(override);
  return all.filter((ex) => includedIds.has(ex.id));
}

// One-day-only skip: hides an exercise from Today for a specific date without
// touching the permanent per-weekday schedule. Distinct from dayExerciseOverrides.
export function isSkippedToday(state, exerciseId, dateStr) {
  return (state.skippedExercises?.[dateStr] || []).includes(exerciseId);
}

export function getPreviousSession(state, exerciseId, beforeDate) {
  return (
    state.logEntries
      .filter((e) => e.exerciseId === exerciseId && e.date < beforeDate)
      .sort((a, b) => b.timestamp - a.timestamp)[0] ?? null
  );
}

export function getTodaysEntries(state, exerciseId, dateStr) {
  return state.logEntries
    .filter((e) => e.exerciseId === exerciseId && e.date === dateStr)
    .sort((a, b) => a.timestamp - b.timestamp);
}

export function getHistoryForExercise(state, exerciseId) {
  return state.logEntries
    .filter((e) => e.exerciseId === exerciseId)
    .sort((a, b) => b.timestamp - a.timestamp);
}

export function getExercise(state, exerciseId) {
  return state.exercises.find((e) => e.id === exerciseId) ?? null;
}

export function getLogEntry(state, logId) {
  return state.logEntries.find((e) => e.id === logId) ?? null;
}

// Three log types: 'strength' (weight + reps), 'bodyweight' (reps only),
// 'timed' (duration only, e.g. a plank hold).
export function getLogType(exercise) {
  return exercise?.logType || 'strength';
}

export function isTimedExercise(exercise) {
  return getLogType(exercise) === 'timed';
}

export function isBodyweightExercise(exercise) {
  return getLogType(exercise) === 'bodyweight';
}

// The field each log type compares for "personal record" / top-value purposes.
export function topValueField(logType) {
  if (logType === 'timed') return 'seconds';
  if (logType === 'bodyweight') return 'reps';
  return 'weight';
}

// Single shared formatter so a set reads the same way everywhere: on Today,
// in History, and in the progress chart. Weight-first ("80kg × 8"), matching
// the brand voice guide's own example phrasing.
export function formatSets(sets, logType) {
  if (logType === 'timed') return sets.map((s) => `${s.seconds}s`).join(', ');
  if (logType === 'bodyweight') return sets.map((s) => `${s.reps} reps`).join(', ');
  return sets.map((s) => `${s.weight}${s.unit} × ${s.reps}`).join(', ');
}

export function formatShortDate(dateStr) {
  const d = new Date(`${dateStr}T00:00:00`);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

// "Friday, December 5" — used for the calendar's day-summary header.
export function formatLongDate(dateStr) {
  const d = new Date(`${dateStr}T00:00:00`);
  return d.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
}

// Every date (string) that has at least one logged set, for marking a
// calendar's day cells.
export function getTrainedDates(state) {
  return new Set(state.logEntries.map((e) => e.date));
}

// What was logged on a given date, grouped by muscle group then exercise, for
// the Progress calendar's day-summary panel.
export function getLogSummaryForDate(state, dateStr) {
  const entries = state.logEntries.filter((e) => e.date === dateStr);
  const byExercise = new Map();
  entries.forEach((entry) => {
    if (!byExercise.has(entry.exerciseId)) byExercise.set(entry.exerciseId, []);
    byExercise.get(entry.exerciseId).push(entry);
  });

  const byGroup = new Map();
  byExercise.forEach((exerciseEntries, exerciseId) => {
    const exercise = getExercise(state, exerciseId);
    if (!exercise) return;
    const group = state.workoutGroups.find((g) => g.id === exercise.groupId);
    const groupId = group?.id ?? 'other';
    const groupName = group?.name ?? 'Other';
    if (!byGroup.has(groupId)) byGroup.set(groupId, { groupName, exercises: [] });
    byGroup.get(groupId).exercises.push({
      exerciseId,
      name: exercise.name,
      logType: getLogType(exercise),
      sets: exerciseEntries.flatMap((e) => e.sets),
    });
  });

  return [...byGroup.values()];
}

export function isDayComplete(state, dateStr) {
  return (state.completedDays || []).includes(dateStr);
}

export function countSetsLoggedOn(state, exerciseIds, dateStr) {
  return state.logEntries.filter((e) => exerciseIds.includes(e.exerciseId) && e.date === dateStr).length;
}

// Summary stats for the Complete Workout banner: sets logged today and how
// many distinct exercises they span.
export function getTodaySummary(state, exerciseIds, dateStr) {
  const entries = state.logEntries.filter((e) => exerciseIds.includes(e.exerciseId) && e.date === dateStr);
  const exercisesTouched = new Set(entries.map((e) => e.exerciseId));
  return { sets: entries.length, exercises: exercisesTouched.size };
}

export function isPersonalRecord(state, exerciseId, newSets, excludeLogId = null) {
  const exercise = getExercise(state, exerciseId);
  const field = topValueField(getLogType(exercise));

  const prevEntries = state.logEntries.filter(
    (e) => e.exerciseId === exerciseId && e.id !== excludeLogId
  );
  if (prevEntries.length === 0) return false;

  const prevMax = prevEntries.flatMap((e) => e.sets).reduce((max, s) => Math.max(max, s[field] || 0), 0);
  const newMax = newSets.reduce((max, s) => Math.max(max, s[field] || 0), 0);
  return newMax > prevMax;
}
