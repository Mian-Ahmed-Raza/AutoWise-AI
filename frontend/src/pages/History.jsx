import { useState, useEffect } from 'react';
import { History as HistoryIcon, Loader2, Trash2, Car } from 'lucide-react';
import toast from 'react-hot-toast';
import { getHistory, clearHistory } from '../services/api';

const getSessionId = () => {
  let sessionId = localStorage.getItem('autowise_session');
  if (!sessionId) {
    sessionId = 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    localStorage.setItem('autowise_session', sessionId);
  }
  return sessionId;
};

export default function History() {
  const [loading, setLoading] = useState(true);
  const [history, setHistory] = useState([]);
  const [sessionId] = useState(getSessionId());

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    try {
      const res = await getHistory(sessionId);
      if (res.data.status === 'success') {
        setHistory(res.data.history || []);
      }
    } catch (error) {
      console.error('Load history error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleClearHistory = async () => {
    if (!confirm('Are you sure you want to clear all prediction history?')) return;
    
    try {
      const res = await clearHistory(sessionId);
      if (res.data.status === 'success') {
        setHistory([]);
        toast.success('History cleared');
      }
    } catch (error) {
      toast.error('Failed to clear history');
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

  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-PK', { 
      day: 'numeric', 
      month: 'short', 
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <HistoryIcon className="w-7 h-7 text-cyan-500" />
            Prediction History
          </h1>
          <p className="text-slate-500 mt-1">View your previous price predictions</p>
        </div>
        
        {history.length > 0 && (
          <button
            onClick={handleClearHistory}
            className="flex items-center gap-2 px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            Clear All
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <div className="bg-white rounded-xl p-12 shadow-sm border border-slate-100 text-center">
          <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-4">
            <HistoryIcon className="w-8 h-8 text-slate-300" />
          </div>
          <h3 className="text-lg font-medium text-slate-600">No predictions yet</h3>
          <p className="text-slate-400 mt-2">Start predicting prices to see your history here</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="text-left py-3 px-4 font-medium text-slate-600">Vehicle</th>
                  <th className="text-left py-3 px-4 font-medium text-slate-600">Year</th>
                  <th className="text-left py-3 px-4 font-medium text-slate-600">Mileage</th>
                  <th className="text-left py-3 px-4 font-medium text-slate-600">City</th>
                  <th className="text-right py-3 px-4 font-medium text-slate-600">Predicted Price</th>
                  <th className="text-right py-3 px-4 font-medium text-slate-600">Date</th>
                </tr>
              </thead>
              <tbody>
                {history.map((item, idx) => (
                  <tr key={idx} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <Car className="w-4 h-4 text-slate-400" />
                        <span className="font-medium text-slate-800">{item.make} {item.model}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-600">{item.year}</td>
                    <td className="py-3 px-4 text-slate-600">{item.mileage?.toLocaleString()} km</td>
                    <td className="py-3 px-4 text-slate-600">{item.city}</td>
                    <td className="py-3 px-4 text-right">
                      <span className="font-semibold text-green-600">{formatPrice(item.predicted_price)}</span>
                    </td>
                    <td className="py-3 px-4 text-right text-slate-400">
                      {formatDate(item.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}