import { Menu, Car, Wifi, WifiOff } from 'lucide-react';
import { useState, useEffect } from 'react';
import { getHealth } from '../../services/api';

export default function Header({ onMenuClick }) {
  const [backendStatus, setBackendStatus] = useState('checking');
  
  useEffect(() => {
    checkBackend();
    const interval = setInterval(checkBackend, 30000);
    return () => clearInterval(interval);
  }, []);
  
  const checkBackend = async () => {
    try {
      const res = await getHealth();
      setBackendStatus(res.data.ml_model_loaded ? 'online' : 'partial');
    } catch {
      setBackendStatus('offline');
    }
  };
  
  return (
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 lg:px-6 py-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button 
            onClick={onMenuClick}
            className="lg:hidden p-2 text-slate-600 hover:bg-slate-100 rounded-lg"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-3 lg:hidden">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-400 to-blue-500 flex items-center justify-center">
              <Car className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-navy-900">AutoWise AI</span>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-sm">
            {backendStatus === 'online' && (
              <>
                <Wifi className="w-4 h-4 text-green-500" />
                <span className="text-green-600 font-medium">System Online</span>
              </>
            )}
            {backendStatus === 'partial' && (
              <>
                <Wifi className="w-4 h-4 text-yellow-500" />
                <span className="text-yellow-600 font-medium">ML Loading</span>
              </>
            )}
            {backendStatus === 'offline' && (
              <>
                <WifiOff className="w-4 h-4 text-red-500" />
                <span className="text-red-600 font-medium">Backend Offline</span>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}