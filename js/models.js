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

export function getLastSession(state, exerciseId, excludeLogId = null) {
  return (
    state.logEntries
      .filter((e) => e.exerciseId === exerciseId && e.id !== excludeLogId)
      .sort((a, b) => b.timestamp - a.timestamp)[0] ?? null
  );
}

export function getHistoryForExercise(state, exerciseId) {
  return state.logEntries
    .filter((e) => e.exerciseId === exerciseId)
    .sort((a, b) => b.timestamp - a.timestamp);
}

export function isPersonalRecord(state, exerciseId, newSets, excludeLogId = null) {
  const prevEntries = state.logEntries.filter(
    (e) => e.exerciseId === exerciseId && e.id !== excludeLogId
  );
  if (prevEntries.length === 0) return false;
  const prevMax = prevEntries.flatMap((e) => e.sets).reduce((max, s) => Math.max(max, s.weight), 0);
  const newMax = newSets.reduce((max, s) => Math.max(max, s.weight), 0);
  return newMax > prevMax;
}
