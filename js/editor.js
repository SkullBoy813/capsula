/* Editor de capinhas: canvas com camadas, histórico e carrinho. */
(function () {
  'use strict';

  /* ---------- helpers ---------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const uid = () => 'l' + Math.random().toString(36).slice(2, 9);
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const money = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));

  /* ---------- canvas ---------- */
  const W = 600;
  const H = 1240;
  const DPR = 2;
  const canvas = $('#design-canvas');
  const ctx = canvas.getContext('2d');
  canvas.width = W * DPR;
  canvas.height = H * DPR;
  ctx.scale(DPR, DPR);

  /* ---------- estado ---------- */
  const params = new URLSearchParams(location.search);
  let finish = FINISHES.find((f) => f.id === params.get('produto')) || FINISHES[0];
  let model = PHONE_MODELS[0];

  const state = {
    bg: { type: 'linear', angle: 150, colors: ['#F3EFE6', '#E4D9FF'] },
    layers: [],
    selectedId: null,
  };

  const imageCache = new Map();
  let history = [];
  let future = [];
  let pendingSnap = null;
  let nudgeTimer = null;

  const getLayer = (id) => state.layers.find((l) => l.id === id);

  function snapshot() {
    return JSON.stringify({ bg: state.bg, layers: state.layers });
  }

  function updateHistoryButtons() {
    $('#undo-btn').disabled = history.length === 0;
    $('#redo-btn').disabled = future.length === 0;
  }

  function pushHistory(snap) {
    history.push(snap);
    if (history.length > 40) history.shift();
    future = [];
    updateHistoryButtons();
  }

  function commit() {
    pushHistory(snapshot());
  }

  function beginEdit() {
    if (!pendingSnap) pendingSnap = snapshot();
  }

  function endEdit() {
    if (pendingSnap) {
      pushHistory(pendingSnap);
      pendingSnap = null;
    }
  }

  function restore(snap) {
    const parsed = JSON.parse(snap);
    state.bg = parsed.bg;
    state.layers = parsed.layers.map((l) => ({ ...l }));
    state.selectedId = null;
    render();
    syncPanels();
  }

  function undo() {
    if (!history.length) return;
    future.push(snapshot());
    restore(history.pop());
    updateHistoryButtons();
  }

  function redo() {
    if (!future.length) return;
    history.push(snapshot());
    restore(future.pop());
    updateHistoryButtons();
  }

  /* ---------- desenho ---------- */
  function fontString(layer) {
    return `${layer.weight || 400} ${layer.size}px "${layer.font}", sans-serif`;
  }

  function paintBg(c) {
    if (state.bg.type === 'solid') {
      c.fillStyle = state.bg.color;
      c.fillRect(0, 0, W, H);
      return;
    }
    const rad = ((state.bg.angle || 0) * Math.PI) / 180;
    const cx = W / 2;
    const cy = H / 2;
    const len = Math.abs(W * Math.cos(rad)) + Math.abs(H * Math.sin(rad));
    const x1 = cx - (Math.cos(rad) * len) / 2;
    const y1 = cy - (Math.sin(rad) * len) / 2;
    const x2 = cx + (Math.cos(rad) * len) / 2;
    const y2 = cy + (Math.sin(rad) * len) / 2;
    const gradient = c.createLinearGradient(x1, y1, x2, y2);
    gradient.addColorStop(0, state.bg.colors[0]);
    gradient.addColorStop(1, state.bg.colors[1]);
    c.fillStyle = gradient;
    c.fillRect(0, 0, W, H);
  }

  function layerBounds(layer) {
    if (layer.type === 'image') return { w: layer.w, h: layer.h };
    if (layer.type === 'sticker') return { w: layer.size * 1.1, h: layer.size * 1.1 };
    ctx.save();
    ctx.font = fontString(layer);
    const lines = layer.text.split('\n');
    const w = Math.max(20, ...lines.map((line) => ctx.measureText(line || ' ').width));
    ctx.restore();
    return { w, h: Math.max(layer.size, lines.length * layer.size * 1.18) };
  }

  function paintSelection(c) {
    const layer = getLayer(state.selectedId);
    if (!layer || layer.hidden) return;
    const bounds = layerBounds(layer);
    const scale = layer.scale || 1;
    c.save();
    c.translate(layer.x, layer.y);
    c.rotate(((layer.rotation || 0) * Math.PI) / 180);
    c.scale(scale, scale);
    c.strokeStyle = '#FF4D1F';
    c.lineWidth = 1.6 / scale;
    c.setLineDash([6 / scale, 4 / scale]);
    c.strokeRect(-bounds.w / 2 - 4, -bounds.h / 2 - 4, bounds.w + 8, bounds.h + 8);
    c.restore();
  }

  function paint(c, exportMode = false) {
    c.clearRect(0, 0, W, H);
    paintBg(c);

    state.layers.forEach((layer) => {
      if (layer.hidden) return;
      c.save();
      c.globalAlpha = layer.opacity ?? 1;
      c.translate(layer.x, layer.y);
      c.rotate(((layer.rotation || 0) * Math.PI) / 180);
      c.scale(layer.scale || 1, layer.scale || 1);

      if (layer.type === 'image') {
        const img = imageCache.get(layer.src);
        if (img) c.drawImage(img, -layer.w / 2, -layer.h / 2, layer.w, layer.h);
      } else if (layer.type === 'text') {
        c.fillStyle = layer.color;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.font = fontString(layer);
        const lines = layer.text.split('\n');
        const lineHeight = layer.size * 1.18;
        const startY = -((lines.length - 1) * lineHeight) / 2;
        lines.forEach((line, i) => c.fillText(line, 0, startY + i * lineHeight));
      } else if (layer.type === 'sticker') {
        c.font = `${layer.size}px "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(layer.emoji, 0, 0);
      }
      c.restore();
    });

    if (!exportMode && state.selectedId) paintSelection(c);
  }

  function render() {
    paint(ctx);
    updateHistoryButtons();
  }

  function exportDesign() {
    const off = document.createElement('canvas');
    off.width = W;
    off.height = H;
    paint(off.getContext('2d'), true);
    return off.toDataURL('image/jpeg', 0.82);
  }

  /* ---------- hit test / arrastar ---------- */
  function toCanvas(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (W / rect.width),
      y: (e.clientY - rect.top) * (H / rect.height),
    };
  }

  function hitTest(px, py) {
    for (let i = state.layers.length - 1; i >= 0; i -= 1) {
      const layer = state.layers[i];
      if (layer.hidden) continue;
      const bounds = layerBounds(layer);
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
  }

  let drag = null;
  let preDrag = null;

  canvas.addEventListener('pointerdown', (e) => {
    const p = toCanvas(e);
    const hit = hitTest(p.x, p.y);
    state.selectedId = hit ? hit.id : null;
    if (hit) {
      drag = { id: hit.id, dx: p.x - hit.x, dy: p.y - hit.y, moved: false };
      preDrag = snapshot();
      try { canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    }
    render();
    syncPanels();
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const p = toCanvas(e);
    const layer = getLayer(drag.id);
    if (!layer) return;
    layer.x = clamp(p.x - drag.dx, 0, W);
    layer.y = clamp(p.y - drag.dy, 0, H);
    drag.moved = true;
    paint(ctx);
  });

  canvas.addEventListener('pointerup', () => {
    if (drag && drag.moved && preDrag) pushHistory(preDrag);
    drag = null;
    preDrag = null;
    render();
  });

  canvas.addEventListener('pointercancel', () => {
    drag = null;
    preDrag = null;
  });

  /* ---------- adicionar camadas ---------- */
  function addLayer(layer) {
    commit();
    state.layers.push(layer);
    state.selectedId = layer.id;
    render();
    syncPanels();
  }

  function addText() {
    addLayer({
      id: uid(), type: 'text', text: 'seu texto', font: 'Archivo Black', size: 68,
      weight: '400', color: '#151515', x: W / 2, y: H / 2, scale: 1, rotation: 0, opacity: 1,
    });
  }

  function addSticker(emoji) {
    addLayer({
      id: uid(), type: 'sticker', emoji, size: 180,
      x: W / 2, y: H / 2, scale: 1, rotation: 0, opacity: 1,
    });
  }

  function addImageFromFile(file) {
    if (!file || !file.type.startsWith('image/')) return;
    if (file.size > 10 * 1024 * 1024) {
      alert('Imagem muito grande. Use um arquivo de até 10 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const src = reader.result;
      const img = new Image();
      img.onload = () => {
        imageCache.set(src, img);
        const fit = Math.min((W * 0.72) / img.width, (H * 0.55) / img.height);
        addLayer({
          id: uid(), type: 'image', src,
          w: img.width * fit, h: img.height * fit,
          x: W / 2, y: H / 2, scale: 1, rotation: 0, opacity: 1,
        });
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  }

  /* ---------- editar / remover camadas ---------- */
  function deleteLayer(id) {
    if (!getLayer(id)) return;
    commit();
    state.layers = state.layers.filter((l) => l.id !== id);
    if (state.selectedId === id) state.selectedId = null;
    render();
    syncPanels();
  }

  function deleteSelected() {
    if (state.selectedId) deleteLayer(state.selectedId);
  }

  function duplicateSelected() {
    const layer = getLayer(state.selectedId);
    if (!layer) return;
    commit();
    const copy = { ...layer, id: uid(), x: clamp(layer.x + 24, 0, W), y: clamp(layer.y + 24, 0, H) };
    state.layers.push(copy);
    state.selectedId = copy.id;
    render();
    syncPanels();
  }

  function moveLayer(id, dir) {
    const i = state.layers.findIndex((l) => l.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= state.layers.length) return;
    commit();
    [state.layers[i], state.layers[j]] = [state.layers[j], state.layers[i]];
    render();
    renderLayerList();
  }

  /* ---------- painéis ---------- */
  function renderLayerList() {
    const list = $('#layer-list');
    if (!state.layers.length) {
      list.innerHTML = '<li class="layers-empty">Nada por aqui ainda.<br>Adicione uma imagem, texto ou adesivo.</li>';
      return;
    }
    list.innerHTML = [...state.layers].reverse().map((layer) => {
      const label = layer.type === 'text'
        ? (layer.text.split('\n')[0].slice(0, 22) || 'texto')
        : layer.type === 'image'
          ? 'imagem'
          : `adesivo ${layer.emoji}`;
      const icon = layer.type === 'text' ? 'T' : layer.type === 'image' ? '▣' : layer.emoji;
      return `
        <li class="layer-item ${layer.id === state.selectedId ? 'is-selected' : ''} ${layer.hidden ? 'is-hidden' : ''}" data-layer="${layer.id}">
          <span class="layer-icon">${escapeHtml(icon)}</span>
          <span class="layer-label">${escapeHtml(label)}</span>
          <span class="layer-actions">
            <button type="button" data-layer-eye title="Mostrar/ocultar" aria-label="Mostrar ou ocultar camada">${layer.hidden ? '◌' : '◉'}</button>
            <button type="button" data-layer-up title="Subir" aria-label="Subir camada">↑</button>
            <button type="button" data-layer-down title="Descer" aria-label="Descer camada">↓</button>
            <button type="button" data-layer-delete title="Excluir" aria-label="Excluir camada">✕</button>
          </span>
        </li>`;
    }).join('');
  }

  function renderProps() {
    const root = $('#props');
    const layer = getLayer(state.selectedId);
    if (!layer) {
      root.innerHTML = '<p class="props-empty">Selecione um elemento no palco<br>ou adicione algo novo.</p>';
      return;
    }

    const common = `
      <div class="prop-group">
        <label class="prop-label">tamanho <span data-out="scale">${Math.round((layer.scale || 1) * 100)}%</span></label>
        <input type="range" data-prop="scale" min="20" max="260" value="${Math.round((layer.scale || 1) * 100)}">
        <label class="prop-label">rotação <span data-out="rotation">${Math.round(layer.rotation || 0)}°</span></label>
        <input type="range" data-prop="rotation" min="-180" max="180" value="${Math.round(layer.rotation || 0)}">
        <label class="prop-label">opacidade <span data-out="opacity">${Math.round((layer.opacity ?? 1) * 100)}%</span></label>
        <input type="range" data-prop="opacity" min="10" max="100" value="${Math.round((layer.opacity ?? 1) * 100)}">
      </div>`;

    let specific = '';
    if (layer.type === 'text') {
      specific = `
        <label class="prop-label" for="prop-text">texto</label>
        <textarea id="prop-text" data-text-field rows="2">${escapeHtml(layer.text)}</textarea>
        <label class="prop-label" for="prop-font">fonte</label>
        <select id="prop-font" class="select select--sm" data-font>
          ${FONTS.map((f) => `<option value="${f.id}" ${f.id === layer.font ? 'selected' : ''}>${f.name}</option>`).join('')}
        </select>
        <div class="prop-row">
          <label class="prop-color">cor <input type="color" data-color value="${layer.color}"></label>
          <label class="prop-weight">peso
            <select class="select select--sm" data-weight>
              <option value="400" ${layer.weight === '400' ? 'selected' : ''}>normal</option>
              <option value="700" ${layer.weight === '700' ? 'selected' : ''}>negrito</option>
            </select>
          </label>
        </div>`;
    }

    root.innerHTML = `
      <div class="props-head">
        <h3>${layer.type === 'text' ? 'texto' : layer.type === 'image' ? 'imagem' : 'adesivo'}</h3>
        <div class="mini-actions">
          <button type="button" data-dup>duplicar</button>
          <button type="button" data-del>excluir</button>
        </div>
      </div>
      ${specific}
      ${common}`;

    bindProps(layer, root);
  }

  function bindProps(layer, root) {
    $$('input[type="range"]', root).forEach((input) => {
      input.addEventListener('input', () => {
        beginEdit();
        const prop = input.dataset.prop;
        const value = Number(input.value);
        if (prop === 'scale') layer.scale = value / 100;
        if (prop === 'rotation') layer.rotation = value;
        if (prop === 'opacity') layer.opacity = value / 100;
        const out = root.querySelector(`[data-out="${prop}"]`);
        if (out) out.textContent = prop === 'rotation' ? `${value}°` : `${value}%`;
        paint(ctx);
      });
      input.addEventListener('change', endEdit);
    });

    const textField = $('[data-text-field]', root);
    if (textField) {
      textField.addEventListener('input', () => {
        beginEdit();
        layer.text = textField.value;
        paint(ctx);
        renderLayerList();
      });
      textField.addEventListener('change', endEdit);
      textField.addEventListener('blur', endEdit);
    }

    const fontSelect = $('[data-font]', root);
    if (fontSelect) {
      fontSelect.addEventListener('change', () => {
        commit();
        layer.font = fontSelect.value;
        paint(ctx);
      });
    }

    const colorInput = $('[data-color]', root);
    if (colorInput) {
      colorInput.addEventListener('input', () => {
        beginEdit();
        layer.color = colorInput.value;
        paint(ctx);
      });
      colorInput.addEventListener('change', endEdit);
    }

    const weightSelect = $('[data-weight]', root);
    if (weightSelect) {
      weightSelect.addEventListener('change', () => {
        commit();
        layer.weight = weightSelect.value;
        paint(ctx);
      });
    }

    const dupBtn = $('[data-dup]', root);
    if (dupBtn) dupBtn.addEventListener('click', duplicateSelected);
    const delBtn = $('[data-del]', root);
    if (delBtn) delBtn.addEventListener('click', deleteSelected);
  }

  function syncPanels() {
    renderProps();
    renderLayerList();
  }

  /* ---------- produto (modelo / acabamento) ---------- */
  const modelSelect = $('#model-select');
  modelSelect.innerHTML = PHONE_MODELS.map((m) => `<option value="${m.id}">${m.name}</option>`).join('');
  modelSelect.addEventListener('change', () => {
    model = PHONE_MODELS.find((m) => m.id === modelSelect.value) || PHONE_MODELS[0];
    updateCase();
  });

  function cameraInner(type) {
    const lens = '<span class="lens"></span>';
    const flash = '<span class="flash"></span>';
    if (type === 'iphone') return lens + lens + flash;
    if (type === 'samsung') return lens + lens + lens + flash;
    if (type === 'pixel') return lens + flash + lens;
    return lens + lens + lens + flash;
  }

  function updateCase() {
    $('#case-shell').className = `case-shell finish-${finish.id}`;
    $('#magsafe-ring').hidden = finish.id !== 'magsafe';
    const camera = $('#camera');
    camera.className = `camera camera--${model.camera}`;
    camera.innerHTML = cameraInner(model.camera);
    $('#price-value').textContent = money(finish.price);
  }

  function renderFinishes() {
    $('#finish-list').innerHTML = FINISHES.map((f) => `
      <button type="button" class="finish-option ${f.id === finish.id ? 'is-active' : ''}" data-finish="${f.id}">
        <span class="finish-dot" style="background:${f.swatch}"></span>
        <span class="finish-info"><strong>${f.name}</strong><small>${f.desc}</small></span>
        <span class="finish-price">${money(f.price)}</span>
      </button>`).join('');
  }

  $('#finish-list').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-finish]');
    if (!btn) return;
    finish = FINISHES.find((f) => f.id === btn.dataset.finish) || finish;
    renderFinishes();
    updateCase();
  });

  /* ---------- fundo ---------- */
  const bgOptions = [
    ...PALETTE.map((color) => ({ type: 'solid', color })),
    ...GRADIENTS.map((g) => ({ ...g, colors: [...g.colors] })),
  ];

  const bgKey = (bg) => (bg.type === 'solid'
    ? `solid:${bg.color}`
    : `grad:${bg.colors.join('-')}:${bg.angle}`);

  function bgCss(bg) {
    return bg.type === 'solid'
      ? bg.color
      : `linear-gradient(${(bg.angle || 0) + 90}deg, ${bg.colors[0]}, ${bg.colors[1]})`;
  }

  function renderBgSwatches() {
    $('#bg-swatches').innerHTML = bgOptions.map((bg, i) => `
      <button type="button" class="swatch ${bgKey(bg) === bgKey(state.bg) ? 'is-active' : ''}"
        style="background:${bgCss(bg)}" data-bg="${i}" aria-label="Fundo ${i + 1}"></button>`).join('');
  }

  $('#bg-swatches').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-bg]');
    if (!btn) return;
    const bg = bgOptions[Number(btn.dataset.bg)];
    if (!bg) return;
    commit();
    state.bg = { ...bg, colors: bg.colors ? [...bg.colors] : undefined };
    render();
    renderBgSwatches();
  });

  /* ---------- adesivos ---------- */
  const tray = $('#sticker-tray');
  tray.innerHTML = EMOJIS.map((emoji) => `<button type="button" class="emoji-btn">${emoji}</button>`).join('');
  $('#add-sticker-btn').addEventListener('click', () => { tray.hidden = !tray.hidden; });
  tray.addEventListener('click', (e) => {
    const btn = e.target.closest('.emoji-btn');
    if (!btn) return;
    addSticker(btn.textContent);
    tray.hidden = true;
  });

  /* ---------- botões ---------- */
  $('#add-text-btn').addEventListener('click', addText);
  $('#add-image-btn').addEventListener('click', () => $('#image-input').click());
  $('#image-input').addEventListener('change', (e) => {
    addImageFromFile(e.target.files[0]);
    e.target.value = '';
  });

  $('#undo-btn').addEventListener('click', undo);
  $('#redo-btn').addEventListener('click', redo);

  $('#download-btn').addEventListener('click', () => {
    const a = document.createElement('a');
    a.href = exportDesign();
    a.download = 'minha-capinha-capsula.jpg';
    a.click();
  });

  $('#clear-layers').addEventListener('click', () => {
    if (!state.layers.length) return;
    commit();
    state.layers = [];
    state.selectedId = null;
    render();
    syncPanels();
  });

  $('#add-to-cart-btn').addEventListener('click', () => {
    window.Cart.addToCart({
      design: exportDesign(),
      finishId: finish.id,
      finishName: finish.name,
      modelName: model.name,
      price: finish.price,
    });
  });

  /* ---------- drag & drop de imagens ---------- */
  const stage = $('#stage');
  ['dragenter', 'dragover'].forEach((ev) => stage.addEventListener(ev, (e) => {
    e.preventDefault();
    stage.classList.add('is-drag');
  }));
  ['dragleave', 'drop'].forEach((ev) => stage.addEventListener(ev, (e) => {
    e.preventDefault();
    stage.classList.remove('is-drag');
  }));
  stage.addEventListener('drop', (e) => addImageFromFile(e.dataTransfer.files[0]));

  /* ---------- teclado ---------- */
  document.addEventListener('keydown', (e) => {
    const tag = (e.target.tagName || '').toLowerCase();
    if (['input', 'textarea', 'select'].includes(tag)) return;
    const mod = e.ctrlKey || e.metaKey;

    if (mod && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      if (e.shiftKey) redo(); else undo();
      return;
    }
    if (mod && e.key.toLowerCase() === 'y') {
      e.preventDefault();
      redo();
      return;
    }
    if (!state.selectedId) return;

    if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      deleteSelected();
      return;
    }

    const step = e.shiftKey ? 20 : 4;
    const moves = {
      ArrowUp: [0, -step], ArrowDown: [0, step], ArrowLeft: [-step, 0], ArrowRight: [step, 0],
    };
    if (moves[e.key]) {
      e.preventDefault();
      const layer = getLayer(state.selectedId);
      if (!layer) return;
      beginEdit();
      layer.x = clamp(layer.x + moves[e.key][0], 0, W);
      layer.y = clamp(layer.y + moves[e.key][1], 0, H);
      paint(ctx);
      clearTimeout(nudgeTimer);
      nudgeTimer = setTimeout(endEdit, 350);
    }
  });

  /* ---------- lista de camadas ---------- */
  $('#layer-list').addEventListener('click', (e) => {
    const item = e.target.closest('[data-layer]');
    if (!item) return;
    const id = item.dataset.layer;
    if (e.target.closest('[data-layer-delete]')) { deleteLayer(id); return; }
    if (e.target.closest('[data-layer-up]')) { moveLayer(id, 1); return; }
    if (e.target.closest('[data-layer-down]')) { moveLayer(id, -1); return; }
    if (e.target.closest('[data-layer-eye]')) {
      const layer = getLayer(id);
      if (layer) {
        commit();
        layer.hidden = !layer.hidden;
        render();
        renderLayerList();
      }
      return;
    }
    state.selectedId = id;
    render();
    syncPanels();
  });

  /* ---------- design inicial ---------- */
  state.layers = [
    {
      id: uid(), type: 'sticker', emoji: '✿', size: 210,
      x: W / 2, y: 400, scale: 1, rotation: -8, opacity: 1,
    },
    {
      id: uid(), type: 'text', text: 'feito por\nvocê', font: 'Archivo Black', size: 82,
      weight: '400', color: '#151515', x: W / 2, y: 760, scale: 1, rotation: 0, opacity: 1,
    },
  ];

  renderFinishes();
  updateCase();
  renderBgSwatches();
  syncPanels();
  render();

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => paint(ctx));
  }
})();
