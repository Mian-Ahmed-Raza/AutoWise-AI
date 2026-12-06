import { useEffect, useState } from 'react'
import { getSystemInfo } from '../services/api'
import { usePreferences } from '../context/Preferences'
import { clearLocalData } from '../lib/storage'
import { Button, Card } from '../components/ui'

export default function Settings() {
  const { settings, update } = usePreferences()
  const [info, setInfo] = useState(null)

  useEffect(() => {
    getSystemInfo().then((res) => setInfo(res.data)).catch(() => setInfo(null))
  }, [])

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="space-y-4 p-5">
        <h2 className="text-lg font-bold">Display</h2>
        <label className="flex items-center justify-between gap-4 text-sm">
          <span>Compact prices (lakhs and crores)</span>
          <input
            type="checkbox"
            checked={settings.compactNumbers}
            onChange={(event) => update({ compactNumbers: event.target.checked })}
          />
        </label>
        <p className="text-sm text-slate-500">Currency is PKR. There is no account, theme switch, or second currency.</p>
        <Button
          variant="danger"
          onClick={() => {
            clearLocalData()
            window.location.reload()
          }}
        >
          Clear garage, history, and comparisons
        </Button>
      </Card>
      <Card className="space-y-3 p-5">
        <h2 className="text-lg font-bold">About this dataset</h2>
        {info ? (
          <>
            <p className="text-sm text-slate-600">{info.dataset}. Analysis listings: {info.counts?.listings?.toLocaleString?.() || '—'}.</p>
            <ul className="list-disc space-y-2 pl-5 text-sm text-slate-600">
              {info.limitations?.map((item) => <li key={item}>{item}</li>)}
            </ul>
            <p className="text-xs text-slate-400">{info.analysis?.note}</p>
          </>
        ) : (
          <p className="text-sm text-slate-500">Dataset details appear when the API is running.</p>
        )}
      </Card>
    </div>
  )
}
