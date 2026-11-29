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

export function isTimedExercise(exercise) {
  return exercise?.logType === 'timed';
}

export function isDayComplete(state, dateStr) {
  return (state.completedDays || []).includes(dateStr);
}

export function countSetsLoggedOn(state, exerciseIds, dateStr) {
  return state.logEntries.filter((e) => exerciseIds.includes(e.exerciseId) && e.date === dateStr).length;
}

export function isPersonalRecord(state, exerciseId, newSets, excludeLogId = null) {
  const exercise = getExercise(state, exerciseId);
  const timed = isTimedExercise(exercise);
  const field = timed ? 'seconds' : 'weight';

  const prevEntries = state.logEntries.filter(
    (e) => e.exerciseId === exerciseId && e.id !== excludeLogId
  );
  if (prevEntries.length === 0) return false;

  const prevMax = prevEntries.flatMap((e) => e.sets).reduce((max, s) => Math.max(max, s[field] || 0), 0);
  const newMax = newSets.reduce((max, s) => Math.max(max, s[field] || 0), 0);
  return newMax > prevMax;
}
