import { loadData, saveData } from './storage.js';

let data = loadData();
const listeners = new Set();

export function getState() {
  return data;
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function mutate(updateFn) {
  updateFn(data);
  saveData(data);
  listeners.forEach((listen) => listen());
}
