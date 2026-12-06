import { useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { downloadReport } from '../services/api'
import { usePreferences } from '../context/Preferences'
import { formatDate, formatPKR } from '../lib/format'
import { loadHistory } from '../lib/storage'
import { Button, Card, Empty } from '../components/ui'

export default function Reports() {
  const { settings } = usePreferences()
  const [rows] = useState(loadHistory)
  const [busy, setBusy] = useState('')
  const money = (value) => formatPKR(value, settings.compactNumbers)

  async function download(row) {
    setBusy(row.id)
    try {
      const blob = await downloadReport({
        report_id: row.id,
        predicted_price: row.predicted_price,
        price_low: row.price_low,
        price_high: row.price_high,
        vehicle: row,
        market: row.market,
        similar: row.similar,
      })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `${row.id}.pdf`
      link.click()
      URL.revokeObjectURL(url)
    } catch {
      toast.error('The report could not be generated')
    } finally {
      setBusy('')
    }
  }

  if (rows.length === 0) {
    return <Empty title="No reports yet" body="Run a valuation first. Reports are generated from that estimate and are not stored on the server." action={<Link to="/valuation"><Button>New valuation</Button></Link>} />
  }

  return (
    <div className="space-y-3">
      {rows.map((row) => (
        <Card key={row.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div>
            <p className="font-bold">{row.year} {row.make} {row.model}</p>
            <p className="text-sm text-slate-500">{formatDate(row.created_at)} · {money(row.predicted_price)}</p>
          </div>
          <Button variant="ghost" disabled={busy === row.id} onClick={() => download(row)}>
            {busy === row.id ? 'Preparing…' : 'Download PDF'}
          </Button>
        </Card>
      ))}
    </div>
  )
}
