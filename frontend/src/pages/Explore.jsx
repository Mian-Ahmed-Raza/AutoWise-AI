import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { getFilters, searchVehicles } from '../services/api'
import { usePreferences } from '../context/Preferences'
import { formatCount, formatPKR } from '../lib/format'
import { Button, Card, CarMark, Empty, Field, Skeleton, controlClass } from '../components/ui'

export default function Explore() {
  const { settings } = usePreferences()
  const [params, setParams] = useSearchParams()
  const [filters, setFilters] = useState(null)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const money = (value) => formatPKR(value, settings.compactNumbers)

  const query = {
    q: params.get('q') || '',
    make: params.get('make') || '',
    model: params.get('model') || '',
    city: params.get('city') || '',
    fuel: params.get('fuel') || '',
    transmission: params.get('transmission') || '',
    year_min: params.get('year_min') || '',
    year_max: params.get('year_max') || '',
    price_min: params.get('price_min') || '',
    price_max: params.get('price_max') || '',
    sort: params.get('sort') || 'price_asc',
    page: params.get('page') || '1',
    page_size: 12,
  }

  useEffect(() => {
    getFilters().then((res) => setFilters(res.data)).catch(() => {})
  }, [])

  useEffect(() => {
    setError('')
    setData(null)
    const handle = setTimeout(() => {
      searchVehicles(query)
        .then((res) => setData(res.data))
        .catch(() => setError('The catalogue could not be loaded.'))
    }, 250)
    return () => clearTimeout(handle)
  }, [params])

  function update(partial, resetPage = true) {
    const next = new URLSearchParams(params)
    Object.entries(partial).forEach(([key, value]) => {
      if (value) next.set(key, value)
      else next.delete(key)
    })
    if (resetPage) next.set('page', '1')
    setParams(next)
  }

  const models = filters?.models_by_make?.[query.make] || []

  return (
    <div className="space-y-5">
      <Card className="grid gap-3 p-4 md:grid-cols-4">
        <Field label="Search">
          <input className={controlClass} value={query.q} placeholder="Toyota Corolla" onChange={(e) => update({ q: e.target.value })} />
        </Field>
        <Field label="Manufacturer">
          <select className={controlClass} value={query.make} onChange={(e) => update({ make: e.target.value, model: '' })}>
            <option value="">Any</option>
            {filters?.makes?.map((make) => <option key={make}>{make}</option>)}
          </select>
        </Field>
        <Field label="Model">
          <select className={controlClass} value={query.model} disabled={!query.make} onChange={(e) => update({ model: e.target.value })}>
            <option value="">Any</option>
            {models.map((model) => <option key={model}>{model}</option>)}
          </select>
        </Field>
        <Field label="City">
          <select className={controlClass} value={query.city} onChange={(e) => update({ city: e.target.value })}>
            <option value="">Any</option>
            {filters?.cities?.map((city) => <option key={city}>{city}</option>)}
          </select>
        </Field>
        <Field label="Year from">
          <input className={controlClass} type="number" value={query.year_min} onChange={(e) => update({ year_min: e.target.value })} />
        </Field>
        <Field label="Year to">
          <input className={controlClass} type="number" value={query.year_max} onChange={(e) => update({ year_max: e.target.value })} />
        </Field>
        <Field label="Fuel">
          <select className={controlClass} value={query.fuel} onChange={(e) => update({ fuel: e.target.value })}>
            <option value="">Any</option>
            {filters?.fuels?.map((fuel) => <option key={fuel}>{fuel}</option>)}
          </select>
        </Field>
        <Field label="Sort">
          <select className={controlClass} value={query.sort} onChange={(e) => update({ sort: e.target.value })}>
            <option value="price_asc">Price, low to high</option>
            <option value="price_desc">Price, high to low</option>
            <option value="year_desc">Newest year</option>
            <option value="mileage_asc">Lowest mileage</option>
          </select>
        </Field>
      </Card>

      {error && <Empty title="Catalogue unavailable" body={error} />}
      {!data && !error && (
        <div className="grid gap-4 md:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => <Skeleton key={index} className="h-40" />)}
        </div>
      )}
      {data && data.results.length === 0 && <Empty title="No listings match" body="Widen the filters. The catalogue only includes rows that pass the documented validity rules." />}
      {data && data.results.length > 0 && (
        <>
          <p className="text-sm text-slate-500">{formatCount(data.total)} listings · page {data.page} of {data.pages}</p>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {data.results.map((car) => (
              <Link key={car.id} to={`/explore/${car.id}`}>
                <Card className="flex gap-4 p-4 transition hover:-translate-y-0.5">
                  <CarMark />
                  <div className="min-w-0">
                    <p className="truncate font-bold">{car.year} {car.make} {car.model}</p>
                    <p className="mt-1 text-sm text-pine-700">{money(car.price)}</p>
                    <p className="mt-2 text-xs text-slate-500">{car.city} · {formatCount(car.mileage)} km · {formatCount(car.engine)} cc</p>
                    <p className="mt-2 text-[11px] text-slate-400">Illustration, not a photo of this listing.</p>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
          <div className="flex justify-between">
            <Button variant="ghost" disabled={data.page <= 1} onClick={() => update({ page: String(data.page - 1) }, false)}>Previous</Button>
            <Button variant="ghost" disabled={data.page >= data.pages} onClick={() => update({ page: String(data.page + 1) }, false)}>Next</Button>
          </div>
        </>
      )}
    </div>
  )
}
