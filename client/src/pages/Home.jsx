import { Link } from 'react-router-dom';
import Header from '../components/Header.jsx';
import Footer from '../components/Footer.jsx';
import { FINISHES, money } from '../../../shared/catalog.js';

const ART = {
  clear: { emoji: '✿', label: 'crystal' },
  matte: { emoji: '⚡', label: 'matte' },
  magsafe: { emoji: '☺', label: 'magsafe' },
};

const MARQUEE_ITEMS = [
  '✶ frete grátis acima de r$ 120',
  '✶ personalização ilimitada',
  '✶ impressão hd',
  '✶ feito à mão no brasil',
  '✶ cabô o tempo de capinha genérica',
];

function MarqueeGroup() {
  return (
    <div className="marquee-group">
      {MARQUEE_ITEMS.map((item) => <span key={item}>{item}</span>)}
    </div>
  );
}

export default function Home() {
  return (
    <>
      <Header />
      <main>
        <section className="hero">
          <div className="hero-copy">
            <p className="eyebrow"><span className="dot-live" aria-hidden="true" /> feito no brasil · impressão hd</p>
            <h1>sua capa.<br /><em>sua cara.</em></h1>
            <p className="lede">
              Capinhas personalizáveis pro seu celular. Monte o design no nosso editor,
              a gente imprime e manda pra sua casa.
            </p>
            <div className="hero-cta">
              <Link to="/editor" className="btn btn-primary btn-lg">criar minha capinha →</Link>
              <a href="#modelos" className="btn btn-ghost btn-lg">ver modelos</a>
            </div>
            <ul className="hero-proof">
              <li><strong>+12 mil</strong><span>capinhas entregues</span></li>
              <li><strong>4,9/5</strong><span>nas avaliações</span></li>
              <li><strong>7 dias</strong><span>pra receber em casa</span></li>
            </ul>
          </div>

          <div className="hero-art" aria-hidden="true">
            <div className="hero-case hero-case--1"><div className="hero-case-inner">☺</div></div>
            <div className="hero-case hero-case--2"><div className="hero-case-inner">✿</div></div>
            <div className="hero-case hero-case--3"><div className="hero-case-inner">★</div></div>
            <span className="hero-sticker hero-sticker--a">100% você</span>
            <span className="hero-sticker hero-sticker--b">✶</span>
          </div>
        </section>

        <div className="marquee" aria-hidden="true">
          <div className="marquee-track">
            <MarqueeGroup />
            <MarqueeGroup />
          </div>
        </div>

        <section className="section" id="modelos">
          <div className="section-head">
            <div>
              <p className="eyebrow">catálogo</p>
              <h2>escolha a sua base</h2>
            </div>
            <p className="section-sub">
              Três acabamentos, infinitas possibilidades. Selecione um modelo e comece a criar.
            </p>
          </div>

          <div className="product-grid">
            {FINISHES.map((finish) => {
              const art = ART[finish.id] || ART.clear;
              return (
                <article className="product-card" key={finish.id}>
                  <div className={`product-visual product-visual--${finish.id}`}>
                    <span className="product-tag">{finish.name}</span>
                    <div className="mini-case">
                      <div className={`mini-case-screen mini-screen--${finish.id}`}><span>{art.emoji}</span></div>
                    </div>
                    <span className="product-price-sticker">{money(finish.price)}</span>
                  </div>
                  <div className="product-info">
                    <h3>capinha {art.label}</h3>
                    <p>{finish.desc}</p>
                    <Link className="btn btn-ink" to={`/editor?produto=${finish.id}`}>personalizar →</Link>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section className="section section-how" id="como-funciona">
          <div className="section-head">
            <div>
              <p className="eyebrow">como funciona</p>
              <h2>3 passos e já era</h2>
            </div>
          </div>
          <ol className="steps">
            <li>
              <span className="step-num">01</span>
              <h3>escolha o modelo</h3>
              <p>iPhone, Galaxy, Redmi, Moto… a gente tem capinha pro seu aparelho.</p>
            </li>
            <li>
              <span className="step-num">02</span>
              <h3>solte a criatividade</h3>
              <p>Suba uma foto, escreva, cole adesivos e mude o fundo no editor ao vivo.</p>
            </li>
            <li>
              <span className="step-num">03</span>
              <h3>receba em casa</h3>
              <p>Impressão em alta definição, produção em até 7 dias úteis e frete pro Brasil todo.</p>
            </li>
          </ol>
        </section>

        <section className="statement">
          <span className="statement-star statement-star--a" aria-hidden="true">✶</span>
          <span className="statement-star statement-star--b" aria-hidden="true">✿</span>
          <p>nada de capinha genérica.</p>
          <p className="statement-outline">aqui é a sua cara.</p>
          <Link to="/editor" className="btn btn-ink btn-lg">abrir o editor ✶</Link>
        </section>

        <section className="section manifesto">
          <p className="manifesto-text">
            a gente acredita que o que vai no seu bolso devia falar por você.
            <em> por isso a cápsula existe:</em> capinha boa é capinha com a sua cara.
          </p>
          <div className="manifesto-badges" aria-hidden="true">
            <span>✶ impressão hd</span>
            <span>✿ material premium</span>
            <span>☺ feito no brasil</span>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
