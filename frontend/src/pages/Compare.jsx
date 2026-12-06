import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { compareVehicles, getFilters } from '../services/api'
import { usePreferences } from '../context/Preferences'
import { formatCount, formatPKR } from '../lib/format'
import { loadCompare, saveCompare } from '../lib/storage'
import { Button, Card, Empty, Field, controlClass } from '../components/ui'

const BLANK = { make: '', model: '', year: '', engine: '', mileage: '', city: '', transmission: '', fuel: '' }

export default function Compare() {
  const { settings } = usePreferences()
  const [filters, setFilters] = useState(null)
  const [saved, setSaved] = useState(loadCompare)
  const [forms, setForms] = useState([BLANK, BLANK])
  const [rows, setRows] = useState(null)
  const [loading, setLoading] = useState(false)
  const money = (value) => formatPKR(value, settings.compactNumbers)

  useEffect(() => {
    getFilters().then((res) => setFilters(res.data)).catch(() => {})
    if (saved.length >= 2) {
      setForms(saved.slice(0, 3).map((car) => ({
        make: car.make, model: car.model, year: car.year, engine: car.engine,
        mileage: car.mileage, city: car.city, transmission: car.transmission || '', fuel: car.fuel || '',
      })))
    }
  }, [])

  function updateForm(index, key, value) {
    setForms((current) => current.map((item, itemIndex) => (
      itemIndex === index ? { ...item, [key]: value, ...(key === 'make' ? { model: '' } : {}) } : item
    )))
  }

  async function run() {
    const vehicles = forms.filter((item) => item.make && item.model && item.year && item.engine && item.mileage && item.city)
    if (vehicles.length < 2) {
      toast.error('Enter at least two complete vehicles')
      return
    }
    setLoading(true)
    try {
      const res = await compareVehicles(vehicles.slice(0, 3))
      setRows(res.data.comparison || [])
      saveCompare(vehicles.slice(0, 3).map((item, index) => ({ id: `manual-${index}`, ...item })))
    } catch {
      toast.error('Comparison failed')
    } finally {
      setLoading(false)
    }
  }

  function removeSaved(id) {
    const next = saved.filter((item) => item.id !== id)
    setSaved(next)
    saveCompare(next)
  }

  return (
    <div className="space-y-6">
      {saved.length > 0 && (
        <Card className="p-4">
          <p className="text-sm font-semibold">Saved for comparison</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {saved.map((car) => (
              <button key={car.id} onClick={() => removeSaved(car.id)} className="rounded-full bg-mist px-3 py-1 text-sm">
                {car.year} {car.make} {car.model} ×
              </button>
            ))}
          </div>
        </Card>
      )}
      <div className="grid gap-4 lg:grid-cols-3">
        {forms.map((form, index) => (
          <Card key={index} className="space-y-3 p-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold">Vehicle {index + 1}</h2>
              {forms.length > 2 && <button className="text-xs text-slate-400" onClick={() => setForms(forms.filter((_, i) => i !== index))}>Remove</button>}
            </div>
            <Field label="Manufacturer">
              <select className={controlClass} value={form.make} onChange={(e) => updateForm(index, 'make', e.target.value)}>
                <option value="">Select</option>
                {filters?.makes?.map((make) => <option key={make}>{make}</option>)}
              </select>
            </Field>
            <Field label="Model">
              <select className={controlClass} value={form.model} onChange={(e) => updateForm(index, 'model', e.target.value)}>
                <option value="">Select</option>
                {(filters?.models_by_make?.[form.make] || []).map((model) => <option key={model}>{model}</option>)}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <input className={controlClass} placeholder="Year" value={form.year} onChange={(e) => updateForm(index, 'year', e.target.value)} />
              <input className={controlClass} placeholder="Engine cc" value={form.engine} onChange={(e) => updateForm(index, 'engine', e.target.value)} />
              <input className={controlClass} placeholder="Mileage" value={form.mileage} onChange={(e) => updateForm(index, 'mileage', e.target.value)} />
              <input className={controlClass} placeholder="City" value={form.city} onChange={(e) => updateForm(index, 'city', e.target.value)} />
            </div>
          </Card>
        ))}
      </div>
      <div className="flex gap-2">
        <Button onClick={run} disabled={loading}>{loading ? 'Comparing…' : 'Compare'}</Button>
        {forms.length < 3 && <Button variant="ghost" onClick={() => setForms([...forms, BLANK])}>Add a third</Button>}
      </div>
      {!rows && <Empty title="No comparison yet" body="Choose up to three vehicles. The table shows the model estimate beside the dataset median for that model. It does not pick a winner." />}
      {rows && (
        <Card className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-left text-slate-400">
                <th className="px-4 py-3 font-medium">Attribute</th>
                {rows.map((_, index) => <th key={index} className="px-4 py-3 font-medium">Vehicle {index + 1}</th>)}
              </tr>
            </thead>
            <tbody>
              {[
                ['Vehicle', (row) => `${row.vehicle.make} ${row.vehicle.model}`],
                ['Year', (row) => row.vehicle.year],
                ['Mileage', (row) => `${formatCount(row.vehicle.mileage)} km`],
                ['Engine', (row) => `${formatCount(row.vehicle.engine)} cc`],
                ['City', (row) => row.vehicle.city],
                ['Predicted price', (row) => money(row.prediction?.predicted_price)],
                ['Dataset median', (row) => money(row.market_data?.median_price)],
                ['Dataset listings', (row) => formatCount(row.market_data?.count)],
              ].map(([label, read]) => (
                <tr key={label} className="border-b border-slate-50">
                  <td className="px-4 py-3 font-semibold">{label}</td>
                  {rows.map((row, index) => <td key={index} className="px-4 py-3">{read(row)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="px-4 py-3 text-xs text-slate-400">
            A lower prediction is not automatically better value. Mileage, year, and city are shown so you can judge the difference yourself.
            <Link to="/explore" className="ml-2 font-semibold text-pine-700">Browse listings</Link>
          </p>
        </Card>
      )}
    </div>
  )
}
