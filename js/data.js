/* Dados compartilhados do protótipo Cápsula. */

const PHONE_MODELS = [
  { id: 'iphone-16-pro-max', name: 'iPhone 16 Pro Max', camera: 'iphone' },
  { id: 'iphone-16', name: 'iPhone 16', camera: 'iphone' },
  { id: 'iphone-15', name: 'iPhone 15', camera: 'iphone' },
  { id: 'galaxy-s24-ultra', name: 'Galaxy S24 Ultra', camera: 'samsung' },
  { id: 'galaxy-s24', name: 'Galaxy S24', camera: 'samsung' },
  { id: 'redmi-note-13', name: 'Redmi Note 13 Pro', camera: 'xiaomi' },
  { id: 'moto-edge-50', name: 'Moto Edge 50', camera: 'pixel' },
];

const FINISHES = [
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

const FONTS = [
  { id: 'Archivo Black', name: 'Display' },
  { id: 'Space Grotesk', name: 'Grotesk' },
  { id: 'Instrument Serif', name: 'Serifada' },
  { id: 'Caveat', name: 'Manuscrita' },
  { id: 'Bebas Neue', name: 'Condensada' },
];

const EMOJIS = [
  '✿', '★', '☺', '♥', '⚡', '✶', '☾', '☀', '♡', '✌',
  '🌼', '🌈', '🍒', '🐚', '🦋', '👾', '💫', '🫶', '🐸', '🍄',
  '🌶️', '🧿', '🎧', '🛸', '💋', '🪩', '🧸', '🍋', '🖤', '🤍',
  '😎', '🥲', '🤡', '👁️', '🦴', '🌙', '⭐', '🔥', '💧', '🍀',
];

const PALETTE = [
  '#F3EFE6', '#FFFFFF', '#151515', '#FF4D1F', '#FFB4C8', '#C9B6FF',
  '#D9F45B', '#8FD9CB', '#8FB8FF', '#FFE08A', '#E7DCC8', '#B7A6F6',
];

const GRADIENTS = [
  { type: 'linear', angle: 135, colors: ['#C9B6FF', '#FFB4C8'] },
  { type: 'linear', angle: 160, colors: ['#FFE08A', '#FF4D1F'] },
  { type: 'linear', angle: 135, colors: ['#D9F45B', '#8FB8FF'] },
  { type: 'linear', angle: 180, colors: ['#151515', '#4B3F72'] },
  { type: 'linear', angle: 120, colors: ['#F3EFE6', '#C9B6FF'] },
  { type: 'linear', angle: 45, colors: ['#8FD9CB', '#F3EFE6'] },
];
