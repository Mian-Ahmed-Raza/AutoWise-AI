import { useState, useEffect } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell 
} from 'recharts';
import { Car, DollarSign, MapPin, TrendingUp, Loader2 } from 'lucide-react';
import { getAnalyticsOverview, getBrandAnalysis, getCityAnalysis, getPriceDistribution } from '../services/api';

const COLORS = ['#0ea5e9', '#06b6d4', '#14b8a6', '#22c55e', '#eab308', '#f97316', '#ef4444', '#ec4899'];

function StatCard({ icon: Icon, label, value, subValue, color }) {
  return (
    <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-100 card-hover">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-slate-500 font-medium">{label}</p>
          <p className="text-2xl font-bold text-slate-800 mt-1">{value}</p>
          {subValue && <p className="text-xs text-slate-400 mt-1">{subValue}</p>}
        </div>
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
          <Icon className="w-6 h-6 text-white" />
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState(null);
  const [brands, setBrands] = useState([]);
  const [cities, setCities] = useState([]);
  const [priceDist, setPriceDist] = useState(null);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const [overviewRes, brandsRes, citiesRes, priceRes] = await Promise.all([
        getAnalyticsOverview(),
        getBrandAnalysis(),
        getCityAnalysis(),
        getPriceDistribution(10)
      ]);
      
      setOverview(overviewRes.data);
      setBrands(brandsRes.data.brands?.slice(0, 8) || []);
      setCities(citiesRes.data.cities?.slice(0, 8) || []);
      setPriceDist(priceRes.data);
    } catch (error) {
      console.error('Dashboard data error:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (val) => {
    if (val >= 10000000) return `${(val / 10000000).toFixed(1)}Cr`;
    if (val >= 100000) return `${(val / 100000).toFixed(1)}L`;
    return val?.toLocaleString() || '0';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-8 h-8 animate-spin text-cyan-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fadeIn">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Dashboard</h1>
        <p className="text-slate-500 mt-1">Pakistani used car market overview</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard 
          icon={Car} 
          label="Total Listings" 
          value={overview?.total_listings?.toLocaleString() || '0'} 
          subValue="Active vehicle listings"
          color="bg-gradient-to-br from-cyan-400 to-blue-500"
        />
        <StatCard 
          icon={DollarSign} 
          label="Average Price" 
          value={`PKR ${formatPrice(overview?.average_price)}`}
          subValue={`Median: PKR ${formatPrice(overview?.median_price)}`}
          color="bg-gradient-to-br from-green-400 to-emerald-500"
        />
        <StatCard 
          icon={TrendingUp} 
          label="Price Range" 
          value={`${formatPrice(overview?.price_percentiles?.p25)} - ${formatPrice(overview?.price_percentiles?.p75)}`}
          subValue="25th - 75th percentile"
          color="bg-gradient-to-br from-purple-400 to-pink-500"
        />
        <StatCard 
          icon={MapPin} 
          label="Top City" 
          value={cities[0]?.city || 'N/A'} 
          subValue={`${cities[0]?.count?.toLocaleString() || 0} listings`}
          color="bg-gradient-to-br from-orange-400 to-red-500"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Brand Chart */}
        <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-100">
          <h3 className="text-lg font-semibold text-slate-800 mb-4">Top Brands by Listings</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={brands} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis type="number" tickFormatter={(v) => v.toLocaleString()} stroke="#94a3b8" fontSize={12} />
                <YAxis type="category" dataKey="make" width={80} stroke="#94a3b8" fontSize={12} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px', color: '#fff' }}
                  formatter={(value) => [value.toLocaleString(), 'Listings']}
                />
                <Bar dataKey="count" fill="#0ea5e9" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Price Distribution */}
        <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-100">
          <h3 className="text-lg font-semibold text-slate-800 mb-4">Price Distribution</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={priceDist?.counts?.map((c, i) => ({
                range: priceDist.labels?.[i] || '',
                count: c
              })) || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="range" stroke="#94a3b8" fontSize={10} angle={-45} textAnchor="end" height={60} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px', color: '#fff' }}
                />
                <Bar dataKey="count" fill="#06b6d4" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* City Analysis */}
      <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-100">
        <h3 className="text-lg font-semibold text-slate-800 mb-4">Market by City</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {cities.slice(0, 8).map((city, idx) => (
            <div key={city.city} className="p-4 bg-slate-50 rounded-lg">
              <p className="font-medium text-slate-800 truncate">{city.city}</p>
              <p className="text-2xl font-bold text-cyan-600 mt-1">{city.count?.toLocaleString()}</p>
              <p className="text-xs text-slate-500">listings</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}