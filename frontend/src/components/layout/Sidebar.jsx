import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Calculator, 
  BarChart3, 
  GitCompare, 
  Lightbulb, 
  History,
  X,
  Car
} from 'lucide-react';

const navItems = [
  { path: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { path: '/predict', icon: Calculator, label: 'Price Predictor' },
  { path: '/analytics', icon: BarChart3, label: 'Market Analytics' },
  { path: '/compare', icon: GitCompare, label: 'Compare Vehicles' },
  { path: '/insights', icon: Lightbulb, label: 'Price Insights' },
  { path: '/history', icon: History, label: 'Prediction History' },
];

export default function Sidebar({ isOpen, onClose }) {
  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:z-50 lg:w-64 bg-navy-900 text-white">
        <div className="flex items-center gap-3 px-6 py-5 border-b border-white/10">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-500 flex items-center justify-center">
            <Car className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg font-bold">AutoWise AI</h1>
            <p className="text-xs text-slate-400">Used Car Analytics</p>
          </div>
        </div>
        
        <nav className="flex-1 px-3 py-4 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all ${
                  isActive 
                    ? 'bg-cyan-500/20 text-cyan-400' 
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`
              }
            >
              <item.icon className="w-5 h-5" />
              <span className="font-medium">{item.label}</span>
            </NavLink>
          ))}
        </nav>
        
        <div className="px-6 py-4 border-t border-white/10">
          <p className="text-xs text-slate-400">Powered by Machine Learning</p>
        </div>
      </aside>
      
      {/* Mobile sidebar */}
      <div 
        className={`fixed inset-0 z-50 lg:hidden transition-transform duration-300 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="absolute inset-0 bg-navy-900">
          <div className="flex items-center justify-between px-6 py-5 border-b border-white/10">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-500 flex items-center justify-center">
                <Car className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-lg font-bold">AutoWise AI</h1>
                <p className="text-xs text-slate-400">Used Car Analytics</p>
              </div>
            </div>
            <button onClick={onClose} className="p-2 text-slate-400 hover:text-white">
              <X className="w-6 h-6" />
            </button>
          </div>
          
          <nav className="px-3 py-4 space-y-1">
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all ${
                    isActive 
                      ? 'bg-cyan-500/20 text-cyan-400' 
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`
                }
              >
                <item.icon className="w-5 h-5" />
                <span className="font-medium">{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </div>
      </div>
    </>
  );
}