import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from './adminApi.js';
import { STATUS_OPTIONS, statusLabel } from './status.js';
import { money } from '../../../shared/catalog.js';
import OrderDetail from './OrderDetail.jsx';
import AdminSettings from './AdminSettings.jsx';

const formatDate = (iso) => new Date(iso).toLocaleDateString('pt-BR', {
  day: '2-digit', month: '2-digit', year: '2-digit',
});

export default function AdminDashboard({ admin, onLogout }) {
  const [tab, setTab] = useState('pedidos');
  const [orders, setOrders] = useState([]);
  const [total, setTotal] = useState(0);
  const [stats, setStats] = useState(null);
  const [query, setQuery] = useState('');
  const [appliedQuery, setAppliedQuery] = useState('');
  const [status, setStatus] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [ordersData, statsData] = await Promise.all([
        adminApi.orders({ q: appliedQuery, status, limit: 50 }),
        adminApi.stats(),
      ]);
      setOrders(ordersData.orders);
      setTotal(ordersData.total);
      setStats(statsData.stats);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }, [appliedQuery, status]);

  useEffect(() => { load(); }, [load]);

  const handleSearch = (event) => {
    event.preventDefault();
    setAppliedQuery(query.trim());
  };

  const handleLogout = async () => {
    try { await adminApi.logout(); } catch { /* sessão já pode ter expirado */ }
    onLogout();
  };

  return (
    <div className="admin-page">
      <header className="admin-header">
        <Link to="/" className="brand">cápsula<span className="brand-dot">.</span></Link>
        <nav className="admin-tabs" aria-label="Seções do painel">
          <button className={tab === 'pedidos' ? 'is-active' : ''} type="button" onClick={() => setTab('pedidos')}>pedidos</button>
          <button className={tab === 'config' ? 'is-active' : ''} type="button" onClick={() => setTab('config')}>configurações</button>
        </nav>
        <div className="admin-user">
          <span className="micro">{admin.email}</span>
          <button className="btn btn-ghost btn-sm" type="button" onClick={handleLogout}>sair</button>
        </div>
      </header>

      <main className="admin-main">
        {stats && (
          <section className="admin-stats" aria-label="Resumo da loja">
            <article><span>pedidos</span><strong>{stats.totalOrders}</strong></article>
            <article><span>abertos</span><strong>{stats.openOrders}</strong></article>
            <article><span>receita</span><strong>{money(stats.revenue)}</strong></article>
            <article><span>aguardando pgto</span><strong>{stats.byStatus.aguardando_pagamento}</strong></article>
          </section>
        )}

        {tab === 'config' ? (
          <section className="admin-section">
            <div className="admin-section-head">
              <h1>configurações</h1>
              <p>WhatsApp que recebe pedidos e chave Pix do checkout.</p>
            </div>
            <AdminSettings />
          </section>
        ) : (
          <section className="admin-section">
            <div className="admin-section-head">
              <h1>pedidos</h1>
              <p>{total} pedido{total === 1 ? '' : 's'} no total.</p>
            </div>

            <div className="admin-orders-layout">
              <div className="admin-orders">
                <form className="admin-filters" onSubmit={handleSearch}>
                  <input
                    className="admin-search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="buscar por código, nome ou telefone…"
                    aria-label="Buscar pedidos"
                  />
                  <select
                    className="select select--sm"
                    value={status}
                    onChange={(event) => setStatus(event.target.value)}
                    aria-label="Filtrar por status"
                  >
                    <option value="">todos os status</option>
                    {STATUS_OPTIONS.map((option) => (
                      <option key={option.id} value={option.id}>{option.label}</option>
                    ))}
                  </select>
                  <button className="btn btn-ink btn-sm" type="submit">buscar</button>
                </form>

                {loading ? (
                  <p className="admin-muted">carregando pedidos…</p>
                ) : error ? (
                  <p className="form-error">{error}</p>
                ) : orders.length === 0 ? (
                  <div className="admin-empty">
                    <span>🛍️</span>
                    <p>Nenhum pedido por aqui ainda.</p>
                    <Link to="/editor" className="btn btn-ghost btn-sm">criar uma capinha</Link>
                  </div>
                ) : (
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>pedido</th>
                          <th>cliente</th>
                          <th>itens</th>
                          <th>total</th>
                          <th>status</th>
                          <th>data</th>
                          <th />
                        </tr>
                      </thead>
                      <tbody>
                        {orders.map((order) => (
                          <tr
                            key={order.id}
                            className={selectedId === order.id ? 'is-selected' : ''}
                            onClick={() => setSelectedId(order.id)}
                          >
                            <td><strong>{order.code}</strong></td>
                            <td>
                              {order.customerName}
                              <br />
                              <span className="micro">{order.customerPhone || 'sem telefone'}</span>
                            </td>
                            <td>{order.itemCount}</td>
                            <td>{money(order.total)}</td>
                            <td><span className={`status-pill status-${order.status}`}>{statusLabel(order.status)}</span></td>
                            <td>{formatDate(order.createdAt)}</td>
                            <td>
                              <button
                                className="link-btn"
                                type="button"
                                onClick={(event) => { event.stopPropagation(); setSelectedId(order.id); }}
                              >
                                ver
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {selectedId && (
                <OrderDetail
                  orderId={selectedId}
                  onClose={() => setSelectedId(null)}
                  onUpdated={() => load()}
                />
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
