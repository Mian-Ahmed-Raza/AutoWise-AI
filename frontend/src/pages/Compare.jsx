import { useState, useEffect } from 'react';
import { GitCompare, Loader2, Plus, X, TrendingDown, TrendingUp } from 'lucide-react';
import toast from 'react-hot-toast';
import { compareVehicles, getFilters, getModels } from '../services/api';

export default function Compare() {
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState(null);
  const [vehicles, setVehicles] = useState([{}, {}]);
  const [results, setResults] = useState(null);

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

  const handleMakeChange = async (idx, make) => {
    const newVehicles = [...vehicles];
    newVehicles[idx] = { ...newVehicles[idx], make, model: '' };
    setVehicles(newVehicles);
  };

  const handleInputChange = (idx, field, value) => {
    const newVehicles = [...vehicles];
    newVehicles[idx] = { ...newVehicles[idx], [field]: value };
    setVehicles(newVehicles);
  };

  const getModelsForVehicle = (vehicle) => {
    if (!vehicle.make || !filters?.models_by_make?.[vehicle.make]) return [];
    return filters.models_by_make[vehicle.make];
  };

  const addVehicle = () => {
    if (vehicles.length >= 5) {
      toast.error('Maximum 5 vehicles allowed');
      return;
    }
    setVehicles([...vehicles, {}]);
  };

  const removeVehicle = (idx) => {
    if (vehicles.length <= 2) {
      toast.error('Minimum 2 vehicles required');
      return;
    }
    setVehicles(vehicles.filter((_, i) => i !== idx));
  };

  const handleCompare = async () => {
    // Validate
    const validVehicles = vehicles.filter(v => v.make && v.model && v.year && v.engine && v.mileage && v.city);
    
    if (validVehicles.length < 2) {
      toast.error('Please fill in all required fields for at least 2 vehicles');
      return;
    }

    setLoading(true);
    try {
      const res = await compareVehicles(validVehicles);
      if (res.data.status === 'success') {
        setResults(res.data.comparison);
        toast.success('Comparison complete!');
      } else {
        toast.error(res.data.message || 'Comparison failed');
      }
    } catch (error) {
      toast.error('Comparison failed');
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (price) => {
    if (!price) return 'N/A';
    return new Intl.NumberFormat('en-PK', { 
      style: 'currency', 
      currency: 'PKR',
      maximumFractionDigits: 0 
    }).format(price);
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <div>
        <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
          <GitCompare className="w-7 h-7 text-cyan-500" />
          Compare Vehicles
        </h1>
        <p className="text-slate-500 mt-1">Compare prices and features of multiple vehicles side by side</p>
      </div>

      {/* Vehicle Forms */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
        {vehicles.map((vehicle, idx) => (
          <div key={idx} className="bg-white rounded-xl p-4 shadow-sm border border-slate-100 relative">
            {vehicles.length > 2 && (
              <button
                onClick={() => removeVehicle(idx)}
                className="absolute top-2 right-2 p-1 text-slate-400 hover:text-red-500"
              >
                <X className="w-4 h-4" />
              </button>
            )}
            
            <h3 className="font-semibold text-slate-800 mb-3">Vehicle {idx + 1}</h3>
            
            <div className="space-y-2">
              <select
                className="w-full px-2 py-1.5 text-sm border border-slate-200 rounded-lg"
                value={vehicle.make || ''}
                onChange={(e) => handleMakeChange(idx, e.target.value)}
              >
                <option value="">Select Make</option>
                {filters?.makes?.map(make => (
                  <option key={make} value={make}>{make}</option>
                ))}
              </select>
              
              <select
                className="w-full px-2 py-1.5 text-sm border border-slate-200 rounded-lg"
                value={vehicle.model || ''}
                onChange={(e) => handleInputChange(idx, 'model', e.target.value)}
                disabled={!vehicle.make}
              >
                <option value="">Model</option>
                {getModelsForVehicle(vehicle).map(model => (
                  <option key={model} value={model}>{model}</option>
                ))}
              </select>
              
              <div className="grid grid-cols-2 gap-2">
                <select
                  className="w-full px-2 py-1.5 text-sm border border-slate-200 rounded-lg"
                  value={vehicle.year || ''}
                  onChange={(e) => handleInputChange(idx, 'year', e.target.value)}
                >
                  <option value="">Year</option>
                  {filters?.years?.filter(y => y >= 1990 && y <= 2026).reverse().slice(0, 20).map(y => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
                
                <input
                  type="number"
                  placeholder="Engine cc"
                  className="w-full px-2 py-1.5 text-sm border border-slate-200 rounded-lg"
                  value={vehicle.engine || ''}
                  onChange={(e) => handleInputChange(idx, 'engine', e.target.value)}
                />
              </div>
              
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  placeholder="Mileage km"
                  className="w-full px-2 py-1.5 text-sm border border-slate-200 rounded-lg"
                  value={vehicle.mileage || ''}
                  onChange={(e) => handleInputChange(idx, 'mileage', e.target.value)}
                />
                
                <select
                  className="w-full px-2 py-1.5 text-sm border border-slate-200 rounded-lg"
                  value={vehicle.city || ''}
                  onChange={(e) => handleInputChange(idx, 'city', e.target.value)}
                >
                  <option value="">City</option>
                  {filters?.cities?.slice(0, 20).map(city => (
                    <option key={city} value={city}>{city}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        ))}
        
        {/* Add Vehicle Button */}
        {vehicles.length < 5 && (
          <button
            onClick={addVehicle}
            className="border-2 border-dashed border-slate-200 rounded-xl p-4 flex flex-col items-center justify-center text-slate-400 hover:border-cyan-400 hover:text-cyan-500 transition-colors min-h-[200px]"
          >
            <Plus className="w-8 h-8" />
            <span className="mt-2 font-medium">Add Vehicle</span>
          </button>
        )}
      </div>

      {/* Compare Button */}
      <div className="flex justify-center">
        <button
          onClick={handleCompare}
          disabled={loading}
          className="flex items-center gap-2 bg-gradient-to-r from-cyan-500 to-blue-500 text-white px-8 py-3 rounded-lg font-medium hover:from-cyan-600 hover:to-blue-600 transition-all disabled:opacity-50"
        >
          {loading ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <GitCompare className="w-5 h-5" />
          )}
          Compare Now
        </button>
      </div>

      {/* Results */}
      {results && (
        <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100">
          <h3 className="text-lg font-semibold text-slate-800 mb-4">Comparison Results</h3>
          
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="text-left py-3 px-4 font-medium text-slate-600">Feature</th>
                  {results.map((r, idx) => (
                    <th key={idx} className="text-center py-3 px-4 font-medium text-slate-600">
                      Vehicle {idx + 1}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-slate-100">
                  <td className="py-3 px-4 font-medium text-slate-800">Vehicle</td>
                  {results.map((r, idx) => (
                    <td key={idx} className="py-3 px-4 text-center text-slate-600">
                      {r.vehicle?.make} {r.vehicle?.model}
                    </td>
                  ))}
                </tr>
                <tr className="border-b border-slate-100">
                  <td className="py-3 px-4 font-medium text-slate-800">Year</td>
                  {results.map((r, idx) => (
                    <td key={idx} className="py-3 px-4 text-center text-slate-600">
                      {r.vehicle?.year}
                    </td>
                  ))}
                </tr>
                <tr className="border-b border-slate-100">
                  <td className="py-3 px-4 font-medium text-slate-800">Mileage</td>
                  {results.map((r, idx) => (
                    <td key={idx} className="py-3 px-4 text-center text-slate-600">
                      {r.vehicle?.mileage ? parseInt(r.vehicle.mileage).toLocaleString() + ' km' : 'N/A'}
                    </td>
                  ))}
                </tr>
                <tr className="border-b border-slate-100">
                  <td className="py-3 px-4 font-medium text-slate-800">City</td>
                  {results.map((r, idx) => (
                    <td key={idx} className="py-3 px-4 text-center text-slate-600">
                      {r.vehicle?.city}
                    </td>
                  ))}
                </tr>
                <tr className="border-b border-slate-200 bg-slate-50">
                  <td className="py-3 px-4 font-semibold text-slate-800">Predicted Price</td>
                  {results.map((r, idx) => (
                    <td key={idx} className="py-3 px-4 text-center">
                      <span className={`font-bold text-lg ${idx === results.indexOf(Math.min(...results.filter(x => x.prediction?.predicted_price).map(x => x.prediction?.predicted_price))) ? 'text-green-600' : 'text-slate-800'}`}>
                        {formatPrice(r.prediction?.predicted_price)}
                      </span>
                      {r.prediction?.predicted_price && idx !== 0 && results[0]?.prediction?.predicted_price && (
                        <div className={`text-xs mt-1 flex items-center justify-center gap-1 ${r.prediction.predicted_price < results[0].prediction.predicted_price ? 'text-green-600' : 'text-red-600'}`}>
                          {r.prediction.predicted_price < results[0].prediction.predicted_price ? (
                            <TrendingDown className="w-3 h-3" />
                          ) : (
                            <TrendingUp className="w-3 h-3" />
                          )}
                          {Math.abs(((r.prediction.predicted_price - results[0].prediction.predicted_price) / results[0].prediction.predicted_price) * 100).toFixed(1)}%
                        </div>
                      )}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}