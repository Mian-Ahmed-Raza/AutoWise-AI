import { Navigate, Route, Routes } from 'react-router-dom'
import AppShell from './components/layout/AppShell'
import Overview from './pages/Overview'
import Valuation from './pages/Valuation'
import Explore from './pages/Explore'
import VehicleDetail from './pages/VehicleDetail'
import Compare from './pages/Compare'
import Market from './pages/Market'
import Garage from './pages/Garage'
import HistoryPage from './pages/HistoryPage'
import Reports from './pages/Reports'
import Settings from './pages/Settings'

export default function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<Overview />} />
        <Route path="valuation" element={<Valuation />} />
        <Route path="explore" element={<Explore />} />
        <Route path="explore/:id" element={<VehicleDetail />} />
        <Route path="compare" element={<Compare />} />
        <Route path="market" element={<Market />} />
        <Route path="garage" element={<Garage />} />
        <Route path="history" element={<HistoryPage />} />
        <Route path="reports" element={<Reports />} />
        <Route path="settings" element={<Settings />} />
        <Route path="dashboard" element={<Navigate to="/" replace />} />
        <Route path="predict" element={<Navigate to="/valuation" replace />} />
        <Route path="analytics" element={<Navigate to="/market" replace />} />
        <Route path="insights" element={<Navigate to="/market" replace />} />
      </Route>
    </Routes>
  )
}
