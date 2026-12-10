import { useEffect, useState } from 'react';
import { money } from '../../../shared/catalog.js';
import { useCart } from '../context/CartContext.jsx';

const EMPTY_FORM = {
  name: '',
  address: '',
  cep: '',
  payment: 'Pix',
  notes: '',
};

export default function CheckoutModal() {
  const {
    items, subtotal, shipping, total, isCheckoutOpen,
    closeCheckout, clearCart, lastOrder, setLastOrder,
  } = useCart();
  const [form, setForm] = useState(EMPTY_FORM);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isCheckoutOpen) return undefined;
    const handleKey = (event) => {
      if (event.key === 'Escape') closeCheckout();
    };
    document.addEventListener('keydown', handleKey);
    document.body.classList.add('has-overlay');
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.classList.remove('has-overlay');
    };
  }, [isCheckoutOpen, closeCheckout]);

  useEffect(() => {
    if (!isCheckoutOpen) {
      setForm(EMPTY_FORM);
      setError('');
      setSending(false);
    }
  }, [isCheckoutOpen]);

  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSending(true);
    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer: form,
          items: items.map((item) => ({
            finishId: item.finishId,
            modelName: item.modelName,
            design: item.design,
            production: item.production,
            qty: item.qty,
          })),
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Não foi possível fechar o pedido.');

      setLastOrder(data);
      clearCart();
      window.open(data.whatsappUrl, '_blank', 'noopener,noreferrer');
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className={`modal-layer ${isCheckoutOpen ? 'is-open' : ''}`} aria-hidden={!isCheckoutOpen} inert={!isCheckoutOpen}>
      <div className="modal-backdrop" onClick={closeCheckout} role="presentation" />
      <div className="modal" role="dialog" aria-modal="true" aria-label="Fechar pedido">
        <header className="modal-head">
          <h2>fechar pedido</h2>
          <button className="icon-btn" type="button" onClick={closeCheckout} aria-label="Fechar">✕</button>
        </header>

        <div className="modal-body">
          {lastOrder ? (
            <div className="checkout-success">
              <span className="success-emoji">🎉</span>
              <h3>pedido enviado!</h3>
              <p>
                Seu pedido <strong>{lastOrder.orderCode}</strong> foi registrado.
                Finalize a compra na conversa do WhatsApp com a gente.
              </p>
              <a
                className="btn btn-primary btn-block"
                href={lastOrder.whatsappUrl}
                target="_blank"
                rel="noreferrer"
              >
                abrir conversa no whatsapp →
              </a>
              <p className="micro">
                Se o WhatsApp não abriu automaticamente, use o botão acima.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <div className="field">
                <label htmlFor="co-name">nome</label>
                <input id="co-name" name="name" required value={form.name} onChange={updateField} placeholder="Seu nome completo" />
              </div>
              <div className="field">
                <label htmlFor="co-address">endereço</label>
                <input id="co-address" name="address" required value={form.address} onChange={updateField} placeholder="Rua, número, cidade" />
              </div>
              <div className="form-grid">
                <div className="field">
                  <label htmlFor="co-cep">cep</label>
                  <input id="co-cep" name="cep" required value={form.cep} onChange={updateField} placeholder="00000-000" />
                </div>
                <div className="field">
                  <label htmlFor="co-pay">pagamento</label>
                  <select id="co-pay" name="payment" value={form.payment} onChange={updateField}>
                    <option>Pix</option>
                    <option>Cartão de crédito</option>
                    <option>Boleto</option>
                    <option>Combinar no WhatsApp</option>
                  </select>
                </div>
              </div>
              <div className="field">
                <label htmlFor="co-notes">observações (opcional)</label>
                <textarea id="co-notes" name="notes" rows="2" value={form.notes} onChange={updateField} placeholder="Algum detalhe pro seu pedido?" />
              </div>

              <div className="checkout-summary">
                <div className="summary-row"><span>subtotal</span><span>{money(subtotal)}</span></div>
                <div className="summary-row"><span>frete</span><span>{shipping === 0 ? 'grátis' : money(shipping)}</span></div>
                <div className="summary-row summary-total"><span>total</span><strong>{money(total)}</strong></div>
              </div>

              {error && <p className="form-error">{error}</p>}

              <button className="btn btn-primary btn-block" type="submit" disabled={sending}>
                {sending ? 'enviando pedido…' : 'confirmar e enviar no whatsapp'}
              </button>
              <p className="micro">
                Você será levado ao WhatsApp com o resumo do pedido já preenchido.
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
