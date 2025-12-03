export const STORAGE_KEY = "task-manager-data";

export function saveToStorage(data: any) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function loadFromStorage() {
  const data = localStorage.getItem(STORAGE_KEY);
  return data ? JSON.parse(data) : null;
}

export function clearStorage() {
  const confirmed = window.confirm("Очистить всё хранилище?");
  if (confirmed) {
    localStorage.removeItem(STORAGE_KEY);
  }
}
