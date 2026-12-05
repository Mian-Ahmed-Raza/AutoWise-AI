import { useState, useEffect } from 'react';
import { Lightbulb, Loader2, TrendingDown, TrendingUp, Award, MapPin, Car } from 'lucide-react';
import { getInsights } from '../services/api';

export default function Insights() {
  const [loading, setLoading] = useState(true);
  const [insights, setInsights] = useState([]);

  useEffect(() => {
    loadInsights();
  }, []);

  const loadInsights = async () => {
    try {
      const res = await getInsights();
      setInsights(res.data.insights || []);
    } catch (error) {
      console.error('Load insights error:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (val) => {
    if (!val) return 'N/A';
    if (val >= 10000000) return `PKR ${(val / 10000000).toFixed(1)} Cr`;
    if (val >= 100000) return `PKR ${(val / 100000).toFixed(1)} L`;
    return `PKR ${val.toLocaleString()}`;
  };

  const getInsightIcon = (type) => {
    switch (type) {
      case 'popular_brands': return Car;
      case 'premium_brands': return Award;
      case 'affordable_brands': return TrendingDown;
      case 'top_cities': return MapPin;
      case 'affordable_cities': return TrendingDown;
      case 'depreciation': return TrendingDown;
      default: return Lightbulb;
    }
  };

  const getInsightColor = (type) => {
    switch (type) {
      case 'popular_brands': return 'from-blue-400 to-blue-500';
      case 'premium_brands': return 'from-purple-400 to-pink-500';
      case 'affordable_brands': return 'from-green-400 to-emerald-500';
      case 'top_cities': return 'from-cyan-400 to-blue-500';
      case 'affordable_cities': return 'from-orange-400 to-red-500';
      case 'depreciation': return 'from-indigo-400 to-purple-500';
      default: return 'from-slate-400 to-slate-500';
    }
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
        <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
          <Lightbulb className="w-7 h-7 text-cyan-500" />
          Market Insights
        </h1>
        <p className="text-slate-500 mt-1">AI-powered insights into the Pakistani used car market</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {insights.map((insight, idx) => {
          const Icon = getInsightIcon(insight.type);
          const colorClass = getInsightColor(insight.type);
          
          return (
            <div key={idx} className="bg-white rounded-xl p-6 shadow-sm border border-slate-100 card-hover">
              <div className="flex items-start gap-4">
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${colorClass} flex items-center justify-center flex-shrink-0`}>
                  <Icon className="w-6 h-6 text-white" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-slate-800">{insight.title}</h3>
                  <p className="text-sm text-slate-500 mt-1">{insight.description}</p>
                </div>
              </div>
              
              {/* Data Display */}
              {insight.type === 'market_overview' && insight.data && (
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="p-3 bg-slate-50 rounded-lg">
                    <p className="text-xs text-slate-500">Total Listings</p>
                    <p className="font-semibold text-slate-800">{insight.data.total_listings?.toLocaleString()}</p>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-lg">
                    <p className="text-xs text-slate-500">Average Price</p>
                    <p className="font-semibold text-slate-800">{formatPrice(insight.data.average_price)}</p>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-lg">
                    <p className="text-xs text-slate-500">Median Price</p>
                    <p className="font-semibold text-slate-800">{formatPrice(insight.data.median_price)}</p>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-lg">
                    <p className="text-xs text-slate-500">Price Range (25%-75%)</p>
                    <p className="font-semibold text-slate-800">{formatPrice(insight.data.price_percentiles?.p25)} - {formatPrice(insight.data.price_percentiles?.p75)}</p>
                  </div>
                </div>
              )}
              
              {insight.type === 'depreciation' && insight.data && (
                <div className="mt-4 p-4 bg-gradient-to-r from-indigo-50 to-purple-50 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-slate-600">2020+ Models</p>
                      <p className="font-semibold text-slate-800">{formatPrice(insight.data.avg_price_2020_plus)}</p>
                    </div>
                    <div className="text-2xl text-slate-300">→</div>
                    <div>
                      <p className="text-sm text-slate-600">2015 & Older</p>
                      <p className="font-semibold text-slate-800">{formatPrice(insight.data.avg_price_2015_and_older)}</p>
                    </div>
                  </div>
                  <p className="text-center text-sm text-indigo-600 mt-2 font-medium">
                    {Math.abs(insight.data.depreciation_percent).toFixed(1)}% price difference
                  </p>
                </div>
              )}
              
              {['popular_brands', 'premium_brands', 'affordable_brands', 'top_cities', 'affordable_cities'].includes(insight.type) && insight.data && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {insight.data.slice(0, 5).map((item, i) => (
                    <span key={i} className="px-3 py-1 bg-slate-100 rounded-full text-sm text-slate-600">
                      {item.make || item.city}
                    </span>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}