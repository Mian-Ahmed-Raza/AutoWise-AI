import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { usePreferences } from '../context/Preferences'
import { formatCount, formatPKR } from '../lib/format'
import { loadCompare, loadGarage, saveCompare, saveGarage } from '../lib/storage'
import { Button, Card, CarMark, Empty } from '../components/ui'

export default function Garage() {
  const { settings } = usePreferences()
  const navigate = useNavigate()
  const [cars, setCars] = useState(loadGarage)
  const money = (value) => formatPKR(value, settings.compactNumbers)

  function remove(id) {
    const next = cars.filter((car) => car.id !== id)
    setCars(next)
    saveGarage(next)
  }

  function compare(car) {
    const next = [car, ...loadCompare().filter((item) => item.id !== car.id)].slice(0, 3)
    saveCompare(next)
    navigate('/compare')
  }

  if (cars.length === 0) {
    return <Empty title="Garage is empty" body="Save a listing from Explore. Favourites stay in this browser and disappear if site data is cleared." action={<Link to="/explore"><Button>Explore cars</Button></Link>} />
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {cars.map((car) => (
        <Card key={car.id} className="flex gap-4 p-4">
          <CarMark />
          <div className="min-w-0 flex-1">
            <Link to={`/explore/${car.id}`} className="font-bold">{car.year} {car.make} {car.model}</Link>
            <p className="mt-1 text-sm text-pine-700">{money(car.price)}</p>
            <p className="mt-1 text-xs text-slate-500">{car.city} · {formatCount(car.mileage)} km</p>
            <div className="mt-3 flex gap-2">
              <Button variant="ghost" onClick={() => compare(car)}>Compare</Button>
              <Button variant="danger" onClick={() => remove(car.id)}>Remove</Button>
            </div>
          </div>
        </Card>
      ))}
    </div>
  )
}
