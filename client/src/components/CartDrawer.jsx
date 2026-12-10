import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { money } from '../../../shared/catalog.js';
import { useCart } from '../context/CartContext.jsx';

export default function CartDrawer() {
  const {
    items, subtotal, total, shipping, freeShipping, isCartOpen,
    closeCart, removeItem, changeQty, openCheckout,
  } = useCart();

  useEffect(() => {
    if (!isCartOpen) return undefined;
    const handleKey = (event) => {
      if (event.key === 'Escape') closeCart();
    };
    document.addEventListener('keydown', handleKey);
    document.body.classList.add('has-overlay');
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.classList.remove('has-overlay');
    };
  }, [isCartOpen, closeCart]);

  return (
    <div className={`cart-layer ${isCartOpen ? 'is-open' : ''}`}>
      <div className="cart-backdrop" onClick={closeCart} role="presentation" />
      <aside className="cart-drawer" aria-label="Carrinho de compras" aria-hidden={!isCartOpen} inert={!isCartOpen}>
        <header className="cart-head">
          <h2>seu carrinho</h2>
          <button className="icon-btn" type="button" onClick={closeCart} aria-label="Fechar carrinho">✕</button>
        </header>

        <div className="cart-body">
          {items.length === 0 ? (
            <div className="cart-empty">
              <span className="cart-empty-emoji">🛍️</span>
              <p>Seu carrinho está vazio.</p>
              <Link to="/editor" className="btn btn-primary btn-sm" onClick={closeCart}>criar uma capinha</Link>
            </div>
          ) : items.map((item) => (
            <article className="cart-item" key={item.id}>
              <div className="cart-thumb">
                <span className="thumb-case">
                  <img src={item.design} alt="Prévia do design da capinha" />
                </span>
              </div>
              <div className="cart-item-info">
                <strong>Capinha {item.finishName}</strong>
                <span className="cart-item-model">{item.modelName}</span>
                <div className="cart-item-bottom">
                  <span className="cart-item-price">{money(item.price)}</span>
                  <div className="qty">
                    <button type="button" onClick={() => changeQty(item.id, -1)} aria-label="Diminuir quantidade">−</button>
                    <span>{item.qty}</span>
                    <button type="button" onClick={() => changeQty(item.id, 1)} aria-label="Aumentar quantidade">+</button>
                  </div>
                </div>
              </div>
              <button className="cart-item-remove" type="button" onClick={() => removeItem(item.id)} aria-label="Remover item">✕</button>
            </article>
          ))}
        </div>

        <footer className="cart-foot">
          <div className="cart-total-row">
            <span>total</span>
            <strong>{money(subtotal)}</strong>
          </div>
          <p className="micro">
            {items.length === 0
              ? ''
              : subtotal >= freeShipping
                ? '✶ você ganhou frete grátis'
                : `faltam ${money(freeShipping - subtotal)} pro frete grátis`}
          </p>
          {items.length > 0 && shipping > 0 && (
            <p className="micro">frete estimado: {money(shipping)} · total {money(total)}</p>
          )}
          <button
            className="btn btn-primary btn-block"
            id="checkout-btn"
            type="button"
            onClick={openCheckout}
            disabled={items.length === 0}
          >
            fechar pedido no whatsapp
          </button>
        </footer>
      </aside>
    </div>
  );
}
