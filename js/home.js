/* Página inicial: catálogo dinâmico + detalhes. */
(function () {
  'use strict';

  const money = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  const ART = {
    clear: { emoji: '✿', visual: 'product-visual--clear', screen: 'mini-screen--clear' },
    matte: { emoji: '⚡', visual: 'product-visual--matte', screen: 'mini-screen--matte' },
    magsafe: { emoji: '☺', visual: 'product-visual--magsafe', screen: 'mini-screen--magsafe' },
  };

  const grid = document.getElementById('product-grid');
  if (grid) {
    grid.innerHTML = FINISHES.map((finish) => {
      const art = ART[finish.id] || ART.clear;
      return `
        <article class="product-card">
          <div class="product-visual ${art.visual}">
            <span class="product-tag">${finish.name}</span>
            <div class="mini-case">
              <div class="mini-case-screen ${art.screen}"><span>${art.emoji}</span></div>
            </div>
            <span class="product-price-sticker">${money(finish.price)}</span>
          </div>
          <div class="product-info">
            <h3>capinha ${finish.name.toLowerCase()}</h3>
            <p>${finish.desc}</p>
            <a class="btn btn-ink" href="editor.html?produto=${finish.id}">personalizar →</a>
          </div>
        </article>`;
    }).join('');
  }

  const newsletter = document.getElementById('newsletter-form');
  if (newsletter) {
    newsletter.addEventListener('submit', (e) => {
      e.preventDefault();
      newsletter.innerHTML = '<p class="newsletter-ok">✶ pronto! agora é só esperar as novidades.</p>';
    });
  }

  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  const revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-in'));
  }
})();
