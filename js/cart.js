/* Carrinho + checkout simulado (localStorage). Exposto como window.Cart. */
(function () {
  'use strict';

  const KEY = 'capsula_cart_v1';
  const FREE_SHIPPING = 120;
  const SHIPPING = 14.9;
  const money = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  const getCart = () => {
    try { return JSON.parse(localStorage.getItem(KEY)) || []; }
    catch { return []; }
  };

  const saveCart = (items) => {
    try { localStorage.setItem(KEY, JSON.stringify(items)); }
    catch {
      alert('Seu carrinho está cheio. Remova itens para adicionar mais.');
    }
  };

  const cartCount = () => getCart().reduce((sum, item) => sum + item.qty, 0);
  const cartTotal = () => getCart().reduce((sum, item) => sum + item.price * item.qty, 0);

  function updateBadges() {
    const n = cartCount();
    document.querySelectorAll('[data-cart-count]').forEach((el) => {
      el.textContent = n;
      el.classList.toggle('is-empty', n === 0);
    });
  }

  /* ---------- estrutura do carrinho ---------- */
  const layer = document.createElement('div');
  layer.className = 'cart-layer';
  layer.innerHTML = `
    <div class="cart-backdrop" data-cart-close></div>
    <aside class="cart-drawer" aria-label="Carrinho de compras">
      <header class="cart-head">
        <h2>seu carrinho</h2>
        <button class="icon-btn" data-cart-close aria-label="Fechar carrinho">✕</button>
      </header>
      <div class="cart-body" id="cart-items"></div>
      <footer class="cart-foot">
        <div class="cart-total-row"><span>total</span><strong id="cart-total">R$ 0,00</strong></div>
        <p class="micro" id="cart-shipping-note"></p>
        <button class="btn btn-primary btn-block" id="checkout-btn" type="button">fechar pedido</button>
      </footer>
    </aside>`;
  document.body.appendChild(layer);

  const modal = document.createElement('div');
  modal.className = 'modal-layer';
  modal.innerHTML = `
    <div class="modal-backdrop" data-modal-close></div>
    <div class="modal" role="dialog" aria-modal="true" aria-label="Fechar pedido">
      <header class="modal-head">
        <h2>fechar pedido</h2>
        <button class="icon-btn" data-modal-close aria-label="Fechar">✕</button>
      </header>
      <div class="modal-body">
        <form id="checkout-form">
          <div class="field">
            <label for="co-name">nome</label>
            <input id="co-name" required placeholder="Seu nome completo">
          </div>
          <div class="field">
            <label for="co-email">e-mail</label>
            <input id="co-email" type="email" required placeholder="voce@email.com">
          </div>
          <div class="field">
            <label for="co-address">endereço</label>
            <input id="co-address" required placeholder="Rua, número, cidade">
          </div>
          <div class="form-grid">
            <div class="field">
              <label for="co-cep">cep</label>
              <input id="co-cep" required placeholder="00000-000">
            </div>
            <div class="field">
              <label for="co-pay">pagamento</label>
              <select id="co-pay">
                <option>Pix</option>
                <option>Cartão de crédito</option>
                <option>Boleto</option>
              </select>
            </div>
          </div>
          <div class="checkout-summary" id="checkout-summary"></div>
          <button class="btn btn-primary btn-block" type="submit">confirmar pedido</button>
          <p class="micro">Protótipo: nenhuma cobrança real é feita.</p>
        </form>
        <div class="checkout-success" id="checkout-success" hidden>
          <span class="success-emoji">🎉</span>
          <h3>pedido confirmado!</h3>
          <p>Seu pedido <strong id="order-code"></strong> foi recebido. A gente já começou a preparar sua capinha.</p>
          <button class="btn btn-primary" data-modal-close type="button">voltar pra loja</button>
        </div>
      </div>
    </div>`;
  document.body.appendChild(modal);

  const itemsEl = layer.querySelector('#cart-items');
  const totalEl = layer.querySelector('#cart-total');
  const checkoutBtn = layer.querySelector('#checkout-btn');
  const shippingNote = layer.querySelector('#cart-shipping-note');
  const form = modal.querySelector('#checkout-form');
  const summaryEl = modal.querySelector('#checkout-summary');
  const successEl = modal.querySelector('#checkout-success');

  /* ---------- render ---------- */
  function render() {
    const items = getCart();

    if (!items.length) {
      itemsEl.innerHTML = `
        <div class="cart-empty">
          <span class="cart-empty-emoji">🛍️</span>
          <p>Seu carrinho está vazio.</p>
          <a href="editor.html" class="btn btn-primary btn-sm">criar uma capinha</a>
        </div>`;
    } else {
      itemsEl.innerHTML = items.map((item) => `
        <article class="cart-item" data-id="${item.id}">
          <div class="cart-thumb">
            <span class="thumb-case"><img src="${item.design}" alt="Prévia do design da capinha"></span>
          </div>
          <div class="cart-item-info">
            <strong>Capinha ${item.finishName}</strong>
            <span class="cart-item-model">${item.modelName}</span>
            <div class="cart-item-bottom">
              <span class="cart-item-price">${money(item.price)}</span>
              <div class="qty">
                <button type="button" data-qty="-1" aria-label="Diminuir quantidade">−</button>
                <span>${item.qty}</span>
                <button type="button" data-qty="1" aria-label="Aumentar quantidade">+</button>
              </div>
            </div>
          </div>
          <button class="cart-item-remove" data-remove type="button" aria-label="Remover item">✕</button>
        </article>`).join('');
    }

    const total = cartTotal();
    totalEl.textContent = money(total);
    checkoutBtn.disabled = !items.length;
    shippingNote.textContent = !items.length
      ? ''
      : total >= FREE_SHIPPING
        ? '✶ você ganhou frete grátis'
        : `faltam ${money(FREE_SHIPPING - total)} pro frete grátis`;
    updateBadges();
  }

  /* ---------- abrir / fechar ---------- */
  function open() {
    render();
    layer.classList.add('is-open');
    document.body.classList.add('has-overlay');
  }

  function close() {
    layer.classList.remove('is-open');
    if (!modal.classList.contains('is-open')) document.body.classList.remove('has-overlay');
  }

  function openModal() {
    if (!getCart().length) return;
    const total = cartTotal();
    const shipping = total >= FREE_SHIPPING ? 0 : SHIPPING;
    summaryEl.innerHTML = `
      <div class="summary-row"><span>subtotal</span><span>${money(total)}</span></div>
      <div class="summary-row"><span>frete</span><span>${shipping === 0 ? 'grátis' : money(shipping)}</span></div>
      <div class="summary-row summary-total"><span>total</span><strong>${money(total + shipping)}</strong></div>`;
    form.hidden = false;
    successEl.hidden = true;
    modal.classList.add('is-open');
    document.body.classList.add('has-overlay');
    close();
  }

  function closeModal() {
    modal.classList.remove('is-open');
    if (!layer.classList.contains('is-open')) document.body.classList.remove('has-overlay');
  }

  /* ---------- ações ---------- */
  function addToCart(item) {
    const items = getCart();
    items.push({
      ...item,
      id: 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      qty: 1,
    });
    saveCart(items);
    render();
    open();
  }

  document.querySelectorAll('[data-cart-open]').forEach((btn) => btn.addEventListener('click', open));
  layer.addEventListener('click', (e) => {
    if (e.target.closest('[data-cart-close]')) close();
  });
  modal.addEventListener('click', (e) => {
    if (e.target.closest('[data-modal-close]')) closeModal();
  });
  checkoutBtn.addEventListener('click', openModal);

  itemsEl.addEventListener('click', (e) => {
    const row = e.target.closest('[data-id]');
    if (!row) return;
    const id = row.dataset.id;
    let items = getCart();
    if (e.target.closest('[data-remove]')) {
      items = items.filter((item) => item.id !== id);
    } else {
      const qtyBtn = e.target.closest('[data-qty]');
      if (qtyBtn) {
        const delta = Number(qtyBtn.dataset.qty);
        const item = items.find((i) => i.id === id);
        if (item) item.qty = Math.max(1, item.qty + delta);
      }
    }
    saveCart(items);
    render();
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const code = 'CPS-' + Math.floor(1000 + Math.random() * 9000);
    modal.querySelector('#order-code').textContent = code;
    form.hidden = true;
    successEl.hidden = false;
    saveCart([]);
    render();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { close(); closeModal(); }
  });

  window.Cart = { addToCart, open, close, render };
  render();
})();
