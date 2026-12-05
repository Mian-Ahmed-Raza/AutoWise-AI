import { useState, useEffect } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  LineChart, Line, PieChart, Pie, Cell
} from 'recharts';
import { BarChart3, Loader2, TrendingUp, MapPin, Car } from 'lucide-react';
import { getBrandAnalysis, getCityAnalysis, getYearTrends, getEngineAnalysis } from '../services/api';

const COLORS = ['#0ea5e9', '#06b6d4', '#14b8a6', '#22c55e', '#eab308', '#f97316', '#ef4444', '#ec4899'];

function TabButton({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className={`px-4 py-2 rounded-lg font-medium transition-all ${
        active 
          ? 'bg-cyan-500 text-white' 
          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
      }`}
    >
      {children}
    </button>
  );
}

export default function Analytics() {
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('brands');
  const [data, setData] = useState(null);

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const loadData = async () => {
    setLoading(true);
    try {
      let res;
      switch (activeTab) {
        case 'brands':
          res = await getBrandAnalysis();
          setData(res.data.brands || []);
          break;
        case 'cities':
          res = await getCityAnalysis();
          setData(res.data.cities || []);
          break;
        case 'trends':
          res = await getYearTrends();
          setData(res.data.years || []);
          break;
        case 'engine':
          res = await getEngineAnalysis();
          setData(res.data.engine_types || []);
          break;
      }
    } catch (error) {
      console.error('Load data error:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (val) => {
    if (!val) return '0';
    if (val >= 10000000) return `${(val / 10000000).toFixed(1)}Cr`;
    if (val >= 100000) return `${(val / 100000).toFixed(1)}L`;
    return val.toLocaleString();
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <div>
        <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
          <BarChart3 className="w-7 h-7 text-cyan-500" />
          Market Analytics
        </h1>
        <p className="text-slate-500 mt-1">Deep insights into the Pakistani used car market</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 flex-wrap">
        <TabButton active={activeTab === 'brands'} onClick={() => setActiveTab('brands')}>
          By Brand
        </TabButton>
        <TabButton active={activeTab === 'cities'} onClick={() => setActiveTab('cities')}>
          By City
        </TabButton>
        <TabButton active={activeTab === 'trends'} onClick={() => setActiveTab('trends')}>
          Year Trends
        </TabButton>
        <TabButton active={activeTab === 'engine'} onClick={() => setActiveTab('engine')}>
          Engine Size
        </TabButton>
      </div>

      {/* Content */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100">
        {loading ? (
          <div className="flex items-center justify-center h-80">
            <Loader2 className="w-8 h-8 animate-spin text-cyan-500" />
          </div>
        ) : (
          <div className="h-96">
            {activeTab === 'brands' && (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data?.slice(0, 15)}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="make" stroke="#94a3b8" fontSize={12} />
                  <YAxis yAxisId="left" stroke="#94a3b8" fontSize={12} />
                  <YAxis yAxisId="right" orientation="right" stroke="#94a3b8" fontSize={12} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px', color: '#fff' }}
                    formatter={(value, name) => [name === 'count' ? value.toLocaleString() : formatPrice(value), name === 'count' ? 'Listings' : 'Avg Price']}
                  />
                  <Bar yAxisId="left" dataKey="count" fill="#0ea5e9" radius={[4, 4, 0, 0]} name="Listings" />
                  <Bar yAxisId="right" dataKey="avg_price" fill="#22c55e" radius={[4, 4, 0, 0]} name="Avg Price" />
                </BarChart>
              </ResponsiveContainer>
            )}

            {activeTab === 'cities' && (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data?.slice(0, 15)} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis type="number" stroke="#94a3b8" fontSize={12} />
                  <YAxis type="category" dataKey="city" width={100} stroke="#94a3b8" fontSize={12} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px', color: '#fff' }}
                    formatter={(value, name) => [name === 'count' ? value.toLocaleString() : formatPrice(value), name === 'count' ? 'Listings' : 'Avg Price']}
                  />
                  <Bar dataKey="count" fill="#06b6d4" radius={[0, 4, 4, 0]} name="Listings" />
                </BarChart>
              </ResponsiveContainer>
            )}

            {activeTab === 'trends' && (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data?.filter(y => y.year >= 2010)}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="year" stroke="#94a3b8" fontSize={12} />
                  <YAxis stroke="#94a3b8" fontSize={12} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px', color: '#fff' }}
                    formatter={(value, name) => [name === 'count' ? value.toLocaleString() : formatPrice(value), name === 'count' ? 'Listings' : 'Avg Price']}
                  />
                  <Line type="monotone" dataKey="count" stroke="#0ea5e9" strokeWidth={2} dot={{ r: 4 }} name="Listings" />
                  <Line type="monotone" dataKey="avg_price" stroke="#22c55e" strokeWidth={2} dot={{ r: 4 }} name="Avg Price" />
                </LineChart>
              </ResponsiveContainer>
            )}

            {activeTab === 'engine' && (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ category, percent }) => `${category} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={120}
                    fill="#8884d8"
                    dataKey="count"
                    nameKey="category"
                  >
                    {data?.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px', color: '#fff' }}
                    formatter={(value, name) => [value.toLocaleString(), 'Listings']}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        )}
      </div>

      {/* Stats Table */}
      {!loading && data && (
        <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100 overflow-x-auto">
          <h3 className="text-lg font-semibold text-slate-800 mb-4">
            {activeTab === 'brands' && 'Brand Statistics'}
            {activeTab === 'cities' && 'City Statistics'}
            {activeTab === 'trends' && 'Year-wise Statistics'}
            {activeTab === 'engine' && 'Engine Category Statistics'}
          </h3>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="text-left py-3 px-4 font-medium text-slate-600">
                  {activeTab === 'brands' && 'Brand'}
                  {activeTab === 'cities' && 'City'}
                  {activeTab === 'trends' && 'Year'}
                  {activeTab === 'engine' && 'Engine'}
                </th>
                <th className="text-right py-3 px-4 font-medium text-slate-600">Listings</th>
                <th className="text-right py-3 px-4 font-medium text-slate-600">Avg Price</th>
                <th className="text-right py-3 px-4 font-medium text-slate-600">Median Price</th>
                <th className="text-right py-3 px-4 font-medium text-slate-600">Avg Mileage</th>
              </tr>
            </thead>
            <tbody>
              {data.slice(0, 10).map((item, idx) => (
                <tr key={idx} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="py-3 px-4 font-medium text-slate-800">
                    {item.make || item.city || item.year || item.category}
                  </td>
                  <td className="py-3 px-4 text-right">{item.count?.toLocaleString()}</td>
                  <td className="py-3 px-4 text-right">PKR {formatPrice(item.avg_price)}</td>
                  <td className="py-3 px-4 text-right">PKR {formatPrice(item.median_price)}</td>
                  <td className="py-3 px-4 text-right">{item.avg_mileage?.toLocaleString()} km</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}