import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { getDashboardCharts, getDashboardSummary } from '../services/api'
import { usePreferences } from '../context/Preferences'
import { formatCount, formatPKR } from '../lib/format'
import { loadHistory } from '../lib/storage'
import { Button, Card, Empty, Skeleton, Stat } from '../components/ui'

export default function Overview() {
  const { settings } = usePreferences()
  const [summary, setSummary] = useState(null)
  const [charts, setCharts] = useState(null)
  const [error, setError] = useState('')
  const recent = loadHistory().slice(0, 4)

  useEffect(() => {
    Promise.all([getDashboardSummary(), getDashboardCharts()])
      .then(([summaryRes, chartRes]) => {
        setSummary(summaryRes.data)
        setCharts(chartRes.data)
      })
      .catch(() => setError('The overview could not be loaded. Check that the API is running.'))
  }, [])

  const money = (value) => formatPKR(value, settings.compactNumbers)

  if (error) return <Empty title="Overview unavailable" body={error} />
  if (!summary || !charts) {
    return (
      <div className="grid gap-4 md:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-28" />)}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight">Pakistan used-car listings</h2>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">
            Counts and prices below are calculated from the analysis set: {formatCount(summary.total_listings)} listings after removing invalid prices, years, engines, and mileages.
            The source file has {formatCount(summary.raw_listings)} rows.
          </p>
        </div>
        <Link to="/valuation"><Button>Estimate a price</Button></Link>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Stat label="Listings analysed" value={formatCount(summary.total_listings)} detail={`${formatCount(summary.manufacturer_count)} manufacturers`} />
        <Stat label="Unique models" value={formatCount(summary.model_count)} detail={`${formatCount(summary.city_count)} cities`} />
        <Stat label="Median listing price" value={money(summary.median_price)} detail={`Mean ${money(summary.average_price)}`} />
        <Stat label="Observed range" value={money(summary.min_price)} detail={`Up to ${money(summary.max_price)} after the PKR 5 Cr cap`} />
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card className="p-5">
          <h3 className="font-bold">Listing price distribution</h3>
          <p className="mb-4 text-xs text-slate-400">Shown up to the 99th percentile so the chart stays readable. Axis labels are in lakhs.</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.price_distribution?.labels?.map((label, index) => ({ label, count: charts.price_distribution.counts[index] }))}>
                <CartesianGrid stroke="#eef2f0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} interval={1} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#176B55" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card className="p-5">
          <h3 className="font-bold">Most listed manufacturers</h3>
          <p className="mb-4 text-xs text-slate-400">Listing count, not market share of sales.</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.manufacturers} layout="vertical" margin={{ left: 16 }}>
                <CartesianGrid stroke="#eef2f0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="make" width={80} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(value, name) => name === 'count' ? [formatCount(value), 'Listings'] : [money(value), 'Median price']} />
                <Bar dataKey="count" fill="#176B55" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <h3 className="mb-4 font-bold">Cities with the most listings</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {charts.cities?.map((city) => (
              <div key={city.city} className="rounded-xl bg-mist px-4 py-3">
                <div className="flex items-center justify-between">
                  <p className="font-semibold">{city.city}</p>
                  <p className="text-sm text-slate-500">{formatCount(city.count)}</p>
                </div>
                <p className="mt-1 text-sm text-pine-700">Median {money(city.median_price)}</p>
              </div>
            ))}
          </div>
        </Card>
        <Card className="p-5">
          <h3 className="font-bold">Recent valuations</h3>
          <p className="mb-3 text-xs text-slate-400">Stored in this browser.</p>
          {recent.length === 0 ? (
            <p className="text-sm text-slate-500">No valuations yet.</p>
          ) : (
            <ul className="space-y-3">
              {recent.map((item) => (
                <li key={item.id} className="border-b border-slate-100 pb-3 last:border-0">
                  <p className="font-semibold">{item.make} {item.model}</p>
                  <p className="text-sm text-pine-700">{money(item.predicted_price)}</p>
                </li>
              ))}
            </ul>
          )}
          <Link to="/history" className="mt-4 inline-block text-sm font-semibold text-pine-700">Open history</Link>
        </Card>
      </div>

      <Card className="p-5">
        <h3 className="mb-4 font-bold">Budget segments</h3>
        <div className="grid gap-3 sm:grid-cols-5">
          {charts.budgets?.map((bucket) => (
            <div key={bucket.label} className="rounded-xl border border-slate-100 p-3">
              <p className="text-xs text-slate-500">{bucket.label}</p>
              <p className="mt-1 text-xl font-bold">{formatCount(bucket.count)}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}
