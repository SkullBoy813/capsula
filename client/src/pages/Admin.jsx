import { useEffect, useState } from 'react';
import { adminApi } from '../admin/adminApi.js';
import AdminLogin from '../admin/AdminLogin.jsx';
import AdminDashboard from '../admin/AdminDashboard.jsx';

export default function Admin() {
  const [admin, setAdmin] = useState(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let alive = true;
    adminApi.me()
      .then((data) => { if (alive) setAdmin(data.admin); })
      .catch(() => { /* sem sessão: mostra login */ })
      .finally(() => { if (alive) setChecking(false); });
    return () => { alive = false; };
  }, []);

  if (checking) {
    return <div className="admin-screen"><p className="admin-muted">carregando painel…</p></div>;
  }

  if (!admin) return <AdminLogin onLogin={setAdmin} />;

  return <AdminDashboard admin={admin} onLogout={() => setAdmin(null)} />;
}
