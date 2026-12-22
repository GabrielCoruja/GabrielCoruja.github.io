/*
  <owl-dare system="store"></owl-dare>

  A faixa do desafio, que a barra põe na página quando o endereço tem "?desafio": diz o que tentar, conta as tentativas
  e mostra o resultado. O resultado também fica anotado no navegador, e o portfólio muda o placar.
*/
import { DARES } from './dares.js';
import { openSource, site } from './source.js';

const RESULTS = 'coruja-desafios'; // a mesma chave de assets/js/desafios.js, no portfólio
const EMAIL = 'gabridal96@gmail.com';

const FACE = `<svg viewBox="0 0 64 46" aria-hidden="true"><path fill="#eceff6" d="M5 3C14 11 23 13 32 13S50 11 59 3C62 12 62 31 57 40Q55 43 51 43H13Q9 43 7 40C2 31 2 12 5 3Z"/><path fill="#05070f" d="M19 13.5A13 13 0 0 1 32 21 13 13 0 0 1 45 13.5 13 13 0 0 1 41 38.5Q32 37 23 38.5A13 13 0 0 1 19 13.5Z"/>
  <g class="open"><g class="lids"><circle cx="19.5" cy="26" r="8.4" fill="#ffa51f"/><circle cx="44.5" cy="26" r="8.4" fill="#ffa51f"/><circle class="pupil" cx="19.5" cy="26" r="3.6" fill="#05070f"/><circle class="pupil" cx="44.5" cy="26" r="3.6" fill="#05070f"/></g></g>
  <g class="happy" fill="none" stroke="#7db6ff" stroke-width="4" stroke-linecap="round"><path d="M13 29q6.5-9 13 0"/><path d="M38 29q6.5-9 13 0"/></g>
  <g class="cross" fill="none" stroke="#ff7357" stroke-width="4" stroke-linecap="round"><path d="M15 21.5l9 9m0-9l-9 9"/><path d="M40 21.5l9 9m0-9l-9 9"/></g>
  <path fill="#ff5c1a" d="M32 25l4 4.5-4 7.5-4-7.5z"/></svg>`;

const STYLE = `
  *, *::before, *::after { box-sizing: border-box; }
  :host { display: block; position: relative; z-index: 55; color-scheme: dark; font: 400 1.0625rem/1.45 var(--fonte-texto); }
  h2, p { margin: 0; }
  a, button { font: inherit; color: inherit; cursor: pointer; }
  :focus-visible { outline: 3px solid currentColor; outline-offset: 3px; border-radius: 6px; }
  svg .happy, svg .cross { opacity: 0; }
  [data-face="happy"] :is(.open, .cross), [data-face="cross"] :is(.open, .happy) { opacity: 0; }
  [data-face="happy"] .happy, [data-face="cross"] .cross { opacity: 1; }
  .led { font: 900 40px/1 var(--fonte-led); font-variation-settings: "ROND" 100; color: #ffa51f; }

  .strip { background: #ffa51f; color: #0a0f28; border-bottom: 3px solid #05070f; }
  .row { width: min(var(--largura), 100% - 2 * var(--margem)); margin-inline: auto; min-height: 92px; padding-block: 12px; display: flex; align-items: center; gap: 12px 22px; }
  .strip svg { width: 74px; height: 54px; flex: none; }
  .strip .pupil { animation: glance 5s infinite; }
  @keyframes glance { 0%, 40%, 100% { transform: none; } 46%, 62% { transform: translate(2.6px, 1px); } 70%, 88% { transform: translate(-2.6px, 1.4px); } }
  .title { font: 600 clamp(1.2rem, 2vw, 1.6rem)/1.12 var(--fonte-titulo); letter-spacing: -.02em; text-wrap: balance; }
  .hint { margin-top: 3px; font-weight: 500; line-height: 1.35; text-wrap: pretty; }
  .say { flex: 1; min-width: 0; }
  .tries { display: grid; justify-items: center; gap: 0; padding: 7px 14px 8px; border-radius: 12px; background: #05070f; color: #dfe6fb; font-size: .8125rem; font-weight: 600; line-height: 1.2; }
  .tries .led { animation: none; }
  .tries[data-up] .led { animation: up .3s steps(2); }
  @keyframes up { from { opacity: .2; } }
  .leave { font-weight: 600; font-size: .9375rem; white-space: nowrap; text-underline-offset: .28em; padding-block: 10px; }

  .verdict {
    position: fixed; left: 50%; bottom: max(18px, env(safe-area-inset-bottom)); translate: -50% 0; width: min(980px, 100% - 28px); max-height: calc(100dvh - 40px); overflow: auto;
    display: grid; grid-template-columns: 116px minmax(0, 1fr); gap: 4px 28px; padding: 24px 30px 24px 26px; border-radius: 26px; background: #05070f; color: #dfe6fb;
    box-shadow: inset 0 0 0 2px #5c9dff, 0 0 70px rgb(92 157 255 / .42), 0 30px 60px rgb(3 6 30 / .6); animation: rise .5s cubic-bezier(.2, .9, .25, 1.12);
  }
  .verdict[hidden] { display: none; }
  /* Quando o que importa ver está do lado direito da página, o resultado fica à esquerda */
  @media (min-width: 1100px) { .verdict[data-side="left"] { left: 24px; translate: none; width: min(780px, 57vw); } }
  .verdict[data-face="cross"] { box-shadow: inset 0 0 0 2px #ff7357, 0 0 70px rgb(255 90 60 / .42), 0 30px 60px rgb(3 6 30 / .6); }
  @keyframes rise { from { transform: translateY(calc(100% + 40px)); } }
  .verdict svg { grid-row: 1 / span 4; width: 116px; height: 84px; align-self: start; }
  .verdict h2 { padding-right: 40px; font: 600 clamp(1.55rem, 3vw, 2.2rem)/1.08 var(--fonte-titulo); letter-spacing: -.025em; color: #fff; }
  .note { font: 600 1.25rem/1.3 var(--fonte-titulo); letter-spacing: -.012em; color: #7db6ff; }
  [data-face="cross"] .note { color: #ff9d89; }
  .why { margin-top: 8px; max-width: 40em; }
  .note, .why, .code { text-wrap: pretty; }
  .code { margin-top: 6px; max-width: 46em; font-size: .9375rem; color: #a9b6e2; }
  .acts { grid-column: 2; display: flex; flex-wrap: wrap; align-items: center; gap: 8px 24px; margin-top: 16px; font-weight: 600; }
  .back {
    min-height: 52px; padding: .5em 1.5em; border: 0; border-radius: 999px; background: #ffa51f; color: #0a0f28; font-weight: 650;
    box-shadow: inset 0 1.5px 0 rgb(255 255 255 / .55), inset 0 -3px 0 #c56c00, 0 8px 26px -6px rgb(255 150 10 / .34); transition: transform .12s;
  }
  .back:hover { background: #ffb340; } .back:active { transform: translateY(2px); }
  .back:focus-visible { border-radius: 999px; outline-color: #fff; }
  .acts a { padding-block: 10px; text-underline-offset: .28em; }
  .close { position: absolute; right: 14px; top: 14px; width: 44px; height: 44px; border: 0; border-radius: 50%; background: none; color: #b6c2f0; font-size: 1.6rem; line-height: 1; }
  .close:hover { background: #11172f; color: #fff; }

  @media (max-width: 720px) {
    .row { flex-wrap: wrap; min-height: 0; padding-block: 12px 14px; gap: 6px 14px; }
    .strip svg { width: 54px; height: 39px; }
    .title { font-size: 1.1875rem; }
    .say { flex-basis: calc(100% - 70px); flex-grow: 1; }
    .hint { font-size: 1rem; }
    .tries { grid-auto-flow: column; align-items: center; gap: 8px; margin-left: 68px; padding-block: 5px 6px; }
    .tries .led { font-size: 30px; }
    .leave { margin-left: auto; }
    .verdict { grid-template-columns: 64px minmax(0, 1fr); gap: 4px 16px; padding: 20px 18px 18px; border-radius: 22px; }
    .verdict svg { width: 64px; height: 46px; grid-row: 1 / span 2; }
    .why, .code, .acts { grid-column: 1 / -1; }
    .note { font-size: 1.125rem; }
  }
  @media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation: none !important; transition: none !important; } }
`;

const remember = (key, held, note) => {
  try {
    const all = JSON.parse(localStorage.getItem(RESULTS)) ?? {};
    localStorage.setItem(RESULTS, JSON.stringify({ ...all, [key]: { fim: held ? 'segurou' : 'furou', nota: note, em: Date.now() } }));
  } catch { /* sem armazenamento: o placar só não lembra */ }
};

class OwlDare extends HTMLElement {
  connectedCallback() {
    if (this.shadowRoot) return;
    this.dare = DARES[this.getAttribute('system')];
    const { title, hint, why, code, source } = this.dare;
    this.attachShadow({ mode: 'open' }).innerHTML = `<style>${STYLE}</style>
      <section class="strip" aria-label="Desafio da coruja"><div class="row">
        ${FACE}
        <div class="say"><p class="title">${title}</p><p class="hint" role="status">${hint}</p></div>
        <p class="tries"><span class="led">00</span><span class="word">tentativas</span></p>
        <a class="leave" href="${location.pathname}">Sair do desafio</a>
      </div></section>
      <section class="verdict" data-side="${this.dare.side ?? 'center'}" aria-label="Resultado do desafio" hidden>
        ${FACE}
        <h2></h2><p class="note" role="status"></p>
        <p class="why">${why}</p><p class="code">${code}</p>
        <div class="acts"><button type="button" class="back">Voltar ao placar</button><a class="proof" href="${source}" target="_blank" rel="noopener">${this.getAttribute('system') === 'central' ? 'Ver o teste no código' : 'Ver a regra no código'}</a></div>
        <button type="button" class="close" aria-label="Fechar o resultado">×</button>
      </section>`;
    this.$ = (selector) => this.shadowRoot.querySelector(selector);
    this.$('.back').addEventListener('click', () => this.goBack());
    this.$('.close').addEventListener('click', () => { this.$('.verdict').hidden = true; });
    // A página pode ter um painel que gruda na janela: a altura da faixa entra na conta dela.
    new ResizeObserver(() => document.documentElement.style.setProperty('--dare', `${this.offsetHeight}px`)).observe(this);
    openSource().then((garage) => this.dare.watch(garage, (news) => this.hear(news))).catch(console.error);
  }

  /** O que o juiz viu. */
  hear({ tries, hint, held, note }) {
    const counter = this.$('.tries');
    const digits = String(Math.min(tries, 99)).padStart(2, '0');
    if (counter.firstElementChild.textContent !== digits) {
      counter.firstElementChild.textContent = digits;
      this.$('.word').textContent = tries === 1 ? 'tentativa' : 'tentativas';
      counter.removeAttribute('data-up');
      requestAnimationFrame(() => counter.setAttribute('data-up', ''));
    }
    if (hint && this.$('.hint').textContent !== hint) this.$('.hint').textContent = hint;
    if (held === undefined || note === this.told) return;
    this.told = note;
    remember(this.dare.key, held, note);
    // Um instante para a pessoa ver a recusa acontecer na tela do sistema.
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.announce(held, note), this.dare.pause ?? 900);
  }

  announce(held, note) {
    const card = this.$('.verdict');
    card.dataset.face = held ? 'happy' : 'cross';
    card.querySelector('h2').textContent = held ? 'A regra segurou' : 'Você quebrou a regra';
    card.hidden = false;
    this.$('.note').textContent = `${note}.`;
    if (held) return;
    this.$('.why').textContent = 'Isto não devia acontecer. Me conta o que você fez? Quero corrigir.';
    this.$('.code').hidden = true;
    Object.assign(this.$('.proof'), { href: `mailto:${EMAIL}?subject=${encodeURIComponent(`Quebrei um projeto seu: ${this.dare.title}`)}`, textContent: `Contar para o Gabriel, ${EMAIL}` });
  }

  /** Aberto pelo portfólio em outra aba, o desafio fecha e a pessoa volta para o placar. Senão, a página vai até lá. */
  goBack() {
    if (window.opener && !window.opener.closed) window.close();
    setTimeout(() => { location.href = `${site}index.html#projetos`; }, 200);
  }
}

customElements.get('owl-dare') ?? customElements.define('owl-dare', OwlDare);
