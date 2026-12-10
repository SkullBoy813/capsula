import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const ORDER_STATUSES = [
  'novo',
  'aguardando_pagamento',
  'pago',
  'em_producao',
  'enviado',
  'concluido',
  'cancelado',
];

const nowIso = () => new Date().toISOString();

/* ---------- banco ---------- */

export function openDatabase(file) {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new Database(file);
  db.pragma('busy_timeout = 5000');
  if (db.pragma('journal_mode', { simple: true }) !== 'wal') {
    db.pragma('journal_mode = WAL');
  }
  db.pragma('foreign_keys = ON');
  migrate(db);
  return db;
}

function migrate(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS admins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      password_salt TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      status TEXT NOT NULL DEFAULT 'novo',
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL DEFAULT '',
      customer_address TEXT NOT NULL,
      customer_cep TEXT NOT NULL,
      payment_method TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      subtotal_cents INTEGER NOT NULL,
      shipping_cents INTEGER NOT NULL,
      total_cents INTEGER NOT NULL,
      whatsapp_url TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      finish_id TEXT NOT NULL,
      finish_name TEXT NOT NULL,
      model_name TEXT NOT NULL,
      design_url TEXT NOT NULL,
      production_url TEXT NOT NULL DEFAULT '',
      unit_price_cents INTEGER NOT NULL,
      qty INTEGER NOT NULL,
      line_total_cents INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
    CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at);
    CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  // Migração para bancos criados antes do arquivo de produção.
  const itemColumns = db.prepare('PRAGMA table_info(order_items)').all().map((column) => column.name);
  if (!itemColumns.includes('production_url')) {
    db.exec("ALTER TABLE order_items ADD COLUMN production_url TEXT NOT NULL DEFAULT ''");
  }
}

/* ---------- senhas e sessão ---------- */

export function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  return {
    hash: crypto.scryptSync(password, salt, 64).toString('hex'),
    salt,
  };
}

export function verifyPassword(password, hash, salt) {
  const candidate = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, 'hex');
  return candidate.length === expected.length && crypto.timingSafeEqual(candidate, expected);
}

export function createSessionToken(adminId, secret, ttlMs = 7 * 24 * 60 * 60 * 1000) {
  const payload = Buffer
    .from(JSON.stringify({ sub: adminId, exp: Date.now() + ttlMs }))
    .toString('base64url');
  const signature = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

export function verifySessionToken(token, secret) {
  if (typeof token !== 'string') return null;
  const [payload, signature] = token.split('.');
  if (!payload || !signature) return null;

  const expected = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  const received = Buffer.from(signature);
  const wanted = Buffer.from(expected);
  if (received.length !== wanted.length || !crypto.timingSafeEqual(received, wanted)) return null;

  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString());
    return data.exp > Date.now() ? data : null;
  } catch {
    return null;
  }
}

export function ensureAdmin(db, { email, password }) {
  const existing = db.prepare('SELECT COUNT(*) AS total FROM admins').get().total;
  if (existing > 0) return null;

  const { hash, salt } = hashPassword(password);
  db.prepare(
    'INSERT INTO admins (email, password_hash, password_salt, created_at) VALUES (?, ?, ?, ?)',
  ).run(email.toLowerCase(), hash, salt, nowIso());

  return { email: email.toLowerCase(), created: true };
}

/* ---------- configurações ---------- */

export function getSetting(db, key, fallback = null) {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
  return row ? row.value : fallback;
}

export function setSetting(db, key, value) {
  db.prepare(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
  ).run(key, String(value ?? ''));
}

export function getOrCreateSessionSecret(db) {
  const existing = getSetting(db, 'session_secret');
  if (existing) return existing;
  const secret = crypto.randomBytes(32).toString('hex');
  setSetting(db, 'session_secret', secret);
  return secret;
}

/* ---------- pedidos ---------- */

export function createOrder(db, order) {
  const insertOrder = db.prepare(`
    INSERT INTO orders (
      code, status, customer_name, customer_phone, customer_address, customer_cep,
      payment_method, notes, subtotal_cents, shipping_cents, total_cents,
      whatsapp_url, created_at, updated_at
    ) VALUES (
      @code, @status, @customerName, @customerPhone, @customerAddress, @customerCep,
      @paymentMethod, @notes, @subtotalCents, @shippingCents, @totalCents,
      @whatsappUrl, @createdAt, @updatedAt
    )
  `);

  const insertItem = db.prepare(`
    INSERT INTO order_items (
      order_id, finish_id, finish_name, model_name, design_url, production_url,
      unit_price_cents, qty, line_total_cents
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const transaction = db.transaction((data) => {
    const createdAt = data.createdAt || nowIso();
    const info = insertOrder.run({
      code: data.code,
      status: data.status || 'novo',
      customerName: data.customerName,
      customerPhone: data.customerPhone || '',
      customerAddress: data.customerAddress,
      customerCep: data.customerCep,
      paymentMethod: data.paymentMethod || '',
      notes: data.notes || '',
      subtotalCents: data.subtotalCents,
      shippingCents: data.shippingCents,
      totalCents: data.totalCents,
      whatsappUrl: data.whatsappUrl || '',
      createdAt,
      updatedAt: createdAt,
    });

    const orderId = Number(info.lastInsertRowid);
    for (const item of data.items) {
      insertItem.run(
        orderId,
        item.finishId,
        item.finishName,
        item.modelName,
        item.designUrl,
        item.productionUrl || '',
        item.unitPriceCents,
        item.qty,
        item.unitPriceCents * item.qty,
      );
    }

    return { id: orderId, code: data.code };
  });

  return transaction(order);
}

export function serializeOrder(row, items = []) {
  return {
    id: row.id,
    code: row.code,
    status: row.status,
    customer: {
      name: row.customer_name,
      phone: row.customer_phone,
      address: row.customer_address,
      cep: row.customer_cep,
    },
    paymentMethod: row.payment_method,
    notes: row.notes,
    subtotal: row.subtotal_cents / 100,
    shipping: row.shipping_cents / 100,
    total: row.total_cents / 100,
    whatsappUrl: row.whatsapp_url,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    items: items.map((item) => ({
      id: item.id,
      finishId: item.finish_id,
      finishName: item.finish_name,
      modelName: item.model_name,
      design: item.design_url,
      production: item.production_url,
      price: item.unit_price_cents / 100,
      qty: item.qty,
      total: item.line_total_cents / 100,
    })),
  };
}

export function getOrder(db, id) {
  const row = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
  if (!row) return null;
  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ? ORDER BY id').all(id);
  return serializeOrder(row, items);
}

export function listOrders(db, { status, q, limit = 50, offset = 0 } = {}) {
  const where = [];
  const params = [];

  if (status && ORDER_STATUSES.includes(status)) {
    where.push('o.status = ?');
    params.push(status);
  }
  if (q) {
    where.push('(o.code LIKE ? OR o.customer_name LIKE ? OR o.customer_phone LIKE ?)');
    const like = `%${q}%`;
    params.push(like, like, like);
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const total = db.prepare(`SELECT COUNT(*) AS total FROM orders o ${whereSql}`).get(...params).total;
  const rows = db.prepare(`
    SELECT o.*, (SELECT COUNT(*) FROM order_items i WHERE i.order_id = o.id) AS item_count
    FROM orders o
    ${whereSql}
    ORDER BY o.created_at DESC, o.id DESC
    LIMIT ? OFFSET ?
  `).all(...params, limit, offset);

  return {
    total,
    orders: rows.map((row) => ({
      id: row.id,
      code: row.code,
      status: row.status,
      customerName: row.customer_name,
      customerPhone: row.customer_phone,
      total: row.total_cents / 100,
      itemCount: row.item_count,
      createdAt: row.created_at,
    })),
  };
}

export function updateOrderStatus(db, id, status) {
  const result = db.prepare('UPDATE orders SET status = ?, updated_at = ? WHERE id = ?')
    .run(status, nowIso(), id);
  return result.changes > 0;
}

export function orderStats(db) {
  const byStatus = Object.fromEntries(ORDER_STATUSES.map((status) => [status, 0]));
  for (const row of db.prepare('SELECT status, COUNT(*) AS total FROM orders GROUP BY status').all()) {
    byStatus[row.status] = row.total;
  }

  const totals = db.prepare(`
    SELECT COUNT(*) AS total, COALESCE(SUM(total_cents), 0) AS revenue
    FROM orders WHERE status != 'cancelado'
  `).get();

  return {
    totalOrders: totals.total,
    revenue: totals.revenue / 100,
    byStatus,
    openOrders: byStatus.novo + byStatus.aguardando_pagamento + byStatus.pago + byStatus.em_producao,
  };
}
