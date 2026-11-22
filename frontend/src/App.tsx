import { useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { api, User } from './api';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import CardPage from './pages/CardPage';
import Community from './pages/Community';

export default function App() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  useEffect(() => { api.me().then((r) => setUser(r.user)).catch(() => setUser(null)); }, []);

  if (user === undefined) return <div className="page-center label">Loading</div>;
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/dashboard" replace /> : <Login />} />
      <Route path="/dashboard" element={user ? <Dashboard user={user} onLogout={() => setUser(null)} /> : <Navigate to="/login" replace />} />
      <Route path="/u/:username" element={<CardPage />} />
      <Route path="/community" element={<Community />} />
      <Route path="*" element={<Navigate to={user ? '/dashboard' : '/login'} replace />} />
    </Routes>
  );
}
