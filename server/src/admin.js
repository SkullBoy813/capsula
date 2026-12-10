import express from 'express';
import {
  ORDER_STATUSES,
  verifyPassword,
  createSessionToken,
  verifySessionToken,
  listOrders,
  getOrder,
  updateOrderStatus,
  orderStats,
  getSetting,
  setSetting,
} from './db.js';
import { THEME_COLORS } from '../../shared/catalog.js';

const ADMIN_COOKIE = 'capsula_admin';
const SESSION_SECONDS = 7 * 24 * 60 * 60;
const MAX_ATTEMPTS = 5;
const LOCK_MS = 15 * 60 * 1000;
const SETTINGS_KEYS = ['whatsapp_number', 'pix_key'];
const HEX = /^#[0-9a-f]{6}$/i;

function readCookie(req, name) {
  const header = req.headers.cookie || '';
  for (const part of header.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return decodeURIComponent(rest.join('='));
  }
  return null;
}

function setAdminCookie(res, value, maxAge = SESSION_SECONDS) {
  const parts = [
    `${ADMIN_COOKIE}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    `Max-Age=${maxAge}`,
  ];
  if (process.env.NODE_ENV === 'production') parts.push('Secure');
  res.append('Set-Cookie', parts.join('; '));
}

function readSettings(db) {
  return {
    whatsapp_number: getSetting(db, 'whatsapp_number', ''),
    pix_key: getSetting(db, 'pix_key', ''),
    theme: Object.fromEntries(
      THEME_COLORS.map((color) => [color.id, getSetting(db, `theme_${color.id}`, '')]),
    ),
  };
}

export function createAdminRouter({ db, sessionSecret }) {
  const router = express.Router();
  const attempts = new Map();

  const requireAdmin = (req, res, next) => {
    const payload = verifySessionToken(readCookie(req, ADMIN_COOKIE), sessionSecret);
    if (!payload) return res.status(401).json({ error: 'Faça login para continuar.' });

    const admin = db.prepare('SELECT id, email FROM admins WHERE id = ?').get(payload.sub);
    if (!admin) return res.status(401).json({ error: 'Faça login para continuar.' });

    req.admin = admin;
    return next();
  };

  router.post('/login', (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const ip = req.ip || 'local';
    const attempt = attempts.get(ip);

    if (attempt?.lockedUntil > Date.now()) {
      return res.status(429).json({ error: 'Muitas tentativas. Tente novamente em 15 minutos.' });
    }

    const admin = db.prepare('SELECT * FROM admins WHERE email = ?').get(email);
    if (!admin || !verifyPassword(password, admin.password_hash, admin.password_salt)) {
      const current = attempts.get(ip) || { count: 0, lockedUntil: 0 };
      current.count += 1;
      if (current.count >= MAX_ATTEMPTS) {
        current.count = 0;
        current.lockedUntil = Date.now() + LOCK_MS;
      }
      attempts.set(ip, current);
      return res.status(401).json({ error: 'E-mail ou senha inválidos.' });
    }

    attempts.delete(ip);
    setAdminCookie(res, createSessionToken(admin.id, sessionSecret));
    return res.json({ admin: { id: admin.id, email: admin.email } });
  });

  router.post('/logout', (_req, res) => {
    setAdminCookie(res, '', 0);
    res.json({ ok: true });
  });

  router.get('/me', requireAdmin, (req, res) => {
    res.json({ admin: req.admin });
  });

  router.get('/orders', requireAdmin, (req, res) => {
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
    const offset = Math.max(0, Number(req.query.offset) || 0);
    res.json(listOrders(db, {
      status: String(req.query.status || ''),
      q: String(req.query.q || '').trim(),
      limit,
      offset,
    }));
  });

  router.get('/orders/:id', requireAdmin, (req, res) => {
    const order = getOrder(db, Number(req.params.id));
    if (!order) return res.status(404).json({ error: 'Pedido não encontrado.' });
    return res.json({ order });
  });

  router.patch('/orders/:id', requireAdmin, (req, res) => {
    const status = String(req.body?.status || '');
    if (!ORDER_STATUSES.includes(status)) {
      return res.status(400).json({ error: 'Status inválido.' });
    }

    const id = Number(req.params.id);
    if (!updateOrderStatus(db, id, status)) {
      return res.status(404).json({ error: 'Pedido não encontrado.' });
    }

    return res.json({ order: getOrder(db, id) });
  });

  router.get('/stats', requireAdmin, (_req, res) => {
    res.json({ stats: orderStats(db) });
  });

  router.get('/settings', requireAdmin, (_req, res) => {
    res.json({ settings: readSettings(db) });
  });

  router.put('/settings', requireAdmin, (req, res) => {
    const theme = req.body?.theme && typeof req.body.theme === 'object' ? req.body.theme : null;

    if (theme) {
      for (const color of THEME_COLORS) {
        const value = String(theme[color.id] ?? '').trim();
        if (value && !HEX.test(value)) {
          return res.status(400).json({ error: `Cor inválida para ${color.label}.` });
        }
      }
    }

    for (const key of SETTINGS_KEYS) {
      if (req.body && key in req.body) {
        setSetting(db, key, String(req.body[key] ?? '').slice(0, 200));
      }
    }

    if (theme) {
      for (const color of THEME_COLORS) {
        if (color.id in theme) {
          setSetting(db, `theme_${color.id}`, String(theme[color.id] ?? '').trim());
        }
      }
    }

    res.json({ settings: readSettings(db) });
  });

  return router;
}
