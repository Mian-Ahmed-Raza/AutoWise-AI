import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { downloadReport, getFilters, predictPrice } from '../services/api'
import { usePreferences } from '../context/Preferences'
import { formatCount, formatPKR } from '../lib/format'
import { getSessionId, loadHistory, saveHistory } from '../lib/storage'
import { Button, Card, Field, controlClass } from '../components/ui'

const EMPTY = {
  make: '', model: '', year: '', engine: '', mileage: '', city: '',
  transmission: '', fuel: '', body: '', registered: '',
}

export default function Valuation() {
  const { settings } = usePreferences()
  const [params] = useSearchParams()
  const [filters, setFilters] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const money = (value) => formatPKR(value, settings.compactNumbers)

  useEffect(() => {
    getFilters().then((res) => setFilters(res.data)).catch(() => toast.error('Could not load vehicle options'))
  }, [])

  useEffect(() => {
    const next = { ...EMPTY }
    Object.keys(EMPTY).forEach((key) => {
      if (params.get(key)) next[key] = params.get(key)
    })
    if (Object.values(next).some(Boolean)) setForm(next)
  }, [params])

  const models = filters?.models_by_make?.[form.make] || []

  function setField(key, value) {
    setForm((current) => ({ ...current, [key]: value, ...(key === 'make' ? { model: '' } : {}) }))
  }

  async function onSubmit(event) {
    event.preventDefault()
    setLoading(true)
    try {
      const payload = { ...form, session_id: getSessionId() }
      const res = await predictPrice(payload)
      if (res.data.status !== 'success') {
        toast.error(res.data.message || 'Prediction failed')
        return
      }
      const record = {
        id: `val_${Date.now()}`,
        created_at: new Date().toISOString(),
        ...form,
        predicted_price: res.data.predicted_price,
        price_low: res.data.price_low,
        price_high: res.data.price_high,
        model_name: res.data.model_name,
        market: res.data.market,
        similar: res.data.similar,
      }
      setResult(record)
      saveHistory([record, ...loadHistory()])
      toast.success('Valuation saved in this browser')
    } catch (error) {
      const message = error.response?.data?.message || 'Prediction failed'
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }

  async function onDownload() {
    if (!result) return
    try {
      const blob = await downloadReport({
        report_id: result.id,
        predicted_price: result.predicted_price,
        price_low: result.price_low,
        price_high: result.price_high,
        vehicle: result,
        market: result.market,
        similar: result.similar,
      })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `${result.make}-${result.model}-valuation.pdf`
      link.click()
      URL.revokeObjectURL(url)
    } catch {
      toast.error('Could not build the PDF')
    }
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
      <Card className="p-6">
        <h2 className="text-xl font-extrabold">Estimate a listing price</h2>
        <p className="mt-1 text-sm text-slate-500">The model uses the same features it was trained on. Condition is not one of them.</p>
        <form onSubmit={onSubmit} className="mt-6 grid gap-4 sm:grid-cols-2">
          <Field label="Manufacturer">
            <select required className={controlClass} value={form.make} onChange={(e) => setField('make', e.target.value)}>
              <option value="">Select</option>
              {filters?.makes?.map((make) => <option key={make}>{make}</option>)}
            </select>
          </Field>
          <Field label="Model">
            <select required disabled={!form.make} className={controlClass} value={form.model} onChange={(e) => setField('model', e.target.value)}>
              <option value="">Select</option>
              {models.map((model) => <option key={model}>{model}</option>)}
            </select>
          </Field>
          <Field label="Year">
            <select required className={controlClass} value={form.year} onChange={(e) => setField('year', e.target.value)}>
              <option value="">Select</option>
              {filters?.years?.filter((year) => year >= 1990 && year <= 2026).sort((a, b) => b - a).map((year) => <option key={year}>{year}</option>)}
            </select>
          </Field>
          <Field label="Engine" hint="cc">
            <input required type="number" min="1" max="5000" className={controlClass} value={form.engine} onChange={(e) => setField('engine', e.target.value)} />
          </Field>
          <Field label="Mileage" hint="km">
            <input required type="number" min="1" max="500000" className={controlClass} value={form.mileage} onChange={(e) => setField('mileage', e.target.value)} />
          </Field>
          <Field label="City">
            <select required className={controlClass} value={form.city} onChange={(e) => setField('city', e.target.value)}>
              <option value="">Select</option>
              {filters?.cities?.map((city) => <option key={city}>{city}</option>)}
            </select>
          </Field>
          <Field label="Transmission">
            <select className={controlClass} value={form.transmission} onChange={(e) => setField('transmission', e.target.value)}>
              <option value="">Unknown</option>
              {filters?.transmissions?.map((item) => <option key={item}>{item}</option>)}
            </select>
          </Field>
          <Field label="Fuel">
            <select className={controlClass} value={form.fuel} onChange={(e) => setField('fuel', e.target.value)}>
              <option value="">Unknown</option>
              {filters?.fuels?.map((item) => <option key={item}>{item}</option>)}
            </select>
          </Field>
          <Field label="Body">
            <select className={controlClass} value={form.body} onChange={(e) => setField('body', e.target.value)}>
              <option value="">Unknown</option>
              {filters?.bodies?.map((item) => <option key={item}>{item}</option>)}
            </select>
          </Field>
          <Field label="Registered in">
            <select className={controlClass} value={form.registered} onChange={(e) => setField('registered', e.target.value)}>
              <option value="">Unknown</option>
              {filters?.registrations?.map((item) => <option key={item}>{item}</option>)}
            </select>
          </Field>
          <div className="sm:col-span-2">
            <Button type="submit" disabled={loading} className="w-full sm:w-auto">
              {loading ? 'Estimating…' : 'Estimate price'}
            </Button>
          </div>
        </form>
      </Card>

      <Card className="p-6">
        {!result ? (
          <div className="flex h-full min-h-64 flex-col justify-center">
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-pine-600">Result</p>
            <h3 className="mt-2 text-xl font-bold">Waiting for a vehicle</h3>
            <p className="mt-2 text-sm text-slate-500">The estimate, error band, and similar listings will appear here.</p>
          </div>
        ) : (
          <div>
            <p className="text-sm text-slate-500">{result.year} {result.make} {result.model}</p>
            <p className="mt-2 text-3xl font-extrabold text-pine-700">{money(result.predicted_price)}</p>
            <p className="mt-2 text-sm text-slate-500">
              Typical absolute error band {money(result.price_low)} – {money(result.price_high)}. This is the test-set MAE around the prediction, not a guaranteed range.
            </p>
            <p className="mt-3 text-xs text-slate-400">Model: {result.model_name}. R² describes variance explained, not accuracy.</p>
            {result.market && (
              <div className="mt-5 rounded-xl bg-mist p-4 text-sm">
                <p className="font-semibold">Same model in the dataset</p>
                <p className="mt-1 text-slate-600">{formatCount(result.market.count)} listings. Median {money(result.market.median_price)}. Middle half {money(result.market.p25)} – {money(result.market.p75)}.</p>
              </div>
            )}
            {result.similar?.length > 0 && (
              <ul className="mt-4 space-y-2 text-sm">
                {result.similar.slice(0, 3).map((item) => (
                  <li key={item.id} className="flex justify-between gap-3 border-b border-slate-100 py-2">
                    <span>{item.year} · {item.city}</span>
                    <span className="font-semibold">{money(item.price)}</span>
                  </li>
                ))}
              </ul>
            )}
            <Button variant="ghost" className="mt-5" onClick={onDownload}>Download PDF</Button>
          </div>
        )}
      </Card>
    </div>
  )
}
