const KEYS = {
  session: 'autowise_session',
  garage: 'autowise_garage',
  history: 'autowise_history',
  settings: 'autowise_settings',
  compare: 'autowise_compare',
}

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw)
  } catch {
    return fallback
  }
}

function write(key, value) {
  localStorage.setItem(key, JSON.stringify(value))
}

export function getSessionId() {
  let id = localStorage.getItem(KEYS.session)
  if (!id) {
    id = `session_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`
    localStorage.setItem(KEYS.session, id)
  }
  return id
}

export function loadSettings() {
  const saved = read(KEYS.settings, {})
  return {
    compactNumbers: saved.compactNumbers !== false,
  }
}

export function saveSettings(settings) {
  write(KEYS.settings, settings)
}

export function loadGarage() {
  const items = read(KEYS.garage, [])
  return Array.isArray(items) ? items : []
}

export function saveGarage(items) {
  write(KEYS.garage, items)
}

export function loadHistory() {
  const items = read(KEYS.history, [])
  return Array.isArray(items) ? items : []
}

export function saveHistory(items) {
  write(KEYS.history, items.slice(0, 50))
}

export function loadCompare() {
  const items = read(KEYS.compare, [])
  return Array.isArray(items) ? items.slice(0, 3) : []
}

export function saveCompare(items) {
  write(KEYS.compare, items.slice(0, 3))
}

export function clearLocalData() {
  localStorage.removeItem(KEYS.garage)
  localStorage.removeItem(KEYS.history)
  localStorage.removeItem(KEYS.compare)
}
