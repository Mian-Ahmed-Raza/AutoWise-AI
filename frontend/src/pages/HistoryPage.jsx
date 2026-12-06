import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { clearHistory, getHistory } from '../services/api'
import { usePreferences } from '../context/Preferences'
import { formatDate, formatPKR } from '../lib/format'
import { getSessionId, loadHistory, saveHistory } from '../lib/storage'
import { Button, Card, Empty } from '../components/ui'

export default function HistoryPage() {
  const { settings } = usePreferences()
  const [rows, setRows] = useState(loadHistory)
  const [source, setSource] = useState('browser')
  const money = (value) => formatPKR(value, settings.compactNumbers)

  useEffect(() => {
    getHistory(getSessionId())
      .then((res) => {
        if (res.data.status === 'success' && Array.isArray(res.data.history) && res.data.history.length) {
          const serverRows = res.data.history.map((item) => ({
            id: item.id,
            created_at: item.created_at,
            make: item.make,
            model: item.model,
            year: item.year,
            city: item.city,
            mileage: item.mileage,
            engine: item.engine,
            predicted_price: Number(item.predicted_price),
          }))
          setRows(serverRows)
          setSource('database')
        }
      })
      .catch(() => setSource('browser'))
  }, [])

  async function clearAll() {
    saveHistory([])
    setRows([])
    try {
      await clearHistory(getSessionId())
    } catch {
      toast('Cleared in this browser. The database was not reachable.')
      return
    }
    toast.success('History cleared')
  }

  if (rows.length === 0) {
    return <Empty title="No valuations yet" body="Estimates you run are kept in this browser. They are also written to MySQL when that database accepts the connection." />
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">
          {source === 'database'
            ? 'Showing this browser session’s rows from MySQL.'
            : 'MySQL is not available, so this list is stored only in this browser. Another device cannot see it.'}
        </p>
        <Button variant="danger" onClick={clearAll}>Clear</Button>
      </div>
      <Card className="overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="border-b text-left text-slate-400">
              <th className="px-4 py-3">Vehicle</th>
              <th className="px-4 py-3">Estimate</th>
              <th className="px-4 py-3">When</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-b border-slate-50">
                <td className="px-4 py-3 font-semibold">{row.year} {row.make} {row.model}</td>
                <td className="px-4 py-3 text-pine-700">{money(row.predicted_price)}</td>
                <td className="px-4 py-3 text-slate-500">{formatDate(row.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  )
}
