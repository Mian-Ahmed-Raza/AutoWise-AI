import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/layout/Layout';
import Dashboard from './pages/Dashboard';
import Predictor from './pages/Predictor';
import Analytics from './pages/Analytics';
import Compare from './pages/Compare';
import Insights from './pages/Insights';
import History from './pages/History';

function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="predict" element={<Predictor />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="compare" element={<Compare />} />
        <Route path="insights" element={<Insights />} />
        <Route path="history" element={<History />} />
      </Route>
    </Routes>
  );
}

export default App;