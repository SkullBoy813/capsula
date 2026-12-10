import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import {
  FINISHES, PHONE_MODELS, FREE_SHIPPING, SHIPPING, THEME_COLORS, money,
} from '../../shared/catalog.js';
import { LOGO_STYLES, generateLogo, logoProviders } from './logo.js';
import {
  openDatabase, ensureAdmin, getSetting, getOrCreateSessionSecret, createOrder,
} from './db.js';
import { createAdminRouter } from './admin.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SERVER_ROOT = path.resolve(__dirname, '..');
const PROJECT_ROOT = path.resolve(SERVER_ROOT, '..');

// Carrega server/.env sem precisar de dotenv.
try {
  process.loadEnvFile(path.join(SERVER_ROOT, '.env'));
} catch {
  /* .env é opcional */
}

const PORT = Number(process.env.PORT) || 4000;
const WHATSAPP_NUMBER = (process.env.WHATSAPP_NUMBER || '5511999999999').replace(/\D/g, '');
const UPLOADS_DIR = path.join(SERVER_ROOT, 'uploads');
const DATA_DIR = path.join(SERVER_ROOT, 'data');
const DB_FILE = process.env.DATABASE_FILE || path.join(DATA_DIR, 'capsula.db');

fs.mkdirSync(UPLOADS_DIR, { recursive: true });
fs.mkdirSync(DATA_DIR, { recursive: true });

const db = openDatabase(DB_FILE);
const seededAdmin = ensureAdmin(db, {
  email: process.env.ADMIN_EMAIL || 'admin@capsula.local',
  password: process.env.ADMIN_PASSWORD || 'capsula123',
});
if (seededAdmin) {
  const passwordHint = process.env.ADMIN_PASSWORD ? '' : ' (senha padrão: capsula123)';
  console.log(`✶ Admin criado: ${seededAdmin.email}${passwordHint}`);
}
const SESSION_SECRET = process.env.SESSION_SECRET || getOrCreateSessionSecret(db);
const currentWhatsapp = () => (
  getSetting(db, 'whatsapp_number', WHATSAPP_NUMBER) || WHATSAPP_NUMBER
).replace(/\D/g, '');

const app = express();
app.use(cors());
app.use(express.json({ limit: '12mb' }));
app.use('/uploads', express.static(UPLOADS_DIR, { maxAge: '1d' }));
app.use('/api/admin', createAdminRouter({ db, sessionSecret: SESSION_SECRET }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'capsula-api' });
});

app.get('/api/config', (_req, res) => {
  res.json({
    whatsapp: currentWhatsapp(),
    freeShipping: FREE_SHIPPING,
    shipping: SHIPPING,
    theme: Object.fromEntries(
      THEME_COLORS.map((color) => [color.id, getSetting(db, `theme_${color.id}`, '')]),
    ),
  });
});

app.get('/api/catalog', (_req, res) => {
  res.json({ finishes: FINISHES, models: PHONE_MODELS, freeShipping: FREE_SHIPPING, shipping: SHIPPING });
});

/** Recebe a prévia do editor (e opcionalmente o SVG de produção) e devolve as URLs. */
app.post('/api/designs', (req, res) => {
  const { dataUrl, productionSvg } = req.body ?? {};
  const match = typeof dataUrl === 'string'
    ? /^data:image\/(jpeg|png);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl)
    : null;

  if (!match) {
    return res.status(400).json({ error: 'Envie uma imagem JPEG ou PNG em base64.' });
  }

  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length > 8 * 1024 * 1024) {
    return res.status(413).json({ error: 'Imagem maior que 8 MB.' });
  }

  let production = null;
  if (productionSvg != null) {
    const validSvg = typeof productionSvg === 'string'
      && /^\s*(<\?xml[^>]*\?>\s*)?<svg[\s>]/i.test(productionSvg);
    if (!validSvg) {
      return res.status(400).json({ error: 'Arquivo de produção inválido.' });
    }
    if (Buffer.byteLength(productionSvg, 'utf8') > 6 * 1024 * 1024) {
      return res.status(413).json({ error: 'Arquivo de produção maior que 6 MB.' });
    }
    production = productionSvg;
  }

  const ext = match[1] === 'png' ? 'png' : 'jpg';
  const name = `design-${Date.now().toString(36)}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
  fs.writeFileSync(path.join(UPLOADS_DIR, name), buffer);

  let productionUrl = null;
  if (production) {
    const productionName = `${path.basename(name, path.extname(name))}-producao.svg`;
    fs.writeFileSync(path.join(UPLOADS_DIR, productionName), production);
    productionUrl = `/uploads/${productionName}`;
  }

  return res.status(201).json({ url: `/uploads/${name}`, productionUrl });
});

/** Informa qual provedor de logo está ativo (IA real ou demo). */
app.get('/api/logo-providers', (_req, res) => {
  res.json(logoProviders());
});

/** Gera um logo (IA quando configurada, demo local caso contrário). */
app.post('/api/logos', async (req, res) => {
  const prompt = String(req.body?.prompt || '').trim().slice(0, 240);
  const style = LOGO_STYLES.includes(req.body?.style) ? req.body.style : LOGO_STYLES[0];

  if (prompt.length < 3) {
    return res.status(400).json({ error: 'Descreva o logo com pelo menos 3 caracteres.' });
  }

  try {
    const logo = await generateLogo({ prompt, style, uploadsDir: UPLOADS_DIR });
    return res.status(201).json(logo);
  } catch (error) {
    console.error('[logo]', error.message);
    return res.status(502).json({ error: 'Não foi possível gerar o logo agora. Tente novamente.' });
  }
});

/** Cria o pedido no banco e devolve o link pronto do WhatsApp. */
app.post('/api/orders', (req, res) => {
  const { customer = {}, items = [] } = req.body ?? {};
  const name = String(customer.name || '').trim().slice(0, 120);
  const address = String(customer.address || '').trim().slice(0, 240);
  const cep = String(customer.cep || '').trim().slice(0, 20);
  const phone = String(customer.phone || '').trim().slice(0, 30);

  if (!name || !address || !cep) {
    return res.status(400).json({ error: 'Preencha nome, endereço e CEP.' });
  }
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Carrinho vazio.' });
  }

  const normalized = items.map((item) => {
    const finish = FINISHES.find((f) => f.id === item.finishId);
    if (!finish || !item.modelName || !item.design) return null;
    return {
      finishId: finish.id,
      finishName: finish.name,
      modelName: String(item.modelName).slice(0, 80),
      designUrl: String(item.design).slice(0, 300),
      productionUrl: String(item.production || '').startsWith('/uploads/')
        ? String(item.production).slice(0, 300)
        : '',
      unitPriceCents: Math.round(finish.price * 100),
      qty: Math.max(1, Math.min(20, Number(item.qty) || 1)),
    };
  });

  if (normalized.some((item) => !item)) {
    return res.status(400).json({ error: 'Item inválido no carrinho.' });
  }

  const subtotalCents = normalized.reduce((sum, item) => sum + item.unitPriceCents * item.qty, 0);
  const shippingCents = subtotalCents >= FREE_SHIPPING * 100 ? 0 : Math.round(SHIPPING * 100);
  const totalCents = subtotalCents + shippingCents;

  let code;
  do {
    code = `CPS-${crypto.randomInt(1000, 10000)}`;
  } while (db.prepare('SELECT 1 FROM orders WHERE code = ?').get(code));

  const payment = String(customer.payment || 'A combinar').slice(0, 60);
  const notes = String(customer.notes || '').trim().slice(0, 400);
  const pixKey = getSetting(db, 'pix_key', '');
  const origin = `${req.protocol}://${req.get('host')}`;

  const lines = [
    '✶ *NOVO PEDIDO CÁPSULA* ✶',
    `Pedido: *${code}*`,
    '',
    ...normalized.map((item) => `• ${item.qty}x Capinha ${item.finishName} · ${item.modelName} — ${money((item.unitPriceCents * item.qty) / 100)}`),
    '',
    `Subtotal: ${money(subtotalCents / 100)}`,
    `Frete: ${shippingCents === 0 ? 'grátis' : money(shippingCents / 100)}`,
    `*Total: ${money(totalCents / 100)}*`,
  ];
  if (pixKey) lines.push(`Pix: ${pixKey}`);
  lines.push('', `Nome: ${name}`);
  if (phone) lines.push(`WhatsApp: ${phone}`);
  lines.push(`Endereço: ${address}`, `CEP: ${cep}`, `Pagamento: ${payment}`);
  if (notes) lines.push(`Obs: ${notes}`);

  const previews = normalized.filter((item) => item.designUrl.startsWith('/uploads/'));
  if (previews.length) {
    lines.push('', 'Prévias dos designs:');
    previews.forEach((item) => lines.push(`${item.finishName} · ${item.modelName}: ${origin}${item.designUrl}`));
  }

  const productionFiles = normalized.filter((item) => item.productionUrl);
  if (productionFiles.length) {
    lines.push('', 'Arquivos para Corel (SVG):');
    productionFiles.forEach((item) => lines.push(`${item.finishName} · ${item.modelName}: ${origin}${item.productionUrl}`));
  }

  lines.push('', 'Pedido enviado pelo site Cápsula.');

  const whatsappUrl = `https://wa.me/${currentWhatsapp()}?text=${encodeURIComponent(lines.join('\n'))}`;
  const created = createOrder(db, {
    code,
    status: 'novo',
    customerName: name,
    customerPhone: phone,
    customerAddress: address,
    customerCep: cep,
    paymentMethod: payment,
    notes,
    subtotalCents,
    shippingCents,
    totalCents,
    whatsappUrl,
    items: normalized,
  });
  return res.status(201).json({
    orderCode: code,
    orderId: created.id,
    whatsappUrl,
    subtotal: subtotalCents / 100,
    shipping: shippingCents / 100,
    total: totalCents / 100,
  });
});

// Em produção (npm run build + npm start), a API também serve o React compilado.
const DIST = path.join(PROJECT_ROOT, 'client', 'dist');
if (fs.existsSync(DIST)) {
  app.use(express.static(DIST));
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
      return next();
    }
    return res.sendFile(path.join(DIST, 'index.html'));
  });
}

app.use((_req, res) => {
  res.status(404).json({ error: 'Rota não encontrada.' });
});

app.listen(PORT, () => {
  console.log(`✶ Cápsula API em http://localhost:${PORT}`);
});
