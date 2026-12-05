import { useState, useEffect } from 'react';
import { Calculator, Loader2, ArrowRight, Save } from 'lucide-react';
import toast from 'react-hot-toast';
import { predictPrice, getFilters, getModels, addToHistory } from '../services/api';

// Generate a simple session ID
const getSessionId = () => {
  let sessionId = localStorage.getItem('autowise_session');
  if (!sessionId) {
    sessionId = 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    localStorage.setItem('autowise_session', sessionId);
  }
  return sessionId;
};

export default function Predictor() {
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState(null);
  const [models, setModels] = useState([]);
  const [prediction, setPrediction] = useState(null);
  const [sessionId] = useState(getSessionId());
  
  const [formData, setFormData] = useState({
    make: '',
    model: '',
    year: '',
    engine: '',
    mileage: '',
    city: '',
    transmission: '',
    fuel: '',
    body: '',
    registered: ''
  });

  useEffect(() => {
    loadFilters();
  }, []);

  const loadFilters = async () => {
    try {
      const res = await getFilters();
      setFilters(res.data);
    } catch (error) {
      console.error('Load filters error:', error);
    }
  };

  const handleMakeChange = async (make) => {
    setFormData(prev => ({ ...prev, make, model: '' }));
    if (make && filters?.models_by_make?.[make]) {
      setModels(filters.models_by_make[make]);
    } else {
      setModels([]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setPrediction(null);
    
    try {
      const res = await predictPrice({ ...formData, session_id: sessionId });
      
      if (res.data.status === 'success') {
        setPrediction(res.data);
        toast.success('Price predicted successfully!');
        
        // Save to history
        await addToHistory({
          session_id: sessionId,
          ...formData,
          predicted_price: res.data.predicted_price
        });
      } else {
        toast.error(res.data.message || 'Prediction failed');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Prediction failed');
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('en-PK', { 
      style: 'currency', 
      currency: 'PKR',
      maximumFractionDigits: 0 
    }).format(price);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fadeIn">
      <div>
        <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
          <Calculator className="w-7 h-7 text-cyan-500" />
          AI Price Predictor
        </h1>
        <p className="text-slate-500 mt-1">Get an accurate estimate for any used car in Pakistan</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Form */}
        <form onSubmit={handleSubmit} className="bg-white rounded-xl p-6 shadow-sm border border-slate-100 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Make *</label>
              <select
                required
                className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500"
                value={formData.make}
                onChange={(e) => handleMakeChange(e.target.value)}
              >
                <option value="">Select Make</option>
                {filters?.makes?.map(make => (
                  <option key={make} value={make}>{make}</option>
                ))}
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Model *</label>
              <select
                required
                disabled={!formData.make}
                className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 disabled:bg-slate-50"
                value={formData.model}
                onChange={(e) => setFormData(prev => ({ ...prev, model: e.target.value }))}
              >
                <option value="">Select Model</option>
                {models.map(model => (
                  <option key={model} value={model}>{model}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Year *</label>
              <select
                required
                className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500"
                value={formData.year}
                onChange={(e) => setFormData(prev => ({ ...prev, year: e.target.value }))}
              >
                <option value="">Select Year</option>
                {filters?.years?.filter(y => y >= 1990 && y <= 2026).reverse().slice(0, 30).map(year => (
                  <option key={year} value={year}>{year}</option>
                ))}
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Engine (cc) *</label>
              <input
                type="number"
                required
                placeholder="1300"
                className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500"
                value={formData.engine}
                onChange={(e) => setFormData(prev => ({ ...prev, engine: e.target.value }))}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Mileage (km) *</label>
              <input
                type="number"
                required
                placeholder="50000"
                className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500"
                value={formData.mileage}
                onChange={(e) => setFormData(prev => ({ ...prev, mileage: e.target.value }))}
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">City *</label>
              <select
                required
                className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500"
                value={formData.city}
                onChange={(e) => setFormData(prev => ({ ...prev, city: e.target.value }))}
              >
                <option value="">Select City</option>
                {filters?.cities?.map(city => (
                  <option key={city} value={city}>{city}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Transmission</label>
              <select
                className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500"
                value={formData.transmission}
                onChange={(e) => setFormData(prev => ({ ...prev, transmission: e.target.value }))}
              >
                <option value="">Select</option>
                {filters?.transmissions?.map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Fuel</label>
              <select
                className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500"
                value={formData.fuel}
                onChange={(e) => setFormData(prev => ({ ...prev, fuel: e.target.value }))}
              >
                <option value="">Select</option>
                {filters?.fuels?.map(f => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Body Type</label>
              <select
                className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500"
                value={formData.body}
                onChange={(e) => setFormData(prev => ({ ...prev, body: e.target.value }))}
              >
                <option value="">Select</option>
                {filters?.bodies?.map(b => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Registered In</label>
              <select
                className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500"
                value={formData.registered}
                onChange={(e) => setFormData(prev => ({ ...prev, registered: e.target.value }))}
              >
                <option value="">Select</option>
                {filters?.registrations?.map(r => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-cyan-500 to-blue-500 text-white py-3 rounded-lg font-medium hover:from-cyan-600 hover:to-blue-600 transition-all disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <>
                <Calculator className="w-5 h-5" />
                Predict Price
              </>
            )}
          </button>
        </form>

        {/* Result */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100">
          {prediction?.status === 'success' ? (
            <div className="h-full flex flex-col">
              <div className="flex-1 flex flex-col items-center justify-center text-center">
                <div className="w-20 h-20 rounded-full bg-gradient-to-br from-cyan-400 to-blue-500 flex items-center justify-center mb-4">
                  <Calculator className="w-10 h-10 text-white" />
                </div>
                <h3 className="text-lg font-medium text-slate-600">Estimated Price</h3>
                <p className="text-4xl font-bold text-slate-800 mt-2">
                  {formatPrice(prediction.predicted_price)}
                </p>
                <p className="text-sm text-slate-500 mt-2">
                  XGBoost Model • {prediction.model_metrics?.mape?.toFixed(1)}% MAPE
                </p>
              </div>
              
              <div className="mt-6 pt-6 border-t border-slate-100">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="p-3 bg-slate-50 rounded-lg">
                    <p className="text-slate-500">Vehicle Age</p>
                    <p className="font-medium text-slate-800">{2026 - parseInt(formData.year)} years</p>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-lg">
                    <p className="text-slate-500">Mileage</p>
                    <p className="font-medium text-slate-800">{parseInt(formData.mileage).toLocaleString()} km</p>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-20 h-20 rounded-full bg-slate-100 flex items-center justify-center mb-4">
                <Calculator className="w-10 h-10 text-slate-300" />
              </div>
              <h3 className="text-lg font-medium text-slate-600">Enter Vehicle Details</h3>
              <p className="text-slate-400 mt-2">Fill in the form and click predict to get an estimated price</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}