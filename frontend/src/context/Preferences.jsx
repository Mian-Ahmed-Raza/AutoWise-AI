import { createContext, useContext, useMemo, useState } from 'react'
import { loadSettings, saveSettings } from '../lib/storage'

const PreferencesContext = createContext(null)

export function PreferencesProvider({ children }) {
  const [settings, setSettings] = useState(loadSettings)

  const value = useMemo(() => ({
    settings,
    update(partial) {
      setSettings((current) => {
        const next = { ...current, ...partial }
        saveSettings(next)
        return next
      })
    },
  }), [settings])

  return (
    <PreferencesContext.Provider value={value}>
      {children}
    </PreferencesContext.Provider>
  )
}

export function usePreferences() {
  return useContext(PreferencesContext)
}
