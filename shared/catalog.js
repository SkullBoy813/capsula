/* Catálogo compartilhado entre a loja (React) e a API (Node). */

export const PHONE_MODELS = [
  {
    id: 'iphone-16-pro-max', name: 'iPhone 16 Pro Max', camera: 'iphone16pro',
    buttonLayout: 'iphone', widthMm: 77.6, heightMm: 163.0, radius: 47,
  },
  {
    id: 'iphone-16', name: 'iPhone 16', camera: 'iphone16',
    buttonLayout: 'iphone', widthMm: 71.6, heightMm: 147.6, radius: 45,
  },
  {
    id: 'iphone-15', name: 'iPhone 15', camera: 'iphone15',
    buttonLayout: 'iphone', widthMm: 71.6, heightMm: 147.6, radius: 45,
  },
  {
    id: 'galaxy-s24-ultra', name: 'Galaxy S24 Ultra', camera: 's24ultra',
    buttonLayout: 'right', widthMm: 79.0, heightMm: 162.3, radius: 34,
  },
  {
    id: 'galaxy-s24', name: 'Galaxy S24', camera: 's24',
    buttonLayout: 'right', widthMm: 70.6, heightMm: 147.0, radius: 38,
  },
  {
    id: 'redmi-note-13', name: 'Redmi Note 13 Pro', camera: 'redmi13pro',
    buttonLayout: 'right', widthMm: 74.2, heightMm: 161.4, radius: 38,
  },
  {
    id: 'moto-edge-50', name: 'Moto Edge 50', camera: 'edge50',
    buttonLayout: 'right', widthMm: 72.4, heightMm: 160.8, radius: 40,
  },
];

export const FINISHES = [
  {
    id: 'clear',
    name: 'Crystal',
    desc: 'Transparente, leve e à prova de queda.',
    price: 59.9,
    swatch: 'linear-gradient(145deg,#ffffff,#cfd8dd)',
  },
  {
    id: 'matte',
    name: 'Matte',
    desc: 'Toque aveludado que não escorrega.',
    price: 69.9,
    swatch: 'linear-gradient(145deg,#333,#111)',
  },
  {
    id: 'magsafe',
    name: 'MagSafe',
    desc: 'Ímã integrado pra carregar sem tirar.',
    price: 89.9,
    swatch: 'linear-gradient(145deg,#f6f4ee,#d8d2c4)',
  },
];

export const FONTS = [
  { id: 'Archivo Black', name: 'Display' },
  { id: 'Space Grotesk', name: 'Grotesk' },
  { id: 'Instrument Serif', name: 'Serifada' },
  { id: 'Caveat', name: 'Manuscrita' },
  { id: 'Bebas Neue', name: 'Condensada' },
];

export const EMOJIS = [
  '✿', '★', '☺', '♥', '⚡', '✶', '☾', '☀', '♡', '✌',
  '🌼', '🌈', '🍒', '🐚', '🦋', '👾', '💫', '🫶', '🐸', '🍄',
  '🌶️', '🧿', '🎧', '🛸', '💋', '🪩', '🧸', '🍋', '🖤', '🤍',
  '😎', '🥲', '🤡', '👁️', '🦴', '🌙', '⭐', '🔥', '💧', '🍀',
];

export const PALETTE = [
  '#F3EFE6', '#FFFFFF', '#151515', '#FF4D1F', '#FFB4C8', '#C9B6FF',
  '#D9F45B', '#8FD9CB', '#8FB8FF', '#FFE08A', '#E7DCC8', '#B7A6F6',
];

export const GRADIENTS = [
  { type: 'linear', angle: 135, colors: ['#C9B6FF', '#FFB4C8'] },
  { type: 'linear', angle: 160, colors: ['#FFE08A', '#FF4D1F'] },
  { type: 'linear', angle: 135, colors: ['#D9F45B', '#8FB8FF'] },
  { type: 'linear', angle: 180, colors: ['#151515', '#4B3F72'] },
  { type: 'linear', angle: 120, colors: ['#F3EFE6', '#C9B6FF'] },
  { type: 'linear', angle: 45, colors: ['#8FD9CB', '#F3EFE6'] },
];

export const FREE_SHIPPING = 120;
export const SHIPPING = 14.9;

/* Cores configuráveis da marca (editáveis no painel admin). */
export const THEME_COLORS = [
  { id: 'paper', label: 'Fundo', cssVar: '--paper', default: '#F3EFE6' },
  { id: 'ink', label: 'Texto', cssVar: '--ink', default: '#151515' },
  { id: 'accent', label: 'Destaque', cssVar: '--orange', default: '#FF4D1F' },
  { id: 'lilac', label: 'Apoio 1', cssVar: '--lilac', default: '#C9B6FF' },
  { id: 'pink', label: 'Apoio 2', cssVar: '--pink', default: '#FFB4C8' },
  { id: 'lime', label: 'Apoio 3', cssVar: '--lime', default: '#D9F45B' },
  { id: 'mint', label: 'Apoio 4', cssVar: '--mint', default: '#8FD9CB' },
];

export const money = (value) => value.toLocaleString('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});
