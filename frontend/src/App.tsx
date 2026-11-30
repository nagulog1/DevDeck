import { useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { api, User } from './api';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import OverviewPage from './pages/dash/OverviewPage';
import AccountPage from './pages/dash/AccountPage';
import ResumePage from './pages/dash/ResumePage';
import ConnectionsPage from './pages/dash/ConnectionsPage';
import ProjectsPage from './pages/dash/ProjectsPage';
import CardPage from './pages/CardPage';
import Explore from './pages/Explore';
import PortfolioPage from './pages/PortfolioPage';
import Landing from './pages/Landing';
import { useButtonRipple } from './motion';

export default function App() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  useButtonRipple();
  useEffect(() => { api.me().then((r) => setUser(r.user)).catch(() => setUser(null)); }, []);

  if (user === undefined) return <div className="page-center label">Loading</div>;
  return (
    <Routes>
      <Route path="/" element={<Landing user={user} />} />
      <Route path="/login" element={user ? <Navigate to="/dashboard" replace /> : <Login />} />
      <Route path="/dashboard" element={user ? <Dashboard user={user} onLogout={() => setUser(null)} onUserChange={setUser} /> : <Navigate to="/login" replace />}>
        <Route index element={<OverviewPage />} />
        <Route path="account" element={<AccountPage />} />
        <Route path="resume" element={<ResumePage />} />
        <Route path="connections" element={<ConnectionsPage />} />
        <Route path="projects" element={<ProjectsPage />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Route>
      <Route path="/explore" element={<Explore />} />
      <Route path="/u/:username" element={<CardPage />} />
      <Route path="/p/:username" element={<PortfolioPage />} />
      <Route path="*" element={<Navigate to={user ? '/dashboard' : '/'} replace />} />
    </Routes>
  );
}
