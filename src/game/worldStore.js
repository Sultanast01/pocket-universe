// Worlds the student created from their own notes, saved in the browser.
const KEY = 'pocket-universe:worlds:v1';

export function loadCustomWorlds() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function saveCustomWorlds(worlds) {
  try { localStorage.setItem(KEY, JSON.stringify(worlds)); } catch { /* storage full or private mode */ }
}

// Mission ids must be unique across ALL worlds, because progress is stored by
// mission id. Prefixing with the world id guarantees that.
export function prepareNewWorld(world) {
  return { ...world, missions: world.missions.map((m) => ({ ...m, id: `${world.id}:${m.id}` })) };
}
