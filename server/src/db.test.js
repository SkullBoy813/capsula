import test from 'node:test';
import assert from 'node:assert/strict';
import {
  openDatabase,
  ensureAdmin,
  verifyPassword,
  createSessionToken,
  verifySessionToken,
  createOrder,
  getOrder,
  listOrders,
  updateOrderStatus,
  orderStats,
  getSetting,
  setSetting,
} from './db.js';

test('admin, sessão, pedido, status e configurações', () => {
  const db = openDatabase(':memory:');

  try {
    const created = ensureAdmin(db, { email: 'Admin@Loja.com', password: 'senha123' });
    assert.equal(created.created, true);
    assert.equal(ensureAdmin(db, { email: 'outro@x.com', password: 'x' }), null);

    const admin = db.prepare('SELECT * FROM admins WHERE email = ?').get('admin@loja.com');
    assert.ok(admin);
    assert.equal(verifyPassword('senha123', admin.password_hash, admin.password_salt), true);
    assert.equal(verifyPassword('errada', admin.password_hash, admin.password_salt), false);

    const token = createSessionToken(admin.id, 'segredo');
    assert.equal(verifySessionToken(token, 'segredo').sub, admin.id);
    assert.equal(verifySessionToken(token, 'outro-segredo'), null);
    assert.equal(verifySessionToken('token.invalido', 'segredo'), null);

    const order = createOrder(db, {
      code: 'CPS-0001',
      status: 'novo',
      customerName: 'Ana Souza',
      customerPhone: '11999998888',
      customerAddress: 'Rua das Capinhas, 42',
      customerCep: '01000-000',
      paymentMethod: 'Pix',
      notes: 'Presente',
      subtotalCents: 5990,
      shippingCents: 1490,
      totalCents: 7480,
      whatsappUrl: 'https://wa.me/5511999999999',
      items: [
        {
          finishId: 'clear',
          finishName: 'Crystal',
          modelName: 'iPhone 16',
          designUrl: '/uploads/design-1.jpg',
          productionUrl: '/uploads/design-1-producao.svg',
          unitPriceCents: 5990,
          qty: 1,
        },
      ],
    });

    const loaded = getOrder(db, order.id);
    assert.equal(loaded.code, 'CPS-0001');
    assert.equal(loaded.total, 74.8);
    assert.equal(loaded.items.length, 1);
    assert.equal(loaded.items[0].total, 59.9);
    assert.equal(loaded.items[0].production, '/uploads/design-1-producao.svg');
    assert.equal(loaded.status, 'novo');

    assert.equal(listOrders(db, { q: 'Ana' }).total, 1);
    assert.equal(listOrders(db, { q: 'CPS-0001' }).total, 1);
    assert.equal(listOrders(db, { status: 'pago' }).total, 0);

    assert.equal(updateOrderStatus(db, order.id, 'pago'), true);
    assert.equal(getOrder(db, order.id).status, 'pago');
    assert.equal(updateOrderStatus(db, 999, 'pago'), false);

    setSetting(db, 'pix_key', 'chave@teste.com');
    assert.equal(getSetting(db, 'pix_key'), 'chave@teste.com');
    assert.equal(getSetting(db, 'nao_existe', 'fallback'), 'fallback');

    const stats = orderStats(db);
    assert.equal(stats.totalOrders, 1);
    assert.equal(stats.revenue, 74.8);
    assert.equal(stats.byStatus.pago, 1);
  } finally {
    db.close();
  }
});
