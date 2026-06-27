import { useEffect, useState } from 'react';
import { Routes, Route, NavLink, Navigate } from 'react-router-dom';
import { api } from './api.js';
import Dashboard from './pages/Dashboard.jsx';
import Test from './pages/Test.jsx';
import History from './pages/History.jsx';
import Pool from './pages/Pool.jsx';
import Components from './pages/Components.jsx';

const NAV = [
  { to: '/', label: 'Home', icon: '🏠', end: true },
  { to: '/test', label: 'Test', icon: '🧪' },
  { to: '/history', label: 'History', icon: '📈' },
  { to: '/pool', label: 'Pool', icon: '💧' },
  { to: '/equipment', label: 'Gear', icon: '⚙️' },
];

export default function App() {
  const [keyMissing, setKeyMissing] = useState(false);

  useEffect(() => {
    api
      .health()
      .then((h) => setKeyMissing(!h.claudeConfigured))
      .catch(() => {});
  }, []);

  return (
    <div className="app">
      <header className="topbar">
        <span className="logo">🌊 Pool Care</span>
      </header>

      {keyMissing && (
        <div className="banner warn">
          No Anthropic API key configured — strip analysis &amp; advice are disabled. Add{' '}
          <code>ANTHROPIC_API_KEY</code> to <code>server/.env</code> and restart the server.
        </div>
      )}

      <main className="content">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/test" element={<Test />} />
          <Route path="/history" element={<History />} />
          <Route path="/pool" element={<Pool />} />
          <Route path="/equipment" element={<Components />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      <nav className="bottomnav">
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end} className="navitem">
            <span className="navicon">{n.icon}</span>
            <span className="navlabel">{n.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
