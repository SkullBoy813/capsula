import { useEffect, useState } from 'react';
import { adminApi } from './adminApi.js';
import { STATUS_OPTIONS, statusLabel } from './status.js';
import { money } from '../../../shared/catalog.js';

const formatDate = (iso) => new Date(iso).toLocaleString('pt-BR');

export default function OrderDetail({ orderId, onClose, onUpdated }) {
  const [order, setOrder] = useState(null);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError('');
    setSaved(false);
    adminApi.order(orderId)
      .then((data) => {
        if (!alive) return;
        setOrder(data.order);
        setStatus(data.order.status);
      })
      .catch((err) => { if (alive) setError(err.message); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [orderId]);

  const handleSave = async () => {
    setSaving(true);
    setError('');
    setSaved(false);
    try {
      const data = await adminApi.updateStatus(orderId, status);
      setOrder(data.order);
      setStatus(data.order.status);
      setSaved(true);
      onUpdated?.(data.order);
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <aside className="order-detail"><p className="admin-muted">carregando pedido…</p></aside>;
  }

  if (!order) {
    return (
      <aside className="order-detail">
        <p className="form-error">{error || 'Pedido não encontrado.'}</p>
        <button className="btn btn-ghost btn-sm" type="button" onClick={onClose}>fechar</button>
      </aside>
    );
  }

  const customerWhatsapp = order.customer.phone
    ? `https://wa.me/${order.customer.phone.replace(/\D/g, '')}`
    : null;

  return (
    <aside className="order-detail" aria-label={`Detalhes do pedido ${order.code}`}>
      <header className="order-detail-head">
        <div>
          <p className="eyebrow">pedido</p>
          <h2>{order.code}</h2>
          <span className={`status-pill status-${order.status}`}>{statusLabel(order.status)}</span>
        </div>
        <button className="icon-btn" type="button" onClick={onClose} aria-label="Fechar detalhe">✕</button>
      </header>

      <div className="order-detail-meta">
        <span>{formatDate(order.createdAt)}</span>
        <strong>{money(order.total)}</strong>
      </div>

      <section className="order-block">
        <h3>cliente</h3>
        <p>{order.customer.name}</p>
        <p className="micro">{order.customer.address} · CEP {order.customer.cep}</p>
        <p className="micro">Pagamento: {order.paymentMethod || 'a combinar'}</p>
        {order.customer.phone && <p className="micro">WhatsApp: {order.customer.phone}</p>}
        {order.notes && <p className="micro">Obs: {order.notes}</p>}
      </section>

      <section className="order-block">
        <h3>itens</h3>
        <ul className="order-items">
          {order.items.map((item) => (
            <li key={item.id} className="order-item">
              <img src={item.design} alt={`Design da capinha ${item.finishName}`} />
              <div>
                <strong>{item.qty}x Capinha {item.finishName}</strong>
                <span>{item.modelName}</span>
                <span className="micro">{money(item.total)}</span>
                <a href={item.design} target="_blank" rel="noreferrer">abrir arte ↗</a>
                {item.production && (
                  <a href={item.production} target="_blank" rel="noreferrer">arquivo p/ Corel ↗</a>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="order-block">
        <h3>status do pedido</h3>
        <select
          className="select"
          value={status}
          onChange={(event) => { setStatus(event.target.value); setSaved(false); }}
        >
          {STATUS_OPTIONS.map((option) => (
            <option key={option.id} value={option.id}>{option.label}</option>
          ))}
        </select>
        <button
          className="btn btn-primary btn-block btn-sm"
          type="button"
          onClick={handleSave}
          disabled={saving || status === order.status}
        >
          {saving ? 'salvando…' : 'salvar status'}
        </button>
        {saved && <p className="admin-success">status atualizado ✶</p>}
        {error && <p className="form-error">{error}</p>}
      </section>

      <section className="order-block order-links">
        {order.whatsappUrl && (
          <a className="btn btn-ink btn-sm" href={order.whatsappUrl} target="_blank" rel="noreferrer">mensagem do pedido</a>
        )}
        {customerWhatsapp && (
          <a className="btn btn-ghost btn-sm" href={customerWhatsapp} target="_blank" rel="noreferrer">chamar cliente</a>
        )}
      </section>
    </aside>
  );
}
