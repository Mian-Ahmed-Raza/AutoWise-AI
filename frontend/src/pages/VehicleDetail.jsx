import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { getVehicle } from '../services/api'
import { usePreferences } from '../context/Preferences'
import { formatCount, formatPKR } from '../lib/format'
import { loadCompare, loadGarage, saveCompare, saveGarage } from '../lib/storage'
import { Button, Card, CarMark, Empty } from '../components/ui'

export default function VehicleDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { settings } = usePreferences()
  const [payload, setPayload] = useState(null)
  const [error, setError] = useState('')
  const money = (value) => formatPKR(value, settings.compactNumbers)

  useEffect(() => {
    getVehicle(id).then((res) => setPayload(res.data)).catch(() => setError('This listing was not found in the analysis set.'))
  }, [id])

  if (error) return <Empty title="Listing unavailable" body={error} />
  if (!payload?.vehicle) return <Card className="h-48 animate-pulse" />

  const car = payload.vehicle
  const facts = [
    ['Listed price', money(car.price)],
    ['Year', car.year],
    ['Mileage', `${formatCount(car.mileage)} km`],
    ['Engine', car.engine ? `${formatCount(car.engine)} cc` : '—'],
    ['City', car.city || '—'],
    ['Transmission', car.transmission || '—'],
    ['Fuel', car.fuel || '—'],
    ['Body', car.body || '—'],
    ['Colour', car.color || '—'],
    ['Registered', car.registered || '—'],
    ['Assembly', car.assembly || 'Not stated'],
  ]

  function saveFavourite() {
    const garage = loadGarage()
    if (garage.some((item) => item.id === car.id)) {
      toast('Already in My Garage')
      return
    }
    saveGarage([car, ...garage])
    toast.success('Saved in this browser')
  }

  function addCompare() {
    const current = loadCompare().filter((item) => item.id !== car.id)
    saveCompare([car, ...current].slice(0, 3))
    navigate('/compare')
  }

  const valuationQuery = new URLSearchParams({
    make: car.make || '',
    model: car.model || '',
    year: car.year || '',
    engine: car.engine || '',
    mileage: car.mileage || '',
    city: car.city || '',
    transmission: car.transmission || '',
    fuel: car.fuel || '',
    body: car.body || '',
    registered: car.registered || '',
  })

  return (
    <div className="space-y-6">
      <Card className="flex flex-col gap-6 p-6 md:flex-row md:items-center">
        <CarMark className="h-24 w-24" />
        <div className="flex-1">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">Dataset listing {car.id}</p>
          <h2 className="mt-1 text-2xl font-extrabold">{car.year} {car.make} {car.model}</h2>
          <p className="mt-2 text-sm text-slate-500">The mark is a generic illustration. The dataset does not include photographs.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to={`/valuation?${valuationQuery.toString()}`}><Button>Estimate value</Button></Link>
          <Button variant="ghost" onClick={saveFavourite}>Save</Button>
          <Button variant="ghost" onClick={addCompare}>Compare</Button>
        </div>
      </Card>
      <Card className="grid gap-px overflow-hidden bg-slate-100 sm:grid-cols-2">
        {facts.map(([label, value]) => (
          <div key={label} className="bg-white px-5 py-4">
            <p className="text-xs text-slate-400">{label}</p>
            <p className="mt-1 font-semibold">{value}</p>
          </div>
        ))}
      </Card>
      <div>
        <h3 className="mb-3 font-bold">Nearby listings</h3>
        <div className="grid gap-3 md:grid-cols-2">
          {payload.similar?.map((item) => (
            <Link key={item.id} to={`/explore/${item.id}`}>
              <Card className="flex items-center justify-between p-4">
                <div>
                  <p className="font-semibold">{item.year} {item.make} {item.model}</p>
                  <p className="text-sm text-slate-500">{item.city} · {formatCount(item.mileage)} km</p>
                </div>
                <p className="font-bold text-pine-700">{money(item.price)}</p>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
