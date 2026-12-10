import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useCart } from '../context/CartContext.jsx';
import CameraModule from '../components/CameraModule.jsx';
import {
  EMOJIS, FINISHES, FONTS, GRADIENTS, PALETTE, PHONE_MODELS, money,
} from '../../../shared/catalog.js';

const W = 600;
const H = 1240;
const DPR = 2;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const uid = () => `l${Math.random().toString(36).slice(2, 9)}`;

const BG_OPTIONS = [
  ...PALETTE.map((color) => ({ type: 'solid', color })),
  ...GRADIENTS.map((gradient) => ({ ...gradient, colors: [...gradient.colors] })),
];

const bgKey = (bg) => (bg.type === 'solid'
  ? `solid:${bg.color}`
  : `grad:${bg.colors.join('-')}:${bg.angle}`);

const bgCss = (bg) => (bg.type === 'solid'
  ? bg.color
  : `linear-gradient(${(bg.angle || 0) + 90}deg, ${bg.colors[0]}, ${bg.colors[1]})`);

const mm = (value) => String(value).replace('.', ',');

const hexToRgb = (hex) => {
  const match = /^#?([0-9a-f]{6})$/i.exec(String(hex || ''));
  if (!match) return { r: 255, g: 255, b: 255 };
  const value = parseInt(match[1], 16);
  return { r: (value >> 16) & 255, g: (value >> 8) & 255, b: value & 255 };
};

const LOGO_STYLE_OPTIONS = [
  { id: 'minimalista', label: 'minimalista' },
  { id: 'geometrico', label: 'geométrico' },
  { id: 'retro', label: 'retrô' },
  { id: 'organico', label: 'orgânico' },
  { id: 'tipografico', label: 'tipográfico' },
];

const LOGO_IDEAS = ['flor minimalista', 'monograma da marca', 'sol retrô', 'estrela', 'coração'];

const LOGO_GALLERY = Object.entries(
  import.meta.glob('../assets/logos/*.{png,jpg,jpeg,webp,gif,svg}', {
    eager: true, query: '?url', import: 'default',
  }),
).map(([file, url]) => ({
  url,
  name: file.split('/').pop().replace(/\.[^.]+$/, ''),
}));

function makeInitialLayers() {
  return [
    {
      id: uid(), type: 'sticker', emoji: '✿', size: 210,
      x: W / 2, y: 400, scale: 1, rotation: -8, opacity: 1,
    },
    {
      id: uid(), type: 'text', text: 'feito por\nvocê', font: 'Archivo Black', size: 82,
      weight: '400', color: '#151515', x: W / 2, y: 760, scale: 1, rotation: 0, opacity: 1,
    },
  ];
}

function fontString(layer) {
  return `${layer.weight || 400} ${layer.size}px "${layer.font}", sans-serif`;
}

function layerBounds(ctx, layer) {
  if (layer.type === 'image') return { w: layer.w, h: layer.h };
  if (layer.type === 'sticker') return { w: layer.size * 1.1, h: layer.size * 1.1 };
  ctx.save();
  ctx.font = fontString(layer);
  const lines = layer.text.split('\n');
  const w = Math.max(20, ...lines.map((line) => ctx.measureText(line || ' ').width));
  ctx.restore();
  return { w, h: Math.max(layer.size, lines.length * layer.size * 1.18) };
}

const ROTATE_OFFSET = 40;
const HANDLE_HIT = 22;

function getLayerHandles(ctx, layer) {
  const bounds = layerBounds(ctx, layer);
  const scale = layer.scale || 1;
  const rad = ((layer.rotation || 0) * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const hw = (bounds.w / 2) * scale;
  const hh = (bounds.h / 2) * scale;
  const corner = (sx, sy) => ({
    x: layer.x + sx * hw * cos - sy * hh * sin,
    y: layer.y + sx * hw * sin + sy * hh * cos,
  });
  const topMid = corner(0, -1);
  return {
    topMid,
    corners: { tl: corner(-1, -1), tr: corner(1, -1), br: corner(1, 1), bl: corner(-1, 1) },
    rotate: { x: topMid.x + sin * ROTATE_OFFSET, y: topMid.y - cos * ROTATE_OFFSET },
  };
}

function paintSelection(ctx, layer) {
  const {
    topMid, corners, rotate,
  } = getLayerHandles(ctx, layer);

  ctx.save();
  ctx.strokeStyle = '#FF4D1F';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([8, 5]);
  ctx.beginPath();
  ctx.moveTo(corners.tl.x, corners.tl.y);
  ctx.lineTo(corners.tr.x, corners.tr.y);
  ctx.lineTo(corners.br.x, corners.br.y);
  ctx.lineTo(corners.bl.x, corners.bl.y);
  ctx.closePath();
  ctx.stroke();

  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(topMid.x, topMid.y);
  ctx.lineTo(rotate.x, rotate.y);
  ctx.stroke();

  const handle = (point, fill) => {
    ctx.beginPath();
    ctx.arc(point.x, point.y, 10, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.stroke();
  };
  Object.values(corners).forEach((point) => handle(point, '#FFFFFF'));
  handle(rotate, '#FF4D1F');
  ctx.restore();
}

function paintBg(ctx, bg) {
  if (bg.type === 'solid') {
    ctx.fillStyle = bg.color;
    ctx.fillRect(0, 0, W, H);
    return;
  }
  const rad = ((bg.angle || 0) * Math.PI) / 180;
  const cx = W / 2;
  const cy = H / 2;
  const len = Math.abs(W * Math.cos(rad)) + Math.abs(H * Math.sin(rad));
  const x1 = cx - (Math.cos(rad) * len) / 2;
  const y1 = cy - (Math.sin(rad) * len) / 2;
  const x2 = cx + (Math.cos(rad) * len) / 2;
  const y2 = cy + (Math.sin(rad) * len) / 2;
  const gradient = ctx.createLinearGradient(x1, y1, x2, y2);
  gradient.addColorStop(0, bg.colors[0]);
  gradient.addColorStop(1, bg.colors[1]);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, H);
}

function paintGrid(ctx, size) {
  ctx.save();
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(21, 21, 21, 0.10)';
  ctx.beginPath();
  for (let x = size; x < W; x += size) {
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, H);
  }
  for (let y = size; y < H; y += size) {
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(W, y + 0.5);
  }
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 77, 31, 0.30)';
  ctx.beginPath();
  ctx.moveTo(W / 2 + 0.5, 0);
  ctx.lineTo(W / 2 + 0.5, H);
  ctx.moveTo(0, H / 2 + 0.5);
  ctx.lineTo(W, H / 2 + 0.5);
  ctx.stroke();
  ctx.restore();
}

function paint(ctx, {
  bg, layers, selectedId, images, exportMode = false, grid = null,
}) {
  ctx.clearRect(0, 0, W, H);
  paintBg(ctx, bg);

  layers.forEach((layer) => {
    if (layer.hidden) return;
    ctx.save();
    ctx.globalAlpha = layer.opacity ?? 1;
    ctx.globalCompositeOperation = layer.blend || 'source-over';
    ctx.translate(layer.x, layer.y);
    ctx.rotate(((layer.rotation || 0) * Math.PI) / 180);
    ctx.scale(layer.scale || 1, layer.scale || 1);

    if (layer.type === 'image') {
      const img = images.get(layer.src);
      if (img) {
        ctx.save();
        ctx.scale(layer.flipX ? -1 : 1, layer.flipY ? -1 : 1);
        ctx.drawImage(img, -layer.w / 2, -layer.h / 2, layer.w, layer.h);
        ctx.restore();
      }
    } else if (layer.type === 'text') {
      ctx.fillStyle = layer.color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = fontString(layer);
      const lines = layer.text.split('\n');
      const lineHeight = layer.size * 1.18;
      const startY = -((lines.length - 1) * lineHeight) / 2;
      lines.forEach((line, index) => ctx.fillText(line, 0, startY + index * lineHeight));
    } else if (layer.type === 'sticker') {
      ctx.font = `${layer.size}px "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(layer.emoji, 0, 0);
    }
    ctx.restore();
  });

  if (!exportMode && grid?.on) paintGrid(ctx, grid.size || 40);

  if (!exportMode && selectedId) {
    const layer = layers.find((item) => item.id === selectedId);
    if (layer && !layer.hidden) paintSelection(ctx, layer);
  }
}

function PropsPanel({
  layer, onUpdate, onDuplicate, onDelete, onBeginEdit, onEndEdit, onCommit,
  onRemoveBackground, onDetectBackground,
}) {
  const [bgTolerance, setBgTolerance] = useState(28);
  const [bgColor, setBgColor] = useState('#ffffff');

  if (!layer) {
    return <p className="props-empty">Selecione um elemento no palco<br />ou adicione algo novo.</p>;
  }

  const scale = Math.round((layer.scale || 1) * 100);
  const rotation = Math.round(layer.rotation || 0);
  const opacity = Math.round((layer.opacity ?? 1) * 100);

  return (
    <div className="props">
      <div className="props-head">
        <h3>{layer.type === 'text' ? 'texto' : layer.type === 'image' ? 'imagem' : 'adesivo'}</h3>
        <div className="mini-actions">
          <button type="button" onClick={onDuplicate}>duplicar</button>
          <button type="button" onClick={onDelete}>excluir</button>
        </div>
      </div>

      {layer.type === 'text' && (
        <>
          <label className="prop-label" htmlFor="prop-text">texto</label>
          <textarea
            id="prop-text"
            rows="2"
            value={layer.text}
            onFocus={onBeginEdit}
            onBlur={onEndEdit}
            onChange={(event) => onUpdate({ text: event.target.value })}
          />
          <label className="prop-label" htmlFor="prop-font">fonte</label>
          <select
            id="prop-font"
            className="select select--sm"
            value={layer.font}
            onChange={(event) => { onCommit(); onUpdate({ font: event.target.value }); }}
          >
            {FONTS.map((font) => <option key={font.id} value={font.id}>{font.name}</option>)}
          </select>
          <div className="prop-row">
            <label className="prop-color">
              cor
              <input
                type="color"
                value={layer.color}
                onPointerDown={onBeginEdit}
                onBlur={onEndEdit}
                onChange={(event) => onUpdate({ color: event.target.value })}
              />
            </label>
            <label className="prop-weight">
              peso
              <select
                className="select select--sm"
                value={layer.weight || '400'}
                onChange={(event) => { onCommit(); onUpdate({ weight: event.target.value }); }}
              >
                <option value="400">normal</option>
                <option value="700">negrito</option>
              </select>
            </label>
          </div>
        </>
      )}

      {layer.type === 'image' && (
        <>
          <label className="prop-label" htmlFor="prop-blend">mesclagem</label>
          <select
            id="prop-blend"
            className="select select--sm"
            value={layer.blend || 'source-over'}
            onChange={(event) => { onCommit(); onUpdate({ blend: event.target.value }); }}
          >
            <option value="source-over">normal</option>
            <option value="multiply">multiply · remove branco</option>
            <option value="screen">screen</option>
          </select>

          <div className="flip-row">
            <button
              type="button"
              className={`flip-btn ${layer.flipX ? 'is-active' : ''}`}
              onClick={() => { onCommit(); onUpdate({ flipX: !layer.flipX }); }}
              aria-pressed={!!layer.flipX}
            >
              ⇋ horizontal
            </button>
            <button
              type="button"
              className={`flip-btn ${layer.flipY ? 'is-active' : ''}`}
              onClick={() => { onCommit(); onUpdate({ flipY: !layer.flipY }); }}
              aria-pressed={!!layer.flipY}
            >
              ⇅ vertical
            </button>
          </div>

          <label className="prop-label" htmlFor="bg-remove-tolerance">remover fundo</label>
          <div className="bg-remove-row">
            <input
              type="color"
              value={bgColor}
              onChange={(event) => setBgColor(event.target.value)}
              aria-label="Cor do fundo a remover"
            />
            <button type="button" className="link-btn" onClick={() => setBgColor(onDetectBackground())}>
              detectar
            </button>
            <input
              id="bg-remove-tolerance"
              type="range"
              min="0"
              max="120"
              value={bgTolerance}
              onChange={(event) => setBgTolerance(Number(event.target.value))}
              aria-label="Tolerância da remoção"
            />
            <span className="bg-remove-tol">{bgTolerance}</span>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm btn-block"
            onClick={() => onRemoveBackground({ color: bgColor, tolerance: bgTolerance })}
          >
            remover fundo
          </button>
        </>
      )}

      <div className="prop-group">
        <label className="prop-label" htmlFor="prop-scale">tamanho <span>{scale}%</span></label>
        <input
          id="prop-scale"
          type="range"
          min="20"
          max="260"
          value={scale}
          onPointerDown={onBeginEdit}
          onPointerUp={onEndEdit}
          onChange={(event) => onUpdate({ scale: Number(event.target.value) / 100 })}
        />
        <label className="prop-label" htmlFor="prop-rotation">rotação <span>{rotation}°</span></label>
        <input
          id="prop-rotation"
          type="range"
          min="-180"
          max="180"
          value={rotation}
          onPointerDown={onBeginEdit}
          onPointerUp={onEndEdit}
          onChange={(event) => onUpdate({ rotation: Number(event.target.value) })}
        />
        <label className="prop-label" htmlFor="prop-opacity">opacidade <span>{opacity}%</span></label>
        <input
          id="prop-opacity"
          type="range"
          min="10"
          max="100"
          value={opacity}
          onPointerDown={onBeginEdit}
          onPointerUp={onEndEdit}
          onChange={(event) => onUpdate({ opacity: Number(event.target.value) / 100 })}
        />
      </div>
    </div>
  );
}

export default function Editor() {
  const [searchParams] = useSearchParams();
  const { addItem, count, openCart } = useCart();
  const [finish, setFinish] = useState(
    () => FINISHES.find((option) => option.id === searchParams.get('produto')) || FINISHES[0],
  );
  const [model, setModel] = useState(PHONE_MODELS[0]);
  const [bg, setBg] = useState({ type: 'linear', angle: 150, colors: ['#F3EFE6', '#E4D9FF'] });
  const [layers, setLayers] = useState(makeInitialLayers);
  const [selectedId, setSelectedId] = useState(null);
  const [stickerTray, setStickerTray] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [imageTick, setImageTick] = useState(0);
  const [, setHistoryTick] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [showGrid, setShowGrid] = useState(false);
  const [gridSize, setGridSize] = useState(40);
  const [customColor, setCustomColor] = useState('#f3efe6');
  const [gradientA, setGradientA] = useState('#c9b6ff');
  const [gradientB, setGradientB] = useState('#ffb4c8');
  const [logoOpen, setLogoOpen] = useState(false);
  const [logoPrompt, setLogoPrompt] = useState('');
  const [logoStyle, setLogoStyle] = useState('minimalista');
  const [logoResults, setLogoResults] = useState([]);
  const [logoLoading, setLogoLoading] = useState(false);
  const [logoError, setLogoError] = useState('');
  const [logoProvider, setLogoProvider] = useState(null);

  const canvasRef = useRef(null);
  const ctxRef = useRef(null);
  const imagesRef = useRef(new Map());
  const historyRef = useRef([]);
  const futureRef = useRef([]);
  const pendingSnapRef = useRef(null);
  const dragRef = useRef(null);
  const fileInputRef = useRef(null);
  const selectedIdRef = useRef(null);
  const stateRef = useRef({ bg, layers });
  const nudgeTimerRef = useRef(null);
  const gridRef = useRef({ on: showGrid, size: gridSize });

  selectedIdRef.current = selectedId;
  stateRef.current = { bg, layers };
  gridRef.current = { on: showGrid, size: gridSize };

  const snapshot = () => JSON.stringify(stateRef.current);

  const commit = () => {
    historyRef.current.push(snapshot());
    if (historyRef.current.length > 40) historyRef.current.shift();
    futureRef.current = [];
    setHistoryTick((tick) => tick + 1);
  };

  const beginEdit = () => {
    if (!pendingSnapRef.current) pendingSnapRef.current = snapshot();
  };

  const endEdit = () => {
    if (!pendingSnapRef.current) return;
    historyRef.current.push(pendingSnapRef.current);
    if (historyRef.current.length > 40) historyRef.current.shift();
    futureRef.current = [];
    pendingSnapRef.current = null;
    setHistoryTick((tick) => tick + 1);
  };

  const undo = useCallback(() => {
    const previous = historyRef.current.pop();
    if (!previous) return;
    futureRef.current.push(JSON.stringify(stateRef.current));
    const parsed = JSON.parse(previous);
    setBg(parsed.bg);
    setLayers(parsed.layers);
    setSelectedId(null);
    setHistoryTick((tick) => tick + 1);
  }, []);

  const redo = useCallback(() => {
    const next = futureRef.current.pop();
    if (!next) return;
    historyRef.current.push(JSON.stringify(stateRef.current));
    const parsed = JSON.parse(next);
    setBg(parsed.bg);
    setLayers(parsed.layers);
    setSelectedId(null);
    setHistoryTick((tick) => tick + 1);
  }, []);

  const draw = useCallback(() => {
    const ctx = ctxRef.current;
    if (!ctx) return;
    const current = stateRef.current;
    paint(ctx, {
      bg: current.bg,
      layers: current.layers,
      selectedId: selectedIdRef.current,
      images: imagesRef.current,
      grid: gridRef.current,
    });
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = W * DPR;
    canvas.height = H * DPR;
    const ctx = canvas.getContext('2d');
    ctx.scale(DPR, DPR);
    ctxRef.current = ctx;
    draw();
    if (document.fonts?.ready) document.fonts.ready.then(() => draw());
  }, [draw]);

  useEffect(() => {
    draw();
  }, [layers, bg, selectedId, imageTick, showGrid, gridSize, draw]);

  useEffect(() => {
    let alive = true;
    fetch('/api/logo-providers')
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => { if (alive && data) setLogoProvider(data); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  const toCanvas = (event) => {
    const rect = canvasRef.current.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (W / rect.width),
      y: (event.clientY - rect.top) * (H / rect.height),
    };
  };

  const hitTest = (px, py) => {
    const ctx = ctxRef.current;
    const current = stateRef.current.layers;
    for (let index = current.length - 1; index >= 0; index -= 1) {
      const layer = current[index];
      if (layer.hidden) continue;
      const bounds = layerBounds(ctx, layer);
      const scale = layer.scale || 1;
      const dx = px - layer.x;
      const dy = py - layer.y;
      const rad = (-(layer.rotation || 0) * Math.PI) / 180;
      const rx = dx * Math.cos(rad) - dy * Math.sin(rad);
      const ry = dx * Math.sin(rad) + dy * Math.cos(rad);
      if (Math.abs(rx) <= (bounds.w * scale) / 2 && Math.abs(ry) <= (bounds.h * scale) / 2) {
        return layer;
      }
    }
    return null;
  };

  const handleAt = (point, layer) => {
    const ctx = ctxRef.current;
    if (!ctx || !layer) return null;
    const { corners, rotate } = getLayerHandles(ctx, layer);
    if (Math.hypot(point.x - rotate.x, point.y - rotate.y) <= HANDLE_HIT) return { mode: 'rotate' };
    for (const [name, corner] of Object.entries(corners)) {
      if (Math.hypot(point.x - corner.x, point.y - corner.y) <= HANDLE_HIT) {
        return { mode: 'resize', corner: name };
      }
    }
    return null;
  };

  const handlePointerDown = (event) => {
    const point = toCanvas(event);
    const selected = stateRef.current.layers.find((layer) => layer.id === selectedIdRef.current && !layer.hidden);
    const handle = selected ? handleAt(point, selected) : null;

    if (selected && handle) {
      dragRef.current = {
        mode: handle.mode,
        id: selected.id,
        moved: false,
        snap: snapshot(),
        startScale: selected.scale || 1,
        startDistance: Math.max(12, Math.hypot(point.x - selected.x, point.y - selected.y)),
        startAngle: Math.atan2(point.y - selected.y, point.x - selected.x),
        startRotation: selected.rotation || 0,
      };
      try { event.currentTarget.setPointerCapture(event.pointerId); } catch { /* ponteiro sintético */ }
      return;
    }

    const hit = hitTest(point.x, point.y);
    setSelectedId(hit ? hit.id : null);
    if (hit) {
      dragRef.current = {
        mode: 'move',
        id: hit.id,
        dx: point.x - hit.x,
        dy: point.y - hit.y,
        moved: false,
        snap: snapshot(),
      };
      try { event.currentTarget.setPointerCapture(event.pointerId); } catch { /* ponteiro sintético */ }
    }
  };

  const handlePointerMove = (event) => {
    const drag = dragRef.current;
    const point = toCanvas(event);

    if (!drag) {
      const selected = stateRef.current.layers.find((layer) => layer.id === selectedIdRef.current && !layer.hidden);
      const handle = selected ? handleAt(point, selected) : null;
      event.currentTarget.style.cursor = handle
        ? (handle.mode === 'rotate' ? 'crosshair' : 'nwse-resize')
        : (hitTest(point.x, point.y) ? 'grab' : 'default');
      return;
    }

    const layer = stateRef.current.layers.find((item) => item.id === drag.id);
    if (!layer) return;
    drag.moved = true;

    if (drag.mode === 'move') {
      setLayers((prev) => prev.map((item) => (
        item.id === drag.id
          ? { ...item, x: clamp(point.x - drag.dx, 0, W), y: clamp(point.y - drag.dy, 0, H) }
          : item
      )));
      return;
    }

    if (drag.mode === 'resize') {
      const distance = Math.hypot(point.x - layer.x, point.y - layer.y);
      const scale = clamp(drag.startScale * (distance / drag.startDistance), 0.15, 6);
      setLayers((prev) => prev.map((item) => (item.id === drag.id ? { ...item, scale } : item)));
      return;
    }

    if (drag.mode === 'rotate') {
      const angle = Math.atan2(point.y - layer.y, point.x - layer.x);
      let degrees = drag.startRotation + ((angle - drag.startAngle) * 180) / Math.PI;
      degrees = ((degrees + 180) % 360 + 360) % 360 - 180;
      if (event.shiftKey) degrees = Math.round(degrees / 15) * 15;
      setLayers((prev) => prev.map((item) => (item.id === drag.id ? { ...item, rotation: degrees } : item)));
    }
  };

  const handlePointerUp = () => {
    const drag = dragRef.current;
    if (drag?.moved) {
      historyRef.current.push(drag.snap);
      if (historyRef.current.length > 40) historyRef.current.shift();
      futureRef.current = [];
      setHistoryTick((tick) => tick + 1);
    }
    dragRef.current = null;
  };

  const addLayer = (layer) => {
    commit();
    setLayers((prev) => [...prev, layer]);
    setSelectedId(layer.id);
  };

  const addText = () => addLayer({
    id: uid(), type: 'text', text: 'seu texto', font: 'Archivo Black', size: 68,
    weight: '400', color: '#151515', x: W / 2, y: H / 2, scale: 1, rotation: 0, opacity: 1,
  });

  const addSticker = (emoji) => addLayer({
    id: uid(), type: 'sticker', emoji, size: 180,
    x: W / 2, y: H / 2, scale: 1, rotation: 0, opacity: 1,
  });

  const addImageFromFile = (file) => {
    if (!file || !file.type.startsWith('image/')) return;
    if (file.size > 10 * 1024 * 1024) {
      setSaveError('Imagem muito grande. Use um arquivo de até 10 MB.');
      return;
    }
    setSaveError('');
    const reader = new FileReader();
    reader.onload = () => {
      const src = reader.result;
      const img = new Image();
      img.onload = () => {
        imagesRef.current.set(src, img);
        const fit = Math.min((W * 0.72) / img.width, (H * 0.55) / img.height);
        const layer = {
          id: uid(), type: 'image', src,
          w: img.width * fit, h: img.height * fit,
          x: W / 2, y: H / 2, scale: 1, rotation: 0, opacity: 1,
          flipX: false, flipY: false,
        };
        commit();
        setLayers((prev) => [...prev, layer]);
        setSelectedId(layer.id);
        setImageTick((tick) => tick + 1);
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  };

  const addLogoLayer = (src, { blend = 'source-over' } = {}) => {
    const cached = imagesRef.current.get(src);
    const img = cached || new Image();
    const place = () => {
      imagesRef.current.set(src, img);
      const fit = Math.min((W * 0.5) / img.width, (H * 0.3) / img.height);
      const layer = {
        id: uid(), type: 'image', src,
        w: img.width * fit, h: img.height * fit,
        x: W / 2, y: H * 0.42, scale: 1, rotation: 0, opacity: 1, blend,
        flipX: false, flipY: false,
      };
      commit();
      setLayers((prev) => [...prev, layer]);
      setSelectedId(layer.id);
      setImageTick((tick) => tick + 1);
    };
    if (cached) place();
    else {
      img.onload = place;
      img.src = src;
    }
  };

  const deleteLayer = (id) => {
    if (!stateRef.current.layers.some((layer) => layer.id === id)) return;
    commit();
    setLayers((prev) => prev.filter((layer) => layer.id !== id));
    setSelectedId((current) => (current === id ? null : current));
  };

  const deleteSelected = () => {
    if (selectedIdRef.current) deleteLayer(selectedIdRef.current);
  };

  const duplicateSelected = () => {
    const id = selectedIdRef.current;
    const layer = stateRef.current.layers.find((item) => item.id === id);
    if (!layer) return;
    commit();
    const copy = {
      ...layer,
      id: uid(),
      x: clamp(layer.x + 24, 0, W),
      y: clamp(layer.y + 24, 0, H),
    };
    setLayers((prev) => [...prev, copy]);
    setSelectedId(copy.id);
  };

  const moveLayer = (id, direction) => {
    const list = stateRef.current.layers;
    const index = list.findIndex((layer) => layer.id === id);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= list.length) return;
    commit();
    setLayers((prev) => {
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const toggleHidden = (id) => {
    commit();
    setLayers((prev) => prev.map((layer) => (
      layer.id === id ? { ...layer, hidden: !layer.hidden } : layer
    )));
  };

  const updateLayer = (id, patch) => {
    setLayers((prev) => prev.map((layer) => (
      layer.id === id ? { ...layer, ...patch } : layer
    )));
  };

  const updateSelected = (patch) => {
    if (selectedIdRef.current) updateLayer(selectedIdRef.current, patch);
  };

  const clearLayers = () => {
    if (!stateRef.current.layers.length) return;
    commit();
    setLayers([]);
    setSelectedId(null);
  };

  const applyCustomSolid = (color) => {
    setBg({ type: 'solid', color });
  };

  const applyCustomGradient = () => {
    commit();
    setBg({ type: 'linear', angle: 150, colors: [gradientA, gradientB] });
  };

  const detectBackgroundColor = () => {
    const layer = stateRef.current.layers.find((item) => item.id === selectedIdRef.current);
    if (!layer || layer.type !== 'image') return '#ffffff';
    const img = imagesRef.current.get(layer.src);
    if (!img) return '#ffffff';

    const off = document.createElement('canvas');
    off.width = 1;
    off.height = 1;
    const ctx = off.getContext('2d');
    ctx.drawImage(img, 0, 0, 1, 1);
    const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
    return `#${[r, g, b].map((value) => value.toString(16).padStart(2, '0')).join('')}`;
  };

  const removeImageBackground = ({ color, tolerance }) => {
    const id = selectedIdRef.current;
    const layer = stateRef.current.layers.find((item) => item.id === id);
    if (!layer || layer.type !== 'image') return;
    const img = imagesRef.current.get(layer.src);
    if (!img) return;

    const maxSide = 2400;
    const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const off = document.createElement('canvas');
    off.width = width;
    off.height = height;
    const ctx = off.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, width, height);

    const imageData = ctx.getImageData(0, 0, width, height);
    const pixels = imageData.data;
    const target = hexToRgb(color);
    const threshold = Math.max(1, tolerance);
    const soft = threshold * 0.6;

    for (let index = 0; index < pixels.length; index += 4) {
      const dr = pixels[index] - target.r;
      const dg = pixels[index + 1] - target.g;
      const db = pixels[index + 2] - target.b;
      const distance = Math.sqrt(dr * dr + dg * dg + db * db);

      if (distance <= threshold) {
        pixels[index + 3] = 0;
      } else if (distance < threshold + soft) {
        pixels[index + 3] = Math.round(pixels[index + 3] * ((distance - threshold) / soft));
      }
    }

    ctx.putImageData(imageData, 0, 0);

    const key = `processed-${uid()}`;
    const processed = new Image();
    processed.onload = () => {
      imagesRef.current.set(key, processed);
      commit();
      setLayers((prev) => prev.map((item) => (
        item.id === id ? { ...item, src: key, blend: 'source-over' } : item
      )));
      setImageTick((tick) => tick + 1);
    };
    processed.src = off.toDataURL('image/png');
  };

  const exportDesign = useCallback(() => {
    const offscreen = document.createElement('canvas');
    offscreen.width = W;
    offscreen.height = H;
    paint(offscreen.getContext('2d'), {
      bg: stateRef.current.bg,
      layers: stateRef.current.layers,
      selectedId: null,
      images: imagesRef.current,
      exportMode: true,
    });
    return offscreen.toDataURL('image/jpeg', 0.85);
  }, []);

  const exportProductionSvg = useCallback(async () => {
    const { bg: currentBg, layers: currentLayers } = stateRef.current;
    const escape = (value) => String(value).replace(/[<>&"']/g, (char) => (
      { '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[char]
    ));

    const toDataUrl = async (src) => {
      if (src.startsWith('data:')) return src;
      const cached = imagesRef.current.get(src);
      if (cached?.src?.startsWith('data:')) return cached.src;
      try {
        const response = await fetch(src);
        if (!response.ok) return src;
        const blob = await response.blob();
        return await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.readAsDataURL(blob);
        });
      } catch {
        return src;
      }
    };

    let defs = '';
    let background = '';
    if (currentBg.type === 'solid') {
      background = `<rect width="${W}" height="${H}" fill="${currentBg.color}"/>`;
    } else {
      const rad = ((currentBg.angle || 0) * Math.PI) / 180;
      const cx = W / 2;
      const cy = H / 2;
      const len = Math.abs(W * Math.cos(rad)) + Math.abs(H * Math.sin(rad));
      const x1 = cx - (Math.cos(rad) * len) / 2;
      const y1 = cy - (Math.sin(rad) * len) / 2;
      const x2 = cx + (Math.cos(rad) * len) / 2;
      const y2 = cy + (Math.sin(rad) * len) / 2;
      defs = `<linearGradient id="bg" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${currentBg.colors[0]}"/><stop offset="1" stop-color="${currentBg.colors[1]}"/></linearGradient>`;
      background = `<rect width="${W}" height="${H}" fill="url(#bg)"/>`;
    }

    const elements = [];
    for (const layer of currentLayers) {
      if (layer.hidden) continue;
      const opacity = layer.opacity ?? 1;
      const flipX = layer.type === 'image' && layer.flipX ? -1 : 1;
      const flipY = layer.type === 'image' && layer.flipY ? -1 : 1;
      const transform = `translate(${layer.x} ${layer.y}) rotate(${layer.rotation || 0}) scale(${(layer.scale || 1) * flipX} ${(layer.scale || 1) * flipY})`;
      const blend = layer.blend === 'multiply' ? ' style="mix-blend-mode:multiply"'
        : layer.blend === 'screen' ? ' style="mix-blend-mode:screen"' : '';

      if (layer.type === 'image') {
        const href = await toDataUrl(layer.src);
        elements.push(`<image xlink:href="${escape(href)}" x="${-layer.w / 2}" y="${-layer.h / 2}" width="${layer.w}" height="${layer.h}" transform="${transform}" opacity="${opacity}"${blend}/>`);
      } else if (layer.type === 'text') {
        const lines = layer.text.split('\n');
        const lineHeight = layer.size * 1.18;
        const startY = -((lines.length - 1) * lineHeight) / 2;
        const tspans = lines.map((line, index) => (
          `<tspan x="0" y="${(startY + index * lineHeight + layer.size * 0.35).toFixed(2)}">${escape(line)}</tspan>`
        )).join('');
        elements.push(`<g transform="${transform}" opacity="${opacity}"${blend}><text text-anchor="middle" font-family="${escape(layer.font)}, sans-serif" font-size="${layer.size}" font-weight="${layer.weight || 400}" fill="${layer.color}">${tspans}</text></g>`);
      } else if (layer.type === 'sticker') {
        elements.push(`<text transform="${transform}" opacity="${opacity}" text-anchor="middle" dominant-baseline="central" font-family="Segoe UI Emoji, Apple Color Emoji, sans-serif" font-size="${layer.size}">${escape(layer.emoji)}</text>`);
      }
    }

    const widthMm = model.widthMm || 77;
    const heightMm = model.heightMm || 160;
    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${widthMm}mm" height="${heightMm}mm" viewBox="0 0 ${W} ${H}">
  <title>Cápsula · ${escape(model.name)} · arquivo de produção</title>
  <desc>Arquivo vetorial para CorelDRAW. Modelo ${escape(model.name)} (${widthMm} x ${heightMm} mm). Texto editável, imagens embutidas.</desc>
  <defs>${defs}</defs>
  ${background}
  ${elements.join('\n  ')}
</svg>`;
  }, [model]);

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = exportDesign();
    link.download = 'minha-capinha-capsula.jpg';
    link.click();
  };

  const handleDownloadProduction = async () => {
    const svg = await exportProductionSvg();
    const blob = new Blob([svg], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `capsula-${model.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-corel.svg`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleAddToCart = async () => {
    setSaveError('');
    setSaving(true);
    try {
      const dataUrl = exportDesign();
      const productionSvg = await exportProductionSvg();
      const response = await fetch('/api/designs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dataUrl, productionSvg }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Não foi possível salvar o design.');
      addItem({
        design: data.url,
        production: data.productionUrl,
        finishId: finish.id,
        finishName: finish.name,
        modelName: model.name,
        price: finish.price,
      });
    } catch (error) {
      setSaveError(error.message || 'Não foi possível adicionar ao carrinho.');
    } finally {
      setSaving(false);
    }
  };

  const handleGenerateLogo = async () => {
    const prompt = logoPrompt.trim();
    if (prompt.length < 3) return;
    setLogoError('');
    setLogoLoading(true);
    try {
      const response = await fetch('/api/logos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, style: logoStyle }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Não foi possível gerar o logo.');
      setLogoResults((prev) => [{ ...data, prompt }, ...prev].slice(0, 6));
    } catch (error) {
      setLogoError(error.message);
    } finally {
      setLogoLoading(false);
    }
  };

  useEffect(() => {
    const handleKey = (event) => {
      const tag = (event.target.tagName || '').toLowerCase();
      if (['input', 'textarea', 'select'].includes(tag)) return;
      const mod = event.ctrlKey || event.metaKey;

      if (mod && event.key.toLowerCase() === 'z') {
        event.preventDefault();
        if (event.shiftKey) redo(); else undo();
        return;
      }
      if (mod && event.key.toLowerCase() === 'y') {
        event.preventDefault();
        redo();
        return;
      }
      if (!selectedIdRef.current) return;
      if (event.key === 'Delete' || event.key === 'Backspace') {
        event.preventDefault();
        deleteSelected();
        return;
      }

      const step = event.shiftKey ? 20 : 4;
      const moves = {
        ArrowUp: [0, -step], ArrowDown: [0, step], ArrowLeft: [-step, 0], ArrowRight: [step, 0],
      };
      if (moves[event.key]) {
        event.preventDefault();
        const layer = stateRef.current.layers.find((item) => item.id === selectedIdRef.current);
        if (!layer) return;
        beginEdit();
        updateLayer(layer.id, {
          x: clamp(layer.x + moves[event.key][0], 0, W),
          y: clamp(layer.y + moves[event.key][1], 0, H),
        });
        clearTimeout(nudgeTimerRef.current);
        nudgeTimerRef.current = setTimeout(endEdit, 350);
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [undo, redo]);

  const handleDrop = (event) => {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) addImageFromFile(file);
  };

  const selectedLayer = layers.find((layer) => layer.id === selectedId) || null;

  return (
    <div className="editor-page">
      <header className="site-header site-header--editor">
        <Link to="/" className="back-link">← loja</Link>
        <Link to="/" className="brand" aria-label="Cápsula, página inicial">
          cápsula<span className="brand-dot">.</span>
        </Link>
        <div className="header-actions">
          <button className="cart-btn" type="button" onClick={openCart} aria-label="Abrir carrinho">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M6 8h12l1 12H5L6 8Z" />
              <path d="M9 8V6a3 3 0 0 1 6 0v2" />
            </svg>
            <span className="cart-count">{count}</span>
          </button>
          <span className="editor-badge">estúdio ✶</span>
        </div>
      </header>

      <main className="editor-layout">
        <aside className="panel panel-tools" aria-label="Ferramentas de edição">
          <div className="panel-title">
            <h2>ferramentas</h2>
            <span className="chip">ao vivo</span>
          </div>

          <div className="tool-buttons">
            <button className="tool-btn" type="button" onClick={() => fileInputRef.current?.click()}>
              <span className="tool-ico">▣</span> imagem
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              hidden
              onChange={(event) => {
                addImageFromFile(event.target.files?.[0]);
                event.target.value = '';
              }}
            />
            <button className="tool-btn" type="button" onClick={addText}>
              <span className="tool-ico">T</span> texto
            </button>
            <button className="tool-btn" type="button" onClick={() => setStickerTray((open) => !open)}>
              <span className="tool-ico">☺</span> adesivo
            </button>
            <button className="tool-btn" type="button" onClick={() => setLogoOpen((open) => !open)}>
              <span className="tool-ico">✶</span> logo ia
            </button>
          </div>

          {stickerTray && (
            <div className="sticker-tray">
              {EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  className="emoji-btn"
                  onClick={() => { addSticker(emoji); setStickerTray(false); }}
                >
                  {emoji}
                </button>
              ))}
            </div>
          )}

          {logoOpen && (
            <div className="logo-studio">
              <label className="prop-label" htmlFor="logo-prompt">descreva o logo</label>
              <input
                id="logo-prompt"
                className="logo-input"
                value={logoPrompt}
                maxLength={200}
                placeholder="ex.: flor minimalista da marca Lua"
                onChange={(event) => setLogoPrompt(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault();
                    handleGenerateLogo();
                  }
                }}
              />
              <div className="logo-ideas">
                {LOGO_IDEAS.map((idea) => (
                  <button key={idea} type="button" className="logo-idea" onClick={() => setLogoPrompt(idea)}>
                    {idea}
                  </button>
                ))}
              </div>
              <div className="logo-style-row">
                {LOGO_STYLE_OPTIONS.map((style) => (
                  <button
                    key={style.id}
                    type="button"
                    className={`logo-style ${logoStyle === style.id ? 'is-active' : ''}`}
                    onClick={() => setLogoStyle(style.id)}
                  >
                    {style.label}
                  </button>
                ))}
              </div>
              <button
                className="btn btn-ink btn-block btn-sm"
                type="button"
                onClick={handleGenerateLogo}
                disabled={logoLoading || logoPrompt.trim().length < 3}
              >
                {logoLoading ? 'gerando…' : 'gerar logo com ia ✶'}
              </button>
              {logoProvider && (
                <p className="logo-provider">
                  provedor: <strong>{logoProvider.active.label}</strong>
                  {logoProvider.active.id === 'demo' ? ' · modo demo' : ' · ia ativa'}
                </p>
              )}
              {logoError && <p className="form-error">{logoError}</p>}
              {logoResults.length > 0 && (
                <div className="logo-results-head">
                  <span>resultados</span>
                  <button className="link-btn" type="button" onClick={() => setLogoResults([])}>limpar</button>
                </div>
              )}
              {logoResults.length > 0 && (
                <div className="logo-grid">
                  {logoResults.map((logo, index) => (
                    <button
                      key={`${logo.url}-${index}`}
                      type="button"
                      className="logo-card"
                      onClick={() => addLogoLayer(logo.url, { blend: logo.blend })}
                      title="Adicionar à capinha"
                    >
                      <img src={logo.url} alt={`Logo gerado ${index + 1}`} />
                    </button>
                  ))}
                </div>
              )}
              {logoResults.some((logo) => logo.provider === 'demo') && (
                <p className="logo-note">modo demo: sem provedor de IA configurado, o logo é desenhado localmente.</p>
              )}
              {LOGO_GALLERY.length > 0 && (
                <>
                  <h3 className="panel-subtitle logo-gallery-title">galeria ia</h3>
                  <div className="logo-gallery">
                    {LOGO_GALLERY.map((logo) => (
                      <button
                        key={logo.url}
                        type="button"
                        className="logo-card"
                        onClick={() => addLogoLayer(logo.url, { blend: 'multiply' })}
                        title={`Adicionar ${logo.name}`}
                      >
                        <img src={logo.url} alt={logo.name} />
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          <div className="panel-section">
            <h3 className="panel-subtitle">fundo</h3>
            <div className="bg-swatches">
              {BG_OPTIONS.map((option, index) => (
                <button
                  key={bgKey(option)}
                  type="button"
                  className={`swatch ${bgKey(option) === bgKey(bg) ? 'is-active' : ''}`}
                  style={{ background: bgCss(option) }}
                  onClick={() => { commit(); setBg(option); }}
                  aria-label={`Fundo ${index + 1}`}
                />
              ))}
            </div>
            <div className="bg-custom">
              <label className="bg-custom-row" htmlFor="bg-custom-color">
                <span>cor</span>
                <input
                  id="bg-custom-color"
                  type="color"
                  value={customColor}
                  onPointerDown={beginEdit}
                  onChange={(event) => { setCustomColor(event.target.value); applyCustomSolid(event.target.value); }}
                  onPointerUp={endEdit}
                  onBlur={endEdit}
                />
                <code>{customColor}</code>
              </label>
              <div className="bg-custom-row">
                <span>gradiente</span>
                <input
                  type="color"
                  value={gradientA}
                  onChange={(event) => setGradientA(event.target.value)}
                  aria-label="Primeira cor do gradiente"
                />
                <input
                  type="color"
                  value={gradientB}
                  onChange={(event) => setGradientB(event.target.value)}
                  aria-label="Segunda cor do gradiente"
                />
                <button type="button" className="link-btn" onClick={applyCustomGradient}>aplicar</button>
              </div>
            </div>
          </div>

          <div className="layers-head">
            <h3 className="panel-subtitle">camadas</h3>
            <button className="link-btn" type="button" onClick={clearLayers}>limpar tudo</button>
          </div>

          <ul className="layer-list">
            {layers.length === 0 && (
              <li className="layers-empty">
                Nada por aqui ainda.<br />Adicione uma imagem, texto ou adesivo.
              </li>
            )}
            {[...layers].reverse().map((layer) => {
              const label = layer.type === 'text'
                ? (layer.text.split('\n')[0].slice(0, 22) || 'texto')
                : layer.type === 'image'
                  ? 'imagem'
                  : `adesivo ${layer.emoji}`;
              const icon = layer.type === 'text' ? 'T' : layer.type === 'image' ? '▣' : layer.emoji;
              return (
                <li
                  key={layer.id}
                  className={`layer-item ${layer.id === selectedId ? 'is-selected' : ''} ${layer.hidden ? 'is-hidden' : ''}`}
                  onClick={() => setSelectedId(layer.id)}
                >
                  <span className="layer-icon">{icon}</span>
                  <span className="layer-label">{label}</span>
                  <span className="layer-actions">
                    <button type="button" onClick={(event) => { event.stopPropagation(); toggleHidden(layer.id); }} title="Mostrar/ocultar" aria-label="Mostrar ou ocultar camada">
                      {layer.hidden ? '◌' : '◉'}
                    </button>
                    <button type="button" onClick={(event) => { event.stopPropagation(); moveLayer(layer.id, 1); }} title="Subir" aria-label="Subir camada">↑</button>
                    <button type="button" onClick={(event) => { event.stopPropagation(); moveLayer(layer.id, -1); }} title="Descer" aria-label="Descer camada">↓</button>
                    <button type="button" onClick={(event) => { event.stopPropagation(); deleteLayer(layer.id); }} title="Excluir" aria-label="Excluir camada">✕</button>
                  </span>
                </li>
              );
            })}
          </ul>
        </aside>

        <section className="stage-area" aria-label="Prévia da capinha">
          <div className="stage-toolbar">
            <div className="segmented">
              <button type="button" onClick={undo} disabled={!historyRef.current.length} title="Desfazer (Ctrl+Z)" aria-label="Desfazer">↶</button>
              <button type="button" onClick={redo} disabled={!futureRef.current.length} title="Refazer (Ctrl+Shift+Z)" aria-label="Refazer">↷</button>
            </div>
            <div className="stage-tools">
              <label className="grid-toggle">
                <input
                  type="checkbox"
                  checked={showGrid}
                  onChange={(event) => setShowGrid(event.target.checked)}
                />
                grade
              </label>
              <select
                className="select select--sm grid-size"
                value={gridSize}
                onChange={(event) => setGridSize(Number(event.target.value))}
                disabled={!showGrid}
                aria-label="Tamanho da grade"
              >
                <option value="20">fina</option>
                <option value="40">média</option>
                <option value="80">grossa</option>
              </select>
              <button className="btn btn-ghost btn-sm" type="button" onClick={handleDownloadProduction}>arquivo corel</button>
              <button className="btn btn-ghost btn-sm" type="button" onClick={handleDownload}>baixar prévia</button>
            </div>
          </div>

          <div
            className={`stage ${dragging ? 'is-drag' : ''}`}
            onDragEnter={() => setDragging(true)}
            onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
            onDragLeave={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false);
            }}
            onDrop={handleDrop}
          >
            <div className="case-wrap">
              <div
                className={`case-shell finish-${finish.id} layout-${model.buttonLayout || 'right'}`}
                style={{ '--case-radius': `${model.radius ?? 44}px` }}
              >
                <div className="case-face">
                  <canvas
                    ref={canvasRef}
                    className="design-canvas"
                    aria-label="Área de design da capinha"
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={() => { dragRef.current = null; }}
                  />
                  <CameraModule model={model} />
                  {finish.id === 'magsafe' && <div className="magsafe-ring" aria-hidden="true" />}
                </div>
                <span className="case-btn case-btn--mute" aria-hidden="true" />
                <span className="case-btn case-btn--vol-up" aria-hidden="true" />
                <span className="case-btn case-btn--vol-down" aria-hidden="true" />
                <span className="case-btn case-btn--power" aria-hidden="true" />
              </div>
            </div>
          </div>
          <p className="stage-hint">arraste os elementos · clique para selecionar · delete para remover</p>
        </section>

        <aside className="panel panel-details" aria-label="Detalhes do produto">
          <div className="panel-title">
            <h2>sua capinha</h2>
          </div>

          <label className="field-label" htmlFor="model-select">modelo do celular</label>
          <select
            id="model-select"
            className="select"
            value={model.id}
            onChange={(event) => setModel(
              PHONE_MODELS.find((phone) => phone.id === event.target.value) || PHONE_MODELS[0],
            )}
          >
            {PHONE_MODELS.map((phone) => (
              <option key={phone.id} value={phone.id}>{phone.name}</option>
            ))}
          </select>
          <p className="device-meta">
            {mm(model.widthMm)} × {mm(model.heightMm)} mm · mockup vetorial do aparelho
          </p>

          <span className="field-label">acabamento</span>
          <div className="finish-list">
            {FINISHES.map((option) => (
              <button
                key={option.id}
                type="button"
                className={`finish-option ${option.id === finish.id ? 'is-active' : ''}`}
                onClick={() => setFinish(option)}
              >
                <span className="finish-dot" style={{ background: option.swatch }} />
                <span className="finish-info">
                  <strong>{option.name}</strong>
                  <small>{option.desc}</small>
                </span>
                <span className="finish-price">{money(option.price)}</span>
              </button>
            ))}
          </div>

          <PropsPanel
            layer={selectedLayer}
            onUpdate={updateSelected}
            onDuplicate={duplicateSelected}
            onDelete={deleteSelected}
            onBeginEdit={beginEdit}
            onEndEdit={endEdit}
            onCommit={commit}
            onRemoveBackground={removeImageBackground}
            onDetectBackground={detectBackgroundColor}
          />

          <div className="buy-box">
            <div className="price-row"><span>total</span><strong>{money(finish.price)}</strong></div>
            <button className="btn btn-primary btn-block" type="button" onClick={handleAddToCart} disabled={saving}>
              {saving ? 'salvando design…' : 'adicionar ao carrinho'}
            </button>
            {saveError && <p className="form-error">{saveError}</p>}
            <p className="micro">impressão hd · frete grátis acima de r$ 120</p>
          </div>
        </aside>
      </main>
    </div>
  );
}
