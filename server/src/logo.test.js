import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { generateLogo, logoProviders } from './logo.js';

test('gera logo demo em SVG quando não há provedor configurado', async (t) => {
  const saved = {
    key: process.env.IMAGE_API_KEY,
    account: process.env.CLOUDFLARE_ACCOUNT_ID,
    token: process.env.CLOUDFLARE_API_TOKEN,
  };
  delete process.env.IMAGE_API_KEY;
  delete process.env.CLOUDFLARE_ACCOUNT_ID;
  delete process.env.CLOUDFLARE_API_TOKEN;

  t.after(() => {
    if (saved.key !== undefined) process.env.IMAGE_API_KEY = saved.key;
    if (saved.account !== undefined) process.env.CLOUDFLARE_ACCOUNT_ID = saved.account;
    if (saved.token !== undefined) process.env.CLOUDFLARE_API_TOKEN = saved.token;
  });

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'capsula-logo-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));

  const result = await generateLogo({ prompt: 'flor da marca Lua', style: 'organico', uploadsDir: dir });

  assert.equal(result.provider, 'demo');
  assert.match(result.url, /^\/uploads\/logo-.+\.svg$/);

  const file = path.join(dir, path.basename(result.url));
  assert.ok(fs.existsSync(file), 'o SVG do logo deve existir em disco');
  const svg = fs.readFileSync(file, 'utf8');
  assert.match(svg, /^<svg[^>]*>/);
  assert.match(svg, /<\/svg>$/);
  assert.equal(logoProviders().active.id, 'demo');
});

test('estilos diferentes produzem logos diferentes', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'capsula-logo-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));

  const savedKey = process.env.IMAGE_API_KEY;
  const savedAccount = process.env.CLOUDFLARE_ACCOUNT_ID;
  const savedToken = process.env.CLOUDFLARE_API_TOKEN;
  delete process.env.IMAGE_API_KEY;
  delete process.env.CLOUDFLARE_ACCOUNT_ID;
  delete process.env.CLOUDFLARE_API_TOKEN;
  t.after(() => {
    if (savedKey !== undefined) process.env.IMAGE_API_KEY = savedKey;
    if (savedAccount !== undefined) process.env.CLOUDFLARE_ACCOUNT_ID = savedAccount;
    if (savedToken !== undefined) process.env.CLOUDFLARE_API_TOKEN = savedToken;
  });

  const a = await generateLogo({ prompt: 'marca Lua', style: 'minimalista', uploadsDir: dir });
  const b = await generateLogo({ prompt: 'marca Lua', style: 'geometrico', uploadsDir: dir });

  assert.notEqual(
    fs.readFileSync(path.join(dir, path.basename(a.url)), 'utf8'),
    fs.readFileSync(path.join(dir, path.basename(b.url)), 'utf8'),
  );
});
