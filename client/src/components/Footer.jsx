import { useState } from 'react';
import { Link } from 'react-router-dom';

export default function Footer() {
  const [subscribed, setSubscribed] = useState(false);

  const handleNewsletter = (event) => {
    event.preventDefault();
    setSubscribed(true);
  };

  return (
    <footer className="site-footer">
      <div className="footer-top">
        <div className="footer-brand">
          <Link to="/" className="brand brand--light">
            cápsula<span className="brand-dot">.</span>
          </Link>
          <p>capinhas que são a sua cara.</p>
        </div>
        <div className="footer-col">
          <h4>loja</h4>
          <a href="#modelos">modelos</a>
          <Link to="/editor">editor de capinhas</Link>
          <a href="#como-funciona">como funciona</a>
        </div>
        <div className="footer-col">
          <h4>ajuda</h4>
          <a href="#">trocas e devoluções</a>
          <a href="#">prazo de entrega</a>
          <a href="#">compatibilidade</a>
        </div>
        <form className="newsletter" onSubmit={handleNewsletter}>
          <h4>fica ligado ✶</h4>
          <p>Novidades, drops e cupons. Sem spam, prometido.</p>
          {subscribed ? (
            <p className="newsletter-ok">✶ pronto! agora é só esperar as novidades.</p>
          ) : (
            <div className="newsletter-row">
              <input type="email" required placeholder="seu@email.com" aria-label="Seu e-mail" />
              <button className="btn btn-primary" type="submit">→</button>
            </div>
          )}
        </form>
      </div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} cápsula · protótipo</span>
        <span>feito com ♥ em são paulo</span>
      </div>
    </footer>
  );
}
