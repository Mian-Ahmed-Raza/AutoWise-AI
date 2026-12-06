import { useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  LayoutDashboard, BadgeDollarSign, Search, GitCompare,
  BarChart3, Warehouse, History, FileText, Settings, Menu, X, CarFront,
} from 'lucide-react'

const NAV = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/valuation', label: 'AI Valuation', icon: BadgeDollarSign },
  { to: '/explore', label: 'Explore Cars', icon: Search },
  { to: '/compare', label: 'Compare Cars', icon: GitCompare },
  { to: '/market', label: 'Market Intelligence', icon: BarChart3 },
  { to: '/garage', label: 'My Garage', icon: Warehouse },
  { to: '/history', label: 'Valuation History', icon: History },
  { to: '/reports', label: 'Reports', icon: FileText },
  { to: '/settings', label: 'Settings', icon: Settings },
]

const TITLES = {
  '/': 'Overview',
  '/valuation': 'AI Valuation',
  '/explore': 'Explore Cars',
  '/compare': 'Compare Cars',
  '/market': 'Market Intelligence',
  '/garage': 'My Garage',
  '/history': 'Valuation History',
  '/reports': 'Reports',
  '/settings': 'Settings',
}

function titleFor(pathname) {
  if (pathname.startsWith('/explore/')) return 'Vehicle'
  return TITLES[pathname] || 'AutoWise AI'
}

function SideNav({ onNavigate }) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 px-5 py-5">
        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-pine-600 text-white">
          <CarFront className="h-5 w-5" />
        </div>
        <div>
          <p className="text-sm font-extrabold tracking-tight">AutoWise AI</p>
          <p className="text-xs text-slate-400">Automotive intelligence</p>
        </div>
      </div>
      <nav className="flex-1 space-y-1 px-3">
        {NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                isActive ? 'bg-pine-50 text-pine-700' : 'text-slate-500 hover:bg-mist hover:text-ink'
              }`
            }
          >
            <item.icon className="h-4 w-4" />
            {item.label}
          </NavLink>
        ))}
      </nav>
      <p className="px-5 py-4 text-xs leading-5 text-slate-400">
        Estimates from historical PakWheels listings. Not a live marketplace.
      </p>
    </div>
  )
}

export default function AppShell() {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()

  return (
    <div className="min-h-screen bg-mist text-ink">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-slate-200 bg-white lg:block">
        <SideNav />
      </aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button className="absolute inset-0 bg-ink/30" aria-label="Close menu" onClick={() => setOpen(false)} />
          <div className="relative h-full w-72 bg-white shadow-card">
            <button className="absolute right-3 top-4 rounded-lg p-2 text-slate-400" onClick={() => setOpen(false)}>
              <X className="h-5 w-5" />
            </button>
            <SideNav onNavigate={() => setOpen(false)} />
          </div>
        </div>
      )}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur lg:px-8">
          <div className="flex items-center gap-3">
            <button className="rounded-lg p-2 text-slate-500 lg:hidden" onClick={() => setOpen(true)}>
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-pine-600">AutoWise AI 2.0</p>
              <h1 className="text-lg font-bold">{titleFor(pathname)}</h1>
            </div>
          </div>
        </header>
        <motion.main
          key={pathname}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="px-4 py-6 lg:px-8"
        >
          <Outlet />
        </motion.main>
      </div>
    </div>
  )
}
