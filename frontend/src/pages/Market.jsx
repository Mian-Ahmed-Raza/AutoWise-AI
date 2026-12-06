import { useEffect, useState } from 'react'
import {
  Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart,
  ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis,
} from 'recharts'
import { getBrandAnalysis, getCityAnalysis, getEngineAnalysis, getInsights, getScatter, getYearTrends } from '../services/api'
import { usePreferences } from '../context/Preferences'
import { formatCount, formatPKR } from '../lib/format'
import { Card, Empty, Skeleton } from '../components/ui'

const COLORS = ['#176B55', '#1F8A6B', '#E9A23B', '#8FB8A8', '#115444']

export default function Market() {
  const { settings } = usePreferences()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const money = (value) => formatPKR(value, settings.compactNumbers)

  useEffect(() => {
    Promise.all([getBrandAnalysis(), getCityAnalysis(), getYearTrends(), getEngineAnalysis(), getScatter(), getInsights()])
      .then(([brands, cities, years, engines, scatter, insights]) => {
        setData({
          brands: brands.data.brands || [],
          cities: cities.data.cities || [],
          years: (years.data.years || []).filter((item) => item.year >= 2008),
          engines: engines.data.engine_types || [],
          points: scatter.data.points || [],
          insights: insights.data.insights || [],
        })
      })
      .catch(() => setError('Market figures could not be loaded.'))
  }, [])

  if (error) return <Empty title="Market view unavailable" body={error} />
  if (!data) return <Skeleton className="h-80" />

  return (
    <div className="space-y-5">
      <p className="max-w-3xl text-sm text-slate-500">
        These charts describe the cleaned listing file. Means and medians are both shown where the distribution is skewed. They are not live transaction prices.
      </p>
      <div className="grid gap-4 xl:grid-cols-2">
        <Card className="p-5">
          <h3 className="font-bold">Median price by manufacturer</h3>
          <p className="mb-3 text-xs text-slate-400">Top listed manufacturers. Median is used because a few high listings pull the mean up.</p>
          <div className="h-72">
            <ResponsiveContainer>
              <BarChart data={data.brands.slice(0, 8)}>
                <CartesianGrid stroke="#eef2f0" vertical={false} />
                <XAxis dataKey="make" tick={{ fontSize: 11 }} />
                <YAxis tickFormatter={(value) => `${Math.round(value / 100000)}L`} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(value) => money(value)} />
                <Bar dataKey="median_price" fill="#176B55" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card className="p-5">
          <h3 className="font-bold">Median listing price by year</h3>
          <p className="mb-3 text-xs text-slate-400">Each point is a different set of cars listed in the dataset, not one car ageing.</p>
          <div className="h-72">
            <ResponsiveContainer>
              <LineChart data={data.years}>
                <CartesianGrid stroke="#eef2f0" vertical={false} />
                <XAxis dataKey="year" tick={{ fontSize: 11 }} />
                <YAxis tickFormatter={(value) => `${Math.round(value / 100000)}L`} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(value) => money(value)} />
                <Line dataKey="median_price" stroke="#176B55" strokeWidth={2} dot={false} />
                <Line dataKey="avg_price" stroke="#E9A23B" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card className="p-5">
          <h3 className="font-bold">Mileage and listed price</h3>
          <p className="mb-3 text-xs text-slate-400">Random sample of {formatCount(data.points.length)} analysis rows.</p>
          <div className="h-72">
            <ResponsiveContainer>
              <ScatterChart>
                <CartesianGrid stroke="#eef2f0" />
                <XAxis dataKey="mileage" name="Mileage" tick={{ fontSize: 11 }} />
                <YAxis dataKey="price" name="Price" tickFormatter={(value) => `${Math.round(value / 100000)}L`} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(value, name) => name === 'Price' ? money(value) : formatCount(value)} />
                <Scatter data={data.points} fill="#176B55" />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card className="p-5">
          <h3 className="font-bold">Engine capacity mix</h3>
          <div className="h-72">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={data.engines} dataKey="count" nameKey="category" innerRadius={55} outerRadius={90}>
                  {data.engines.map((entry, index) => <Cell key={entry.category} fill={COLORS[index % COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {data.insights.map((insight) => (
          <Card key={insight.title} className="p-5">
            <h3 className="font-bold">{insight.title}</h3>
            <p className="mt-2 text-sm leading-6 text-slate-600">{insight.description}</p>
          </Card>
        ))}
      </div>
      <Card className="overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="border-b text-left text-slate-400">
              <th className="px-4 py-3">City</th>
              <th className="px-4 py-3">Listings</th>
              <th className="px-4 py-3">Median</th>
              <th className="px-4 py-3">Mean</th>
            </tr>
          </thead>
          <tbody>
            {data.cities.slice(0, 10).map((city) => (
              <tr key={city.city} className="border-b border-slate-50">
                <td className="px-4 py-3 font-semibold">{city.city}</td>
                <td className="px-4 py-3">{formatCount(city.count)}</td>
                <td className="px-4 py-3">{money(city.median_price)}</td>
                <td className="px-4 py-3">{money(city.avg_price)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  )
}
