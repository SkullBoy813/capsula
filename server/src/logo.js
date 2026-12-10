import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const LOGO_STYLES = ['minimalista', 'geometrico', 'retro', 'organico', 'tipografico'];

const STYLE_PROMPTS = {
  minimalista: 'minimalist flat vector logo mark, thin clean lines, lots of negative space',
  geometrico: 'geometric flat vector logo mark, bold polygons, sharp angles',
  retro: 'retro flat vector logo, vintage sun and stripes, warm colors',
  organico: 'organic flat vector logo, soft flower shapes, hand-drawn feel',
  tipografico: 'typographic logo, bold display lettering',
};

const PALETTES = [
  ['#151515', '#FF4D1F'],
  ['#151515', '#C9B6FF'],
  ['#151515', '#8FD9CB'],
  ['#151515', '#FFB4C8'],
  ['#151515', '#D9F45B'],
  ['#2A1E4A', '#FFE08A'],
];

const STOP_WORDS = new Set([
  'logo', 'de', 'da', 'do', 'das', 'dos', 'para', 'pra', 'com', 'um', 'uma',
  'marca', 'minimalista', 'simples', 'moderno', 'moderna', 'vetor', 'vetorial',
  'preto', 'branco', 'colorido', 'ia', 'ai', 'e',
]);

function hashString(value) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function initialsFrom(prompt) {
  const words = prompt
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word && !STOP_WORDS.has(word));
  const first = words[0]?.[0] || 'c';
  const second = words[1]?.[0] || '';
  return `${first}${second}`.toUpperCase();
}

function demoSvg(prompt, style) {
  const seed = hashString(`${prompt}|${style}`);
  const [ink, accent] = PALETTES[seed % PALETTES.length];
  const initials = initialsFrom(prompt);
  const rotation = (seed % 25) - 12;

  let motif = '';
  if (style === 'geometrico') {
    motif = `
      <polygon points="256,48 452,164 452,348 256,464 60,348 60,164" fill="none" stroke="${ink}" stroke-width="18" stroke-linejoin="round"/>
      <polygon points="256,140 352,300 160,300" fill="${accent}"/>`;
  } else if (style === 'retro') {
    motif = `
      <circle cx="256" cy="266" r="188" fill="${accent}"/>
      <path d="M68 266a188 188 0 0 1 376 0Z" fill="${ink}"/>
      <rect x="68" y="292" width="376" height="22" fill="${ink}"/>
      <rect x="96" y="340" width="320" height="16" fill="${ink}"/>
      <rect x="132" y="380" width="248" height="12" fill="${ink}"/>`;
  } else if (style === 'organico') {
    const petals = 5 + (seed % 3);
    motif = Array.from({ length: petals }, (_, index) => {
      const angle = (360 / petals) * index;
      return `<ellipse cx="256" cy="146" rx="58" ry="102" fill="${index % 2 === 0 ? accent : ink}" transform="rotate(${angle} 256 256)"/>`;
    }).join('');
  } else if (style === 'tipografico') {
    motif = `
      <text x="256" y="336" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-size="236" font-weight="900" fill="${ink}">${initials}</text>
      <rect x="132" y="368" width="248" height="18" fill="${accent}"/>`;
  } else {
    motif = `
      <circle cx="256" cy="256" r="188" fill="none" stroke="${ink}" stroke-width="18"/>
      <path d="M110 336a188 188 0 0 1 292 0" fill="${accent}"/>
      <circle cx="256" cy="256" r="128" fill="none" stroke="${ink}" stroke-width="8" stroke-dasharray="4 14"/>`;
  }

  const badge = style === 'tipografico'
    ? ''
    : `
      <circle cx="256" cy="282" r="88" fill="#F3EFE6" stroke="${ink}" stroke-width="6"/>
      <text x="256" y="318" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-size="100" font-weight="900" fill="${ink}">${initials}</text>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <g transform="rotate(${rotation} 256 256)">${motif}</g>
  ${badge}
</svg>`;
}

function buildAiPrompt(prompt, style) {
  return [
    'Logo mark for a custom phone case print.',
    `Idea: ${prompt}.`,
    `Style: ${STYLE_PROMPTS[style] || STYLE_PROMPTS.minimalista}.`,
    'Single centered logo mark, flat vector look, bold readable shapes, strong contrast,',
    'no mockup, no phone, no text besides the mark, no watermark, isolated on a plain white background.',
  ].join(' ');
}

function fileName(extension) {
  return `logo-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}.${extension}`;
}

async function saveProviderImage(first, uploadsDir) {
  if (first?.b64_json) {
    const buffer = Buffer.from(first.b64_json, 'base64');
    const name = fileName('png');
    fs.writeFileSync(path.join(uploadsDir, name), buffer);
    return name;
  }
  if (first?.url) {
    const response = await fetch(first.url);
    if (!response.ok) throw new Error(`Não foi possível baixar a imagem (${response.status}).`);
    const contentType = response.headers.get('content-type') || 'image/png';
    const extension = contentType.includes('jpeg') ? 'jpg'
      : contentType.includes('webp') ? 'webp'
        : contentType.includes('svg') ? 'svg'
          : 'png';
    const buffer = Buffer.from(await response.arrayBuffer());
    const name = fileName(extension);
    fs.writeFileSync(path.join(uploadsDir, name), buffer);
    return name;
  }
  throw new Error('O provedor não retornou nenhuma imagem.');
}

export function logoProviders() {
  const providers = [];

  if (process.env.IMAGE_API_KEY) {
    const url = (process.env.IMAGE_API_URL || 'https://api.openai.com/v1').toLowerCase();
    const label = url.includes('recraft') ? 'Recraft'
      : url.includes('openai') ? 'OpenAI'
        : 'API de imagem';
    providers.push({ id: 'image-api', label, configured: true, free: false });
  }

  if (process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_API_TOKEN) {
    providers.push({ id: 'cloudflare', label: 'Cloudflare Workers AI', configured: true, free: true });
  }

  providers.push({ id: 'demo', label: 'Demo local', configured: true, free: true });

  const active = providers.find((provider) => provider.id !== 'demo') || providers[0];
  return { active, providers };
}

export async function generateLogo({ prompt, style, uploadsDir }) {
  const apiKey = process.env.IMAGE_API_KEY;
  const cfAccount = process.env.CLOUDFLARE_ACCOUNT_ID;
  const cfToken = process.env.CLOUDFLARE_API_TOKEN;

  // Opção gratuita: Cloudflare Workers AI (10.000 Neurons/dia no plano free).
  if (!apiKey && cfAccount && cfToken) {
    const model = process.env.CLOUDFLARE_IMAGE_MODEL || '@cf/black-forest-labs/flux-1-schnell';
    const steps = Math.min(8, Math.max(1, Number(process.env.CLOUDFLARE_IMAGE_STEPS) || 4));
    const response = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${cfAccount}/ai/run/${model}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${cfToken}`,
        },
        body: JSON.stringify({ prompt: buildAiPrompt(prompt, style), steps }),
      },
    );

    if (!response.ok) {
      const detail = (await response.text()).slice(0, 300);
      throw new Error(`Cloudflare Workers AI respondeu ${response.status}: ${detail}`);
    }

    const data = await response.json();
    const base64 = data.result?.image;
    if (!base64) throw new Error('Cloudflare Workers AI não retornou imagem.');

    const name = fileName('jpg');
    fs.writeFileSync(path.join(uploadsDir, name), Buffer.from(base64, 'base64'));
    return { url: `/uploads/${name}`, provider: 'cloudflare', blend: 'multiply' };
  }

  if (!apiKey) {
    const name = fileName('svg');
    fs.writeFileSync(path.join(uploadsDir, name), demoSvg(prompt, style));
    return { url: `/uploads/${name}`, provider: 'demo', blend: 'source-over' };
  }

  const baseUrl = (process.env.IMAGE_API_URL || 'https://api.openai.com/v1').replace(/\/+$/, '');
  const model = process.env.IMAGE_MODEL || 'gpt-image-1';
  const body = {
    model,
    prompt: buildAiPrompt(prompt, style),
  };
  if (process.env.IMAGE_SIZE) body.size = process.env.IMAGE_SIZE;
  if (process.env.IMAGE_BACKGROUND) body.background = process.env.IMAGE_BACKGROUND;

  const response = await fetch(`${baseUrl}/images/generations`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const detail = (await response.text()).slice(0, 300);
    throw new Error(`Provedor de imagem respondeu ${response.status}: ${detail}`);
  }

  const data = await response.json();
  const name = await saveProviderImage(data.data?.[0], uploadsDir);
  return { url: `/uploads/${name}`, provider: 'ai', blend: body.background === 'transparent' ? 'source-over' : 'multiply' };
}
