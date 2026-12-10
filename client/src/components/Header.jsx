import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext.jsx';

export default function Header() {
  const { count, openCart } = useCart();

  return (
    <header className="site-header">
      <Link to="/" className="brand" aria-label="Cápsula, página inicial">
        cápsula<span className="brand-dot">.</span>
      </Link>
      <nav className="site-nav" aria-label="Navegação principal">
        <a href="#modelos">modelos</a>
        <a href="#como-funciona">como funciona</a>
        <Link to="/editor">editor</Link>
      </nav>
      <div className="header-actions">
        <button className="cart-btn" type="button" onClick={openCart} aria-label="Abrir carrinho">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M6 8h12l1 12H5L6 8Z" />
            <path d="M9 8V6a3 3 0 0 1 6 0v2" />
          </svg>
          <span className="cart-count">{count}</span>
        </button>
        <Link to="/editor" className="btn btn-ink">criar capinha</Link>
      </div>
    </header>
  );
}
