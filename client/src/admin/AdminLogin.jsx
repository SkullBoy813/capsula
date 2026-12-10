import { useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from './adminApi.js';

export default function AdminLogin({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await adminApi.login(email, password);
      onLogin(data.admin);
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-screen">
      <form className="admin-login" onSubmit={handleSubmit}>
        <Link to="/" className="brand">cápsula<span className="brand-dot">.</span></Link>
        <p className="eyebrow">painel do lojista</p>
        <h1>entrar no estúdio</h1>

        <div className="field">
          <label htmlFor="admin-email">e-mail</label>
          <input
            id="admin-email"
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="voce@loja.com"
            autoComplete="username"
          />
        </div>

        <div className="field">
          <label htmlFor="admin-password">senha</label>
          <input
            id="admin-password"
            type="password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="••••••••"
            autoComplete="current-password"
          />
        </div>

        {error && <p className="form-error">{error}</p>}

        <button className="btn btn-primary btn-block" type="submit" disabled={loading}>
          {loading ? 'entrando…' : 'entrar'}
        </button>
        <Link to="/" className="admin-back">← voltar pra loja</Link>
      </form>
    </div>
  );
}
