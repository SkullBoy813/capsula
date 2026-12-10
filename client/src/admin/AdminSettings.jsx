import { useEffect, useState } from 'react';
import { THEME_COLORS } from '../../../shared/catalog.js';
import { adminApi } from './adminApi.js';
import { applyTheme } from '../theme.js';

const EMPTY_FORM = { whatsapp_number: '', pix_key: '', theme: {} };

export default function AdminSettings() {
  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    adminApi.settings()
      .then((data) => {
        if (alive) setForm({ ...EMPTY_FORM, ...data.settings, theme: data.settings.theme || {} });
      })
      .catch((err) => { if (alive) setError(err.message); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  const update = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setMessage('');
  };

  const updateTheme = (id, value) => {
    const theme = { ...form.theme, [id]: value };
    setForm((prev) => ({ ...prev, theme }));
    applyTheme(theme);
    setMessage('');
  };

  const resetTheme = () => {
    const cleared = Object.fromEntries(THEME_COLORS.map((color) => [color.id, '']));
    setForm((prev) => ({ ...prev, theme: cleared }));
    applyTheme({});
    setMessage('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setMessage('');
    setError('');
    try {
      const data = await adminApi.saveSettings(form);
      setForm({ ...EMPTY_FORM, ...data.settings, theme: data.settings.theme || {} });
      applyTheme(data.settings.theme || {});
      setMessage('Configurações salvas ✶');
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p className="admin-muted">carregando configurações…</p>;

  return (
    <form className="admin-settings" onSubmit={handleSubmit}>
      <div className="field">
        <label htmlFor="set-whatsapp">WhatsApp da loja</label>
        <input
          id="set-whatsapp"
          name="whatsapp_number"
          value={form.whatsapp_number}
          onChange={update}
          placeholder="5511999999999"
        />
        <p className="micro">Só dígitos, com DDI e DDD. É o número que recebe os pedidos.</p>
      </div>

      <div className="field">
        <label htmlFor="set-pix">Chave Pix</label>
        <input
          id="set-pix"
          name="pix_key"
          value={form.pix_key}
          onChange={update}
          placeholder="e-mail, telefone, CPF/CNPJ ou chave aleatória"
        />
        <p className="micro">Ela vai no resumo do pedido enviado pelo WhatsApp.</p>
      </div>

      <fieldset className="theme-editor">
        <legend>cores do site</legend>
        <p className="micro">Aplicadas na loja e no painel. A prévia é ao vivo; salve para manter.</p>
        <div className="theme-grid">
          {THEME_COLORS.map((color) => {
            const value = form.theme[color.id] || color.default;
            return (
              <label key={color.id} className="theme-color">
                <span>{color.label}</span>
                <span className="theme-color-row">
                  <input
                    type="color"
                    value={value}
                    onChange={(event) => updateTheme(color.id, event.target.value)}
                    aria-label={`Cor de ${color.label}`}
                  />
                  <code>{value}</code>
                </span>
              </label>
            );
          })}
        </div>
        <button className="link-btn" type="button" onClick={resetTheme}>restaurar padrão</button>
      </fieldset>

      {message && <p className="admin-success">{message}</p>}
      {error && <p className="form-error">{error}</p>}

      <button className="btn btn-primary" type="submit" disabled={saving}>
        {saving ? 'salvando…' : 'salvar configurações'}
      </button>
    </form>
  );
}
