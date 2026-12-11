/* =============================================================
   Poly Coffee House · Take an Order Without Guessing
   Module logic: shutter intro, stage flow & progress, scroll
   animations (reveal, parallax, pinned story), characters,
   receipts, the café scene, prep station, allergy labels,
   read-back check, the scored shift and completion.
   All text lives in data.js.
   ============================================================= */
'use strict';
document.documentElement.classList.add('js');

/* ---------- Helpers ---------- */
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
/* The "pause animations" button (accessibility) counts like the system's reduced-motion setting. */
const reducedMotion = {
  get matches() { return motionQuery.matches || document.documentElement.classList.contains('is-calm'); }
};
const scrollBehavior = () => (reducedMotion.matches ? 'auto' : 'smooth');
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const talkDelay = () => (reducedMotion.matches ? 80 : 1100);
let uid = 0;

function createEl(tag, className = '', html = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (html) node.innerHTML = html;
  return node;
}

function bringIntoView(node, focusTarget = node, block = 'start') {
  if (!node) return;
  node.scrollIntoView({ behavior: scrollBehavior(), block });
  if (focusTarget) {
    if (!focusTarget.matches('button, a, input') && !focusTarget.hasAttribute('tabindex')) focusTarget.setAttribute('tabindex', '-1');
    focusTarget.focus({ preventScroll: true });
  }
}

/* Inside a chapter: move the page only if the new card is out of sight, and only as far as
   needed. A card that is already visible never makes the page jump. */
function keepInView(node, focusTarget = node) {
  if (!node) return;
  const top = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--topbar')) || 76) + 8;
  const bottom = window.innerHeight - 12;
  const r = node.getBoundingClientRect();
  let delta = 0;
  if (r.top < top || r.height > bottom - top) delta = r.top - top;
  else if (r.bottom > bottom) delta = r.bottom - bottom;
  if (Math.abs(delta) > 4) window.scrollBy({ top: delta, behavior: scrollBehavior() });
  if (focusTarget) {
    if (!focusTarget.matches('button, a, input') && !focusTarget.hasAttribute('tabindex')) focusTarget.setAttribute('tabindex', '-1');
    focusTarget.focus({ preventScroll: true });
  }
}

/* Single-line doodle icons for the big option keys. */
const ICONS = {
  send: '<path d="M8 33 56 10 44 54 32 39z"/><path d="M32 39 56 10"/>',
  check: '<path d="M12 20l5 5 9-10"/><path d="M33 20h18"/><path d="M12 42l5 5 9-10"/><path d="M33 42h18"/>',
  next: '<circle cx="28" cy="20" r="9"/><path d="M10 55c2-12 9-18 18-18s16 6 18 18"/><path d="M48 16l7 7-7 7"/>',
  speech: '<path d="M9.5 13.5h45v27H30.5l-10.5 10v-10H9.5z"/><path d="M18 23h28M18 31.5h18.5"/>',
  bell: '<path d="M13.5 46c0-10.5 8-18.5 18.5-18.5S50.5 35.5 50.5 46"/><path d="M8 46.5h48"/><path d="M32 27.5V21M27.5 20.5h9"/>',
  receipt: '<path d="M16 7.5h32.5v46l-4-3-4 3.2-4-3.2-4 3-4.2-3-4 3.2-4-3-4.3 3z"/><path d="M22.5 18h20M22.5 26.5h13.5M22.5 35h17"/>'
};
const icon = (name, cls) => `<svg class="${cls}" viewBox="0 0 64 64" aria-hidden="true" focusable="false">${ICONS[name] || ''}</svg>`;

/* =============================================================
   1. Illustrations: people, cups, props
   ============================================================= */
/* Characters: geometric blocks (circles + rounded rectangles) with a hard
   offset shadow, like the site's buttons. Faces are minimal on purpose. */
const GEO_S = 'stroke="#111" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"';

function geoHair(p) {
  const h = p.hairColor;
  const cap = `<path d="M56 92a44 44 0 0 1 88 0z" fill="${h}" ${GEO_S}/>`;
  switch (p.hair) {
    case 'bun': return `<circle cx="100" cy="40" r="16" fill="${h}" ${GEO_S}/><path d="M56 96a44 44 0 0 1 88 0z" fill="${h}" ${GEO_S}/>`;
    case 'curly': return [[62, 74], [74, 58], [92, 50], [110, 50], [128, 58], [140, 74]]
      .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="15" fill="${h}" ${GEO_S}/>`).join('') + cap;
    case 'cap': return `<path d="M56 90a44 44 0 0 1 88 0z" fill="${h}" ${GEO_S}/><path d="M140 82h26a6 6 0 0 1 0 12h-26z" fill="${h}" ${GEO_S}/><circle cx="100" cy="48" r="5" fill="#111"/>`;
    case 'wavy': return `<path d="M54 92a46 46 0 0 1 92 0v40h-14v-34H68v34H54z" fill="${h}" ${GEO_S}/>`;
    case 'pony': return `<path class="pony" d="M136 70c26 4 34 30 26 62-4 14-14 20-22 18 8-18 8-40-4-58z" fill="${h}" ${GEO_S}/>${cap}<rect x="134" y="66" width="14" height="10" rx="4" fill="#d7261e" ${GEO_S} transform="rotate(30 141 71)"/>`;
    default: return cap;
  }
}

/* Faces: oval eyes with a catchlight, brows for every mood and clear mouth
   shapes, so reactions read at a glance without becoming cartoonish. */
function geoMoods(skin) {
  const L = 'fill="none" stroke="#111" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"';
  const eye = (x, y, ry = 7, look = 0) => `<ellipse cx="${x + look}" cy="${y}" rx="5.4" ry="${ry}" fill="#111"/><circle cx="${x + look + 1.8}" cy="${y - 2.6}" r="1.8" fill="#fff"/>`;
  const eyes = (dy = 0, ry = 7, look = 0) => eye(84, 101 + dy, ry, look) + eye(116, 101 + dy, ry, look);
  const smile = (x1, x2, y, depth) => `<path d="M${x1} ${y}q${(x2 - x1) / 2} ${depth} ${x2 - x1} 0" ${L}/>`;
  return `
    <g class="mood mood--happy">
      <path d="M76 87q8-6 16-2M108 85q8-4 16 2" ${L}/>
      ${eyes(0, 6.5)}
      <path d="M86 116q14 16 28 0z" fill="#5b1d10" stroke="#111" stroke-width="4" stroke-linejoin="round"/><path d="M93 123q7 4 14 0" fill="none" stroke="#ff8a7a" stroke-width="4" stroke-linecap="round"/>
    </g>
    <g class="mood mood--neutral">
      <path d="M77 89h14M109 89h14" ${L}/>
      ${eyes()}
      ${smile(91, 109, 120, 4)}
    </g>
    <g class="mood mood--confused">
      <path d="M76 84l15 4M109 90q8-8 16-4" ${L}/>
      ${eyes(1, 7)}
      <path d="M89 123q5-5 10 0t11 0" ${L}/>
    </g>
    <g class="mood mood--thinking">
      <path d="M77 88q7-3 14 0M108 82q9-5 17 1" ${L}/>
      ${eyes(-2, 7, 3)}
      <ellipse cx="108" cy="121" rx="5" ry="4" fill="#5b1d10" stroke="#111" stroke-width="3.5"/>
    </g>
    <g class="mood mood--sad">
      <path d="M77 90l13-5M123 90l-13-5" ${L}/>
      ${eyes(2, 6)}
      <path d="M89 126q11-11 22 0" ${L}/>
    </g>
    <g class="mood mood--thinking p-hand"><circle cx="128" cy="140" r="15" fill="${skin}" stroke="#111" stroke-width="4"/><path d="M118 132q6-4 12 0" fill="none" stroke="#111" stroke-width="3" stroke-linecap="round"/></g>`;
}

function personSVG(key) {
  const p = PEOPLE[key];
  const apron = p.top === 'apron' ? `<path d="M72 168h56v52H72z" fill="${p.apronColor || '#5b2a12'}" ${GEO_S}/><path d="M80 168l-8-12M120 168l8-12" stroke="#111" stroke-width="4" stroke-linecap="round"/><circle cx="100" cy="190" r="9" fill="${p.apronColor ? '#d7261e' : '#ffd23f'}" ${GEO_S}/>` : '';
  const collar = p.top === 'shirt' ? '<path d="M84 156l16 14 16-14" fill="#fff" stroke="#111" stroke-width="4" stroke-linejoin="round"/>' : p.top === 'hoodie' ? '<path d="M78 158q22 22 44 0" fill="none" stroke="#111" stroke-width="4" stroke-linecap="round"/><path d="M92 170v14M108 170v14" stroke="#111" stroke-width="3.5" stroke-linecap="round"/>' : p.top === 'cardigan' ? '<path d="M100 158v62" stroke="#111" stroke-width="4"/><circle cx="106" cy="182" r="3" fill="#111"/><circle cx="106" cy="200" r="3" fill="#111"/>' : '';
  const badge = p.badge ? `<rect x="122" y="164" width="26" height="17" rx="3" fill="#fff" ${GEO_S}/><path d="M128 172h14" stroke="#d7261e" stroke-width="4" stroke-linecap="round"/>` : '';
  const headset = p.headset ? `<path d="M50 104a50 50 0 0 1 100 0" fill="none" stroke="#111" stroke-width="7" stroke-linecap="round"/><rect x="44" y="94" width="14" height="24" rx="6" fill="#d7261e" ${GEO_S}/><path d="M52 118q2 16 24 14" fill="none" stroke="#111" stroke-width="4" stroke-linecap="round"/><circle cx="78" cy="132" r="4.5" fill="#111"/>` : '';
  const beard = p.beard ? `<path d="M64 112a36 36 0 0 0 72 0z" fill="${p.hairColor}" ${GEO_S}/>` : '';
  const glasses = p.glasses ? `<g fill="rgba(255,255,255,.25)" ${GEO_S}><circle cx="84" cy="101" r="12"/><circle cx="116" cy="101" r="12"/></g><path d="M96 101h8" fill="none" ${GEO_S}/>` : '';
  const earrings = p.earrings ? `<circle cx="54" cy="116" r="5" fill="#ffd23f" ${GEO_S}/><circle cx="146" cy="116" r="5" fill="#ffd23f" ${GEO_S}/>` : '';
  return `
    <svg viewBox="0 0 200 226" aria-hidden="true" focusable="false">
      <g class="p-body">
        <rect x="46" y="160" width="116" height="66" rx="22" fill="#111"/>
        <rect x="40" y="154" width="116" height="66" rx="22" fill="${p.shirt}" ${GEO_S}/>
        <path d="M52 166q-4 26 0 50" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".25" fill="none"/>
        ${collar}${apron}${badge}
      </g>
      <g class="p-head">
        <circle cx="106" cy="106" r="46" fill="#111"/>
        <circle cx="100" cy="100" r="46" fill="${p.skin}" ${GEO_S}/>
        <path d="M66 88a38 38 0 0 1 22-26" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".3" fill="none"/>
        ${geoHair(p)}${beard}${earrings}
        <ellipse class="p-cheek" cx="70" cy="117" rx="8" ry="5" fill="#ff8a7a" opacity=".6"/><ellipse class="p-cheek" cx="130" cy="117" rx="8" ry="5" fill="#ff8a7a" opacity=".6"/>
        ${geoMoods(p.skin)}
        ${glasses}${headset}
      </g>
    </svg>`;
}

function mountPeople(root = document) {
  $$('[data-person]', root).forEach((figure) => {
    figure.innerHTML = `${personSVG(figure.dataset.person)}<span class="person__react" aria-hidden="true"></span>`;
  });
}

function setMood(figure, mood) {
  if (!figure) return;
  figure.dataset.mood = mood;
  figure.classList.remove('is-reacting');
  void figure.offsetWidth;
  figure.classList.add('is-reacting');
}

/* A layered clear cup (iced) or a paper cup (hot). */
/* Cups: drawn in perspective (elliptical rim and base), with a visible
   liquid surface, glass/paper shading, latte layering, translucent ice
   and soft shadows. Same 120×180 frame as before, so layouts stay put. */
const MILK_COLORS = { regular: '#fffaf0', oat: '#f3dcb0', almond: '#ecd2ac' };
const RIM_Y = 46;
const BASE_Y = 162;
const halfW = (y) => 38 - ((y - RIM_Y) / (BASE_Y - RIM_Y)) * 12; // glass tapers 38 → 26

function cupSVG({ kind = 'iced', ice = 0, milk = null, shots = 0, lid = false, tray = false, steam = false, empty = false, fresh = '' } = {}) {
  uid += 1;
  const id = `cup${uid}`;
  if (kind === 'hot') {
    return `<svg viewBox="0 0 120 180" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="${id}p" x1="0" x2="1"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#f7f2e8"/><stop offset="1" stop-color="#d9cfbd"/></linearGradient>
        <linearGradient id="${id}s" x1="0" x2="1"><stop offset="0" stop-color="#f04a40"/><stop offset=".6" stop-color="#d7261e"/><stop offset="1" stop-color="#9c160f"/></linearGradient>
        <linearGradient id="${id}l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#e2dccf"/></linearGradient>
      </defs>
      ${steam ? '<g class="steam" fill="none" stroke="#111" stroke-width="3.5" stroke-linecap="round" opacity=".55"><path d="M48 26c-6-8 6-12 0-20"/><path d="M60 24c-6-8 6-12 0-20"/><path d="M72 26c-6-8 6-12 0-20"/></g>' : ''}
      <ellipse cx="60" cy="166" rx="34" ry="6" fill="#111" opacity=".18"/>
      <path d="M24 52L34 158a26 5 0 0 0 52 0L96 52z" fill="url(#${id}p)" stroke="#111" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M28 88L31.5 124q28.5 6 57 0L92 88q-32 6-64 0z" fill="url(#${id}s)" stroke="#111" stroke-width="3"/>
      <path d="M36 98l2 18M46 100l1 18M56 101v18M66 101v18M76 100l-1 18M86 98l-2 18" stroke="#fff" stroke-width="1.5" opacity=".35"/>
      <text x="60" y="114" text-anchor="middle" font-family="Phudu, Impact, sans-serif" font-weight="900" font-size="12" fill="#ffd23f">POLY</text>
      <path d="M32 60l7 90" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/>
      <path d="M22 50q38-30 76 0z" fill="url(#${id}l)" stroke="#111" stroke-width="3.5" stroke-linejoin="round"/>
      <ellipse cx="60" cy="50" rx="40" ry="7" fill="url(#${id}l)" stroke="#111" stroke-width="3.5"/>
      <ellipse cx="72" cy="38" rx="6" ry="2.5" fill="#111"/>
    </svg>`;
  }
  const hasLiquid = shots > 0 || milk;
  const top = milk ? 62 : shots ? 140 - shots * 16 : 170;
  const surfW = halfW(top);
  const body = `M${60 - 38} ${RIM_Y}L${60 - 26} ${BASE_Y}a26 5 0 0 0 52 0L${60 + 38} ${RIM_Y}z`;
  const milkC = MILK_COLORS[milk] || '#f6e7c9';
  const liquidFill = milk ? `url(#${id}latte)` : `url(#${id}coffee)`;
  const surfFill = milk ? (shots ? '#c98a55' : milkC) : '#a8653a';
  const liquid = hasLiquid ? `
    <rect class="${fresh === 'milk' ? 'pour-fill pour-fill--slow' : fresh === 'shot' ? 'pour-fill' : ''}" x="10" y="${top}" width="100" height="${BASE_Y + 8 - top}" fill="${liquidFill}"/>
    <ellipse class="cup-surface ${fresh === 'milk' ? 'is-rippling' : ''}" cx="60" cy="${top}" rx="${surfW - 1}" ry="5.5" fill="${surfFill}"/>
    ${fresh === 'milk' ? `<ellipse class="cup-swirl" cx="60" cy="${top}" rx="${surfW * 0.55}" ry="2.6" fill="none" stroke="#fffaf0" stroke-width="2"/>` : ''}` : '';
  const spots = hasLiquid ? [[46, top - 4, -14], [68, top + 2, 12], [54, top + 24, 6]] : [[44, 140, -12], [66, 138, 10], [55, 120, 4]];
  const cubes = spots.slice(0, ice).map(([x, y, r], i) => `
    <g class="${fresh === 'ice' && i === ice - 1 ? 'ice-in' : ''}" transform="rotate(${r} ${x + 10} ${y + 10})">
      <rect x="${x}" y="${y}" width="21" height="20" rx="5" fill="rgba(235,248,255,.82)" stroke="#62a9c6" stroke-width="2.5"/>
      <path d="M${x + 4} ${y + 5}h8" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
    </g>`).join('');
  const drops = ice ? '<g fill="#fff" opacity=".75"><circle cx="34" cy="96" r="2"/><circle cx="38" cy="122" r="1.6"/><circle cx="84" cy="88" r="1.8"/><circle cx="80" cy="134" r="2.2"/><circle cx="40" cy="146" r="1.4"/></g>' : '';
  const lidHTML = lid ? `<g><path d="M70 0L62 70" stroke="#111" stroke-width="9" stroke-linecap="round"/><path d="M70 0L62 70" stroke="#d7261e" stroke-width="5" stroke-linecap="round"/><path d="M22 46Q60 18 98 46z" fill="rgba(255,255,255,.75)" stroke="#111" stroke-width="3.5"/><ellipse cx="60" cy="46" rx="40" ry="7" fill="#fff" stroke="#111" stroke-width="3.5"/></g>` : '';
  const trayHTML = tray ? `<g class="${fresh === 'tray' ? 'ice-in' : ''}"><ellipse cx="60" cy="171" rx="58" ry="10" fill="#7e4524" stroke="#111" stroke-width="3.5"/><ellipse cx="60" cy="167" rx="58" ry="10" fill="#c98a55" stroke="#111" stroke-width="3.5"/><ellipse cx="60" cy="167" rx="44" ry="6" fill="none" stroke="#a8653a" stroke-width="2.5"/></g>` : '';
  return `<svg viewBox="0 0 120 180" aria-hidden="true" focusable="false">
    <defs>
      <clipPath id="${id}c"><path d="${body}"/></clipPath>
      <linearGradient id="${id}g" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".22" stop-color="#fff" stop-opacity=".08"/><stop offset=".7" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#5f7d8a" stop-opacity=".28"/></linearGradient>
      <linearGradient id="${id}coffee" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a4a24"/><stop offset="1" stop-color="#3a1708"/></linearGradient>
      <linearGradient id="${id}latte" x1="0" y1="0" x2="0" y2="1">
        ${shots ? '<stop offset="0" stop-color="#7a3f1d"/><stop offset=".2" stop-color="#a8653a"/><stop offset=".42" stop-color="#d9b48a"/>' : `<stop offset="0" stop-color="${milkC}"/>`}
        <stop offset=".6" stop-color="${milkC}"/><stop offset="1" stop-color="#e6cfa6"/>
      </linearGradient>
    </defs>
    ${trayHTML}
    <ellipse cx="60" cy="${tray ? 165 : 168}" rx="32" ry="5" fill="#111" opacity=".2"/>
    <path d="${body}" fill="${empty ? 'rgba(230,244,250,.5)' : 'rgba(230,244,250,.35)'}"/>
    <g clip-path="url(#${id}c)">${liquid}${cubes}</g>
    <path d="${body}" fill="url(#${id}g)" stroke="#111" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M30 58l7 92" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".75"/>
    <path d="M88 60l-4 70" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".5"/>
    ${drops}
    <ellipse cx="60" cy="${BASE_Y}" rx="26" ry="5" fill="none" stroke="#fff" stroke-width="2" opacity=".6"/>
    <ellipse cx="60" cy="${RIM_Y}" rx="38" ry="7.5" fill="rgba(255,255,255,.25)" stroke="#111" stroke-width="3.5"/>
    <path d="M28 44q32-8 64 0" fill="none" stroke="#fff" stroke-width="2" opacity=".8"/>
    ${lidHTML}
  </svg>`;
}

const MUFFIN_SVG = (top) => `
  <svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">
    <path d="M12 34c-2-12 8-20 20-20s22 8 20 20z" fill="${top}" stroke="#111" stroke-width="3"/>
    <path d="M15 34l4 20h26l4-20z" fill="#fff1b8" stroke="#111" stroke-width="3" stroke-linejoin="round"/>
    <path d="M24 38l1.5 16M32 38v16M40 38l-1.5 16" stroke="#111" stroke-width="2.5"/>
  </svg>`;

/** Lights on: plays the opening choreography (also after a restart). */
function startHero() {
  const hero = $('#welcome');
  hero.classList.remove('is-live');
  void hero.offsetWidth;
  hero.classList.add('is-live');
  setTimeout(() => $('#welcome-title').classList.add('is-in'), reducedMotion.matches ? 0 : 700);
  setTimeout(printHeroTicket, reducedMotion.matches ? 0 : 900);
}

/* The hero receipt: printed line by line. Every detail gets a check;
   the allergy line first asks "Did you ask?" and then resolves. The order is
   its own (not one of the orders used later in the module). */
const HERO_TICKET = [
  ['משקה', 'קפוצ׳ינו'], ['גודל', 'גדול'], ['חם או קר', 'חם'], ['חלב', 'קוקוס'],
  ['שינויים', 'קינמון מעל'], ['כאן או לקחת', 'לשבת כאן'], ['אלרגיה', 'אין (נשאל)', true]
];

function renderHeroTicket() {
  const paper = $('#hero-ticket');
  if (!paper) return;
  // Every piece of the receipt is a "print line": it comes out of the printer in order.
  paper.innerHTML = `
    <div class="tp-line tp__head"><b dir="ltr">POLY</b><small>הזמנה ${UI.ltr('#0001')} · ${UI.ltr('08:00')}</small></div>
    <hr class="tp-line">
    ${HERO_TICKET.map(([k, v, ask]) => `<div class="tp-line tp__row${ask ? ' tp__row--ask' : ''}"><span class="k">${k}</span><span class="v">${ask ? '<em class="tp__q">שאלתם?</em>' : ''}<span class="tp__a">✓ ${v}</span></span></div>`).join('')}
    <hr class="tp-line">
    <p class="tp-line tp__total"><span>הכול מלא</span><span>${UI.ltr('7/7')}</span></p>
    <div class="tp-line barcode"></div>
    <span class="tp__stamp">בלי לנחש</span>`;
  paper.classList.remove('is-printing', 'is-done', 'is-cut', 'is-stamping', 'is-inked');
  const tp = paper.closest('.tp');
  $$('.tp__rubber, .tp__rubber-shadow', tp).forEach((el) => el.remove());
  tp.classList.remove('is-stamping');
  tp.insertAdjacentHTML('beforeend', `    <span class="tp__rubber-shadow"></span>
    <span class="tp__rubber">
      <svg viewBox="0 0 220 230" focusable="false">
        <defs>
          <radialGradient id="rs-knob" cx=".38" cy=".32" r=".7"><stop offset="0" stop-color="#e2a46a"/><stop offset=".6" stop-color="#a8653a"/><stop offset="1" stop-color="#6b3519"/></radialGradient>
          <linearGradient id="rs-wood" x1="0" x2="1"><stop offset="0" stop-color="#8a4a24"/><stop offset=".4" stop-color="#c98a55"/><stop offset="1" stop-color="#6b3519"/></linearGradient>
          <linearGradient id="rs-block" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c98a55"/><stop offset="1" stop-color="#7e4524"/></linearGradient>
        </defs>
        <circle cx="110" cy="40" r="34" fill="url(#rs-knob)" stroke="#111" stroke-width="4"/>
        <ellipse cx="98" cy="28" rx="10" ry="7" fill="#fff" opacity=".45"/>
        <path d="M94 70h32l6 62H88z" fill="url(#rs-wood)" stroke="#111" stroke-width="4" stroke-linejoin="round"/>
        <path d="M20 132h180l-8 44H28z" fill="url(#rs-block)" stroke="#111" stroke-width="4" stroke-linejoin="round"/>
        <path d="M30 140h160" stroke="#fff" stroke-width="3" opacity=".35"/>
        <rect x="70" y="146" width="80" height="18" rx="4" fill="#fffdf6" stroke="#111" stroke-width="2.5"/>
        <text x="110" y="160" text-anchor="middle" font-family="Phudu, Karantina, sans-serif" font-weight="900" font-size="13" fill="#1e4fd8">בלי לנחש</text>
        <path d="M24 176h172v18H24z" fill="#1e4fd8" stroke="#111" stroke-width="4" stroke-linejoin="round"/>
        <path d="M30 194h160" stroke="#0d2a80" stroke-width="5"/>
      </svg>
    </span>`);
}

/* A quiet thermal-printer sound, made in the browser: a short buzz per line,
   a small click at the cut. It only plays after the learner has dragged the
   sign (a user gesture), and fails silently anywhere it is not allowed. */
const printSound = {
  ctx: null,
  get() {
    try {
      if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return this.ctx.state === 'running' ? this.ctx : null;
    } catch { return null; }
  },
  noise(ctx, dur) {
    const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i += 1) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    return src;
  },
  line(dur = 0.16) {
    const ctx = this.get();
    if (!ctx || reducedMotion.matches) return;
    const t = ctx.currentTime;
    const src = this.noise(ctx, dur);
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass'; band.frequency.value = 3200; band.Q.value = 1.4;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.05, t + 0.01);
    gain.gain.setValueAtTime(0.05, t + dur - 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    // the stepper motor: a soft low hum under the hiss
    const motor = ctx.createOscillator();
    motor.type = 'square'; motor.frequency.value = 180;
    const mg = ctx.createGain();
    mg.gain.setValueAtTime(0.012, t); mg.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(band).connect(gain).connect(ctx.destination);
    motor.connect(mg).connect(ctx.destination);
    src.start(t); src.stop(t + dur); motor.start(t); motor.stop(t + dur);
  },
  thump() {
    const ctx = this.get();
    if (!ctx || reducedMotion.matches) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine'; osc.frequency.setValueAtTime(140, t); osc.frequency.exponentialRampToValueAtTime(55, t + 0.12);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.16, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    const src = this.noise(ctx, 0.06);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
    const ng = ctx.createGain(); ng.gain.setValueAtTime(0.08, t); ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    osc.connect(g).connect(ctx.destination);
    src.connect(lp).connect(ng).connect(ctx.destination);
    osc.start(t); osc.stop(t + 0.17); src.start(t); src.stop(t + 0.06);
  },
  /* A metal roller shutter: the unlock clunk, then slats rattling up (an
     amplitude-modulated metallic noise that follows the lift: a jerk, a short
     settle, then a long accelerating roll), with a low rumble underneath. */
  shutter() {
    const ctx = this.get();
    if (!ctx || reducedMotion.matches) return;
    const t = ctx.currentTime;
    const D = 3.3;
    // unlock clunk
    const k = ctx.createOscillator(); k.type = 'triangle';
    k.frequency.setValueAtTime(220, t); k.frequency.exponentialRampToValueAtTime(70, t + 0.12);
    const kg = ctx.createGain(); kg.gain.setValueAtTime(0.18, t); kg.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    k.connect(kg).connect(ctx.destination); k.start(t); k.stop(t + 0.2);
    // slats rattling
    const rattle = this.noise(ctx, D);
    const band = ctx.createBiquadFilter(); band.type = 'bandpass'; band.frequency.value = 1500; band.Q.value = 0.9;
    const amp = ctx.createGain(); amp.gain.value = 0;
    const lfo = ctx.createOscillator(); lfo.type = 'square';
    lfo.frequency.setValueAtTime(14, t + 0.05);
    lfo.frequency.linearRampToValueAtTime(18, t + 0.9);
    lfo.frequency.exponentialRampToValueAtTime(42, t + D);
    const lfoDepth = ctx.createGain(); lfoDepth.gain.value = 0.5;
    lfo.connect(lfoDepth).connect(amp.gain);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(0.09, t + 0.12);   // the first jerk
    env.gain.linearRampToValueAtTime(0.03, t + 0.42);        // short settle
    env.gain.linearRampToValueAtTime(0.1, t + 0.95);         // starts rolling
    env.gain.setValueAtTime(0.1, t + D - 0.9);
    env.gain.exponentialRampToValueAtTime(0.0001, t + D);    // gone overhead
    rattle.connect(band).connect(amp).connect(env).connect(ctx.destination);
    // low rumble of the roll
    const rumble = this.noise(ctx, D);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260;
    const rg = ctx.createGain();
    rg.gain.setValueAtTime(0.0001, t);
    rg.gain.exponentialRampToValueAtTime(0.12, t + 0.9);
    rg.gain.exponentialRampToValueAtTime(0.0001, t + D);
    rumble.connect(lp).connect(rg).connect(ctx.destination);
    rattle.start(t); rattle.stop(t + D); rumble.start(t); rumble.stop(t + D); lfo.start(t); lfo.stop(t + D);
  },
  cut() {
    const ctx = this.get();
    if (!ctx || reducedMotion.matches) return;
    const t = ctx.currentTime;
    const src = this.noise(ctx, 0.05);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass'; hp.frequency.value = 1800;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.09, t); gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    src.connect(hp).connect(gain).connect(ctx.destination);
    src.start(t); src.stop(t + 0.05);
  }
};

async function printHeroTicket() {
  const paper = $('#hero-ticket');
  if (!paper) return;
  const run = state.run;
  renderHeroTicket();
  const printer = paper.closest('.tp');
  const fast = reducedMotion.matches;
  const lines = $$('.tp-line', paper);
  await wait(fast ? 0 : 450);
  if (!isLive(run)) return;
  printer.classList.add('is-printing');
  for (const line of lines) {
    if (!isLive(run)) return;
    line.classList.add('is-printed');
    printSound.line(line.classList.contains('barcode') ? 0.3 : 0.16);
    if (line.classList.contains('tp__row--ask')) {
      printer.classList.remove('is-printing');
      await wait(fast ? 0 : 1100); // the printer waits for the answer
      if (!isLive(run)) return;
      printer.classList.add('is-printing');
      line.classList.add('is-answered');
      printSound.line(0.12);
    }
    await wait(fast ? 0 : (line.tagName === 'HR' ? 160 : 300));
  }
  if (!isLive(run)) return;
  // feed a little blank paper, then cut
  await wait(fast ? 0 : 250);
  printer.classList.remove('is-printing');
  printSound.cut();
  paper.classList.add('is-cut');
  await wait(fast ? 0 : 520);
  if (!isLive(run)) return;
  paper.classList.add('is-done', 'is-stamping');
  printer.classList.add('is-stamping');
  await wait(fast ? 0 : 860); // the moment the rubber touches the paper
  if (!isLive(run)) return;
  paper.classList.add('is-inked');
  printSound.thump();
}

function initHero() {
  renderHeroTicket();
  const hero = $('#welcome');
  if (!hero || hero.dataset.depth) return;
  hero.dataset.depth = '1';
  let frame = 0;
  hero.addEventListener('pointermove', (e) => {
    if (reducedMotion.matches || e.pointerType === 'touch') return;
    const mx = (e.clientX / window.innerWidth - 0.5) * 2;
    const my = (e.clientY / window.innerHeight - 0.5) * 2;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => { hero.style.setProperty('--mx', mx.toFixed(3)); hero.style.setProperty('--my', my.toFixed(3)); });
  });
  hero.addEventListener('pointerleave', () => { hero.style.setProperty('--mx', '0'); hero.style.setProperty('--my', '0'); });
}

/* Shutter sign: the learner turns the hanging sign over by DRAGGING it
   sideways (mouse or touch). The board rotates in 3D with the pointer,
   its faces shade as they turn away, it sways on its strings, and it
   springs back unless it was turned past halfway. Clicks do nothing.
   Keyboard users can turn it with the arrow keys. */
const sign = { drag: null, open: false, angle: 0 };

function setSignAngle(deg, { settle = false, sway = 0 } = {}) {
  const board = $('#shutter-open');
  const wrap = $('.open-sign');
  sign.angle = deg;
  board.classList.toggle('is-settling', settle);
  board.style.setProperty('--flip', `${deg.toFixed(1)}deg`);
  const turn = Math.abs(Math.sin((deg * Math.PI) / 180));
  const past = Math.abs(deg) > 90;
  board.style.setProperty('--shade-front', (past ? 1 : turn * 0.55).toFixed(3));
  board.style.setProperty('--shade-back', (past ? turn * 0.55 : 1).toFixed(3));
  wrap.style.setProperty('--sway', `${sway.toFixed(2)}deg`);
}

function completeSign(dir) {
  if (sign.open) return;
  sign.open = true;
  const board = $('#shutter-open');
  // Enter / Space never touch the board, so the idle "tease" wiggle would
  // still own the transform and hide the flip. Stop it, start from flat,
  // then turn, so every way in spins the same.
  if (!board.classList.contains('is-touched')) {
    board.classList.add('is-touched');
    setSignAngle(0);
    void board.offsetWidth;
  }
  setSignAngle(180 * dir, { settle: true });
  board.setAttribute('aria-checked', 'true');
  board.setAttribute('aria-label', UI.signAriaOpen);
  $('.open-sign').classList.add('is-open');
  setTimeout(openShutter, reducedMotion.matches ? 0 : 900);
}

function initSign() {
  const board = $('#shutter-open');
  if (!board || board.dataset.bound) return;
  board.dataset.bound = '1';
  board.setAttribute('aria-label', UI.signAria);
  setSignAngle(0);
  board.addEventListener('pointerdown', (e) => {
    if (sign.open || e.button) return;
    e.preventDefault();
    sign.drag = { x: e.clientX, last: e.clientX, id: e.pointerId, vx: 0 };
    sign.moved = 0;
    try { board.setPointerCapture(e.pointerId); } catch { /* released already */ }
    board.classList.add('is-grabbed', 'is-touched');
  });
  board.addEventListener('pointermove', (e) => {
    if (!sign.drag || e.pointerId !== sign.drag.id) return;
    const dx = e.clientX - sign.drag.x;
    sign.moved = Math.max(sign.moved, Math.abs(dx));
    sign.drag.vx = sign.drag.vx * 0.6 + (e.clientX - sign.drag.last) * 0.4;
    sign.drag.last = e.clientX;
    // Resistance: easy at first, heavier near the edge-on point, then it falls over.
    const raw = Math.max(-200, Math.min(200, dx * 0.95));
    setSignAngle(raw, { sway: Math.max(-7, Math.min(7, sign.drag.vx * 0.5)) });
  });
  const release = (e) => {
    if (!sign.drag || e.pointerId !== sign.drag.id) return;
    sign.drag = null;
    board.classList.remove('is-grabbed');
    if (Math.abs(sign.angle) > 90) completeSign(Math.sign(sign.angle));
    else setSignAngle(0, { settle: true });
  };
  board.addEventListener('pointerup', release);
  board.addEventListener('pointercancel', release);
  board.addEventListener('lostpointercapture', release);
  // Dragging is the playful way in; a plain tap, Enter or Space turns the sign too
  // (WCAG 2.1, 2.5.1: a drag gesture needs a single-pointer alternative).
  board.addEventListener('click', (e) => {
    e.preventDefault();
    if (sign.open || sign.moved > 6) { sign.moved = 0; return; }
    completeSign(1);
  });
  board.addEventListener('keydown', (e) => {
    if (sign.open || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    e.preventDefault();
    completeSign(e.key === 'ArrowLeft' ? -1 : 1);
  });
}

/* =============================================================
   2. State
   ============================================================= */
let state;
const QUIZ = SHIFT.steps;

function freshState() {
  return {
    run: Symbol('run'),
    unlocked: new Set(['welcome']),
    completed: new Set(),
    current: 'welcome',
    firstTry: new Map(),
    choices: new Map(),
    picked: null,
    storyIndex: -1,
    deck: { i: 0, busy: false },
    counter: { step: 0, receipt: { ...COUNTER.start }, fresh: new Set(), flash: new Set() },
    prep: { step: 0, cup: null, ice: 0, shots: 0, milk: null, milkAsked: false, serve: null, receipt: { ...BUILD.start }, fresh: new Set(), done: false, busy: false, coach: '', coachMood: 'happy', wrongItem: null },
    allergy: { step: 0, placed: null, written: false, told: false, feedback: null },
    rb: { playing: false, listened: false, audioRun: null, mode: null, slots: Array(READBACK.sequence.parts.length).fill(null), marks: [], solved: false, sent: false, feedback: null },
    shift: { started: false, step: 0, receipt: { ...SHIFT.start }, fresh: new Set(), checked: false, hints: new Set() },
    quizResults: QUIZ.map(() => null),
    finished: false
  };
}
const isLive = (run) => run === state.run;

function recordAttempt(id, correct) {
  if (!state.firstTry.has(id)) state.firstTry.set(id, correct);
}

/* =============================================================
   3. Stages, navigation & progress
   ============================================================= */
const stageIndex = (id) => STAGES.findIndex((stage) => stage.id === id);

function updateProgress() {
  const pct = Math.round((state.completed.size / STAGES.length) * 100);
  const index = Math.max(0, stageIndex(state.current));
  const bar = $('#progress-bar');
  $('#progress-fill').style.height = `${Math.max(pct, 6)}%`;
  $('#progress-pct').textContent = `${pct}%`;
  bar.setAttribute('aria-valuenow', String(pct));
  bar.setAttribute('aria-valuetext', UI.progressText(pct, STAGES[index].label));
  // The opening and the ending are not numbered chapters: chapters run 01..06 in between.
  const chapters = STAGES.length - 2;
  $('#progress-label').textContent = index === 0 ? STAGES[0].label
    : index === STAGES.length - 1 ? STAGES[index].label
    : `${UI.stop} ${UI.frac(String(index).padStart(2, '0'), String(chapters).padStart(2, '0'))}`;
}

/* The footer's drips take the color of the last chapter shown above it. */
function tintFooter() {
  const last = [...document.querySelectorAll('main > .stage')].filter((s) => !s.hidden).pop();
  if (last) document.querySelector('.site-footer').style.setProperty('--drip-c', getComputedStyle(last).backgroundColor);
}

function updateNav() {
  tintFooter();
  // The stations list and progress only appear after the opening screen.
  document.body.classList.toggle('is-intro', state.current === 'welcome');
  $$('.stage-link, [data-stage-link]').forEach((link) => {
    const id = link.dataset.stage || link.dataset.stageLink;
    const locked = !state.unlocked.has(id);
    link.classList.toggle('is-locked', locked);
    link.classList.toggle('is-done', state.completed.has(id));
    if (locked) {
      link.setAttribute('aria-disabled', 'true');
      link.setAttribute('tabindex', '-1');
    } else {
      link.removeAttribute('aria-disabled');
      link.removeAttribute('tabindex');
    }
    if (link.classList.contains('stage-link')) {
      if (id === state.current) link.setAttribute('aria-current', 'step');
      else link.removeAttribute('aria-current');
    }
  });
  updateProgress();
}

function unlockStage(id) {
  const section = document.getElementById(id);
  state.unlocked.add(id);
  section.hidden = false;
  section.classList.add('is-revealed');
  updateNav();
  onScroll();
}

function completeStage(id) {
  state.completed.add(id);
  updateNav();
}

function goToStage(nextId, fromId) {
  if (fromId) completeStage(fromId);
  unlockStage(nextId);
  if (nextId === 'done') completeStage('done');
  const section = document.getElementById(nextId);
  requestAnimationFrame(() => bringIntoView(section, $('h2', section)));
}

function markSectionReady(stageId) {
  const section = document.getElementById(stageId);
  const button = $('.stage-next .js-next', section);
  const hint = $('.next-hint', section);
  if (!button || !button.disabled) return;
  button.disabled = false;
  button.classList.add('is-ready');
  hint.textContent = UI.readyHint;
}

function observeStages() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        state.current = entry.target.id;
        updateNav();
      }
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  STAGES.forEach(({ id }) => observer.observe(document.getElementById(id)));
}

function setMenuOpen(open) {
  const toggle = $('#nav-toggle');
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? UI.menuHide : UI.menuShow);
  $('#stage-nav').classList.toggle('is-open', open);
}

/* =============================================================
   4. Scroll animations: reveal, parallax, pinned story
   ============================================================= */
let revealObserver;
function observeReveals(root = document) {
  if (!revealObserver) {
    revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: 0.18 });
  }
  $$('.reveal, .sign-title:not(#welcome-title), .sign-sub, .guide, .confirm', root).forEach((el) => {
    if (!el.classList.contains('is-in')) revealObserver.observe(el);
  });
}

let ticking = false;
function onScroll() {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    ticking = false;
    const y = window.scrollY;
    $$('[data-parallax]').forEach((el) => {
      el.style.setProperty('--py', String(Math.min(y, 900) * Number(el.dataset.parallax)));
    });
    updateStory();
  });
}

const storyPinned = () => window.innerWidth >= 860 && !reducedMotion.matches;
const storyCarousel = () => window.innerWidth < 860;

/* Mobile: which card is centred in the swipe row */
function storyIndexFromCarousel() {
  const list = $('#story-cards');
  const card = list && list.firstElementChild;
  if (!card) return 0;
  const step = card.getBoundingClientRect().width + (parseFloat(getComputedStyle(list).columnGap) || 0);
  return Math.min(FIELDS.length - 1, Math.max(0, Math.round(Math.abs(list.scrollLeft) / step)));
}

/* =============================================================
   5. Stage 02 · pinned receipt story, ask-vs-assume scene, deck
   ============================================================= */
function renderStory() {
  $('#fields-story').style.setProperty('--steps', FIELDS.length);
  $('#story-cards').innerHTML = FIELDS.map((f, i) => `
    <li class="story-card card ${f.key === 'allergy' ? 'story-card--alert' : ''}" data-index="${i}">
      <span class="story-card__label">${String(i + 1).padStart(2, '0')} · ${f.label}</span>
      <p class="story-card__ask">${f.ask}</p>
      <p class="story-card__why">${f.why}</p>
    </li>`).join('');
  $('#story-count').innerHTML = '<span id="story-n"></span><span class="story__bar"><i></i></span>';
  // The scroll cue lives on the progress line, next to "Detail 1/8"
  const cue = $('#story-cue');
  if (cue) $('#story-count').append(cue);
  // Mobile: swiping the cards moves the receipt along
  const list = $('#story-cards');
  if (!list.dataset.bound) {
    list.dataset.bound = '1';
    list.addEventListener('scroll', () => updateStory(), { passive: true });
  }
  $('#story-rail').innerHTML = FIELDS.map((f, i) => `<li data-index="${i}">${f.label}</li>`).join('');
  state.storyIndex = -1;
  updateStory(true);
}

function storyReceipt(lit) {
  const lines = FIELDS.map((f, i) => ({ key: f.key, label: f.label, text: f.sample, open: i > lit, lit: i === lit }));
  const open = FIELDS.length - 1 - lit;
  return receiptHTML({ no: '0001', time: '08:00', customer: 'דוגמה', lines, status: open ? UI.statusOpen(open) : UI.statusReady });
}

function updateStory(force = false) {
  const story = $('#fields-story');
  if (!story || story.closest('[hidden]')) return;
  let index;
  let p;
  if (storyPinned()) {
    const rect = story.getBoundingClientRect();
    const span = rect.height - window.innerHeight;
    p = Math.min(1, Math.max(0, -rect.top / (span || 1)));
    index = Math.min(FIELDS.length - 1, Math.floor(p * FIELDS.length));
  } else if (storyCarousel()) {
    index = storyIndexFromCarousel();
    p = (index + 1) / FIELDS.length;
  } else {
    const cards = $$('.story-card', story);
    cards.forEach((card) => card.removeAttribute('aria-hidden'));
    const mid = window.innerHeight / 2;
    let best = 0;
    let bestDist = Infinity;
    cards.forEach((card, i) => {
      const r = card.getBoundingClientRect();
      const dist = Math.abs(r.top + r.height / 2 - mid);
      if (dist < bestDist) { bestDist = dist; best = i; }
    });
    index = best;
    p = (index + 1) / FIELDS.length;
  }
  const cueText = $('.story__cue-text', story);
  if (cueText) cueText.textContent = storyPinned() ? UI.storyCueScroll : UI.storyCueSwipe;
  const bar = $('.story__bar i', story);
  if (bar) bar.style.width = `${p * 100}%`;
  // The scroll cue fades out once the last detail is on screen
  $('#story-cue')?.classList.toggle('is-done', index === FIELDS.length - 1);
  if (!force && index === state.storyIndex) return;
  state.storyIndex = index;
  $$('.story-card', story).forEach((card) => {
    const i = Number(card.dataset.index);
    card.classList.toggle('is-active', i === index);
    card.classList.toggle('is-past', i < index);
  });
  $('#story-n').textContent = UI.storyCount(index + 1, FIELDS.length);
  $$('#story-rail li').forEach((li) => {
    const i = Number(li.dataset.index);
    li.classList.toggle('is-active', i === index);
    li.classList.toggle('is-done', i < index);
  });
  renderInto($('#story-receipt'), storyReceipt(index));
}

/* Ask vs. assume: play one of two takes. */
function resetAskScene() {
  $$('[data-take]').forEach((b) => b.setAttribute('aria-pressed', 'false'));
  ['#scene-barista', '#scene-customer', '#scene-stamp'].forEach((sel) => { $(sel).textContent = ''; });
  $('#scene-cup').innerHTML = '';
  $('#scene-order').textContent = `${UI.sceneOrder} "${ASSUME_SCENE.order}"`;
  $('#scene-instruction').textContent = UI.sceneTry;
  setMood($('.ask-scene__barista'), 'neutral');
  setMood($('.ask-scene__customer'), 'neutral');
}

function playTake(button) {
  const take = ASSUME_SCENE[button.dataset.take];
  const run = state.run;
  $$('[data-take]').forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
  // Replace the nodes so the staged animations replay on every take.
  ['#scene-barista', '#scene-customer', '#scene-stamp'].forEach((sel) => { const el = $(sel); el.replaceWith(el.cloneNode(false)); });
  const b = $('#scene-barista');
  const c = $('#scene-customer');
  const s = $('#scene-stamp');
  b.textContent = take.think || take.say;
  b.classList.toggle('is-think', Boolean(take.think));
  c.textContent = take.reply;
  s.textContent = take.stamp;
  s.className = `ask-scene__stamp ${take.mood === 'happy' ? 'is-good' : 'is-bad'}`;
  $('#scene-cup').innerHTML = cupSVG({ kind: 'hot', steam: take === ASSUME_SCENE.ask });
  setMood($('.ask-scene__barista'), take.think ? 'thinking' : 'happy');
  setMood($('.ask-scene__customer'), 'neutral');
  setTimeout(() => { if (isLive(run)) setMood($('.ask-scene__customer'), take.mood); }, reducedMotion.matches ? 0 : 1100);
}

/* Deck: real order cards on a pile. Grab the top card and throw it toward a
   tray (or use the buttons). A right answer flips the card to show why, then
   it flies into its tray and lands on a small pile. The cards underneath
   never move, so the layout stays still. */
const DECK_TILT = [-2.5, 1.8, -1.2, 2.6, -0.6];
const DECK_STRIP = ['var(--red)', 'var(--cobalt)', 'var(--yellow)', 'var(--sky)', 'var(--coffee)'];
function renderDeck() {
  const total = SORT_ITEMS.length;
  $('#deck-instruction').textContent = UI.deckCoach;
  const cards = SORT_ITEMS.map((item, k) => {
    const quoted = /^["״]/.test(item.text.trim());
    return `<div class="deck__card" data-card="${k}" style="--tilt:${DECK_TILT[k % DECK_TILT.length]}deg;--strip:${DECK_STRIP[k % DECK_STRIP.length]};z-index:${total - k}" ${k ? 'aria-hidden="true"' : ''}>
      <div class="deck__flip">
        <div class="deck__face deck__face--front">
          ${quoted ? '<span class="deck__quote" aria-hidden="true">“</span>' : ''}
          <p class="deck__text">${item.text}</p>
          <span class="deck__hint deck__hint--ask" aria-hidden="true">${UI.deckAsk}</span>
          <span class="deck__hint deck__hint--assume" aria-hidden="true">${UI.deckAssume}</span>
          <span class="deck__grab" aria-hidden="true"><i></i>גררו לצד, או בחרו למטה<i></i></span>
        </div>
        <div class="deck__face deck__face--back" aria-hidden="true"><b class="deck__verdict"></b><p class="deck__why"></p></div>
      </div>
    </div>`;
  }).join('');
  $('#deck').innerHTML = `
    <div class="deck__table">
      <div class="deck__bin deck__bin--ask" aria-hidden="true"><span class="deck__bin-label">${UI.deckAsk}</span><div class="deck__pile"></div><b data-bin="ask">0</b></div>
      <div class="deck__stack">${cards}<p class="deck__done" hidden>${UI.deckDone}</p></div>
      <div class="deck__bin deck__bin--assume" aria-hidden="true"><span class="deck__bin-label">${UI.deckAssume}</span><div class="deck__pile"></div><b data-bin="assume">0</b></div>
    </div>
    <div class="deck__actions" role="group" aria-label="${UI.deckAsk} / ${UI.deckAssume}">
      <button class="pill pill--milk pill--big deck__btn deck__btn--ask" type="button" data-deck="ask"><span aria-hidden="true">→</span> ${UI.deckAsk}</button>
      <button class="pill pill--milk pill--big deck__btn deck__btn--assume" type="button" data-deck="assume">${UI.deckAssume} <span aria-hidden="true">←</span></button>
    </div>
    <div class="deck__status">
      <p class="deck__count" aria-live="polite">${UI.deckProgress(0, total)}</p>
      <p class="deck__feedback" aria-live="polite"></p>
    </div>`;
  bindDeckSwipe();
}

/* Swipe: in RTL the "Question" tray is on the right, "Guess" on the left. */
function bindDeckSwipe() {
  const deck = $('#deck');
  if (deck.dataset.swipe) return;
  deck.dataset.swipe = '1';
  let drag = null;
  deck.addEventListener('pointerdown', (e) => {
    const card = e.target.closest('.deck__card');
    if (!card || state.deck.busy || Number(card.dataset.card) !== state.deck.i || e.button) return;
    drag = { card, x: e.clientX, y: e.clientY, id: e.pointerId, dx: 0 };
    try { card.setPointerCapture(e.pointerId); } catch { /* released */ }
    card.classList.add('is-grabbed');
  });
  deck.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    drag.dx = e.clientX - drag.x;
    const dy = (e.clientY - drag.y) * 0.25;
    drag.card.style.transform = `translate(${drag.dx}px, ${dy}px) rotate(${drag.dx * 0.06}deg)`;
    drag.card.style.setProperty('--ask', Math.max(0, Math.min(1, drag.dx / 110)).toFixed(2));
    drag.card.style.setProperty('--assume', Math.max(0, Math.min(1, -drag.dx / 110)).toFixed(2));
    deck.classList.toggle('is-toward-ask', drag.dx > 50);
    deck.classList.toggle('is-toward-assume', drag.dx < -50);
  });
  const release = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const { card, dx } = drag;
    drag = null;
    card.classList.remove('is-grabbed');
    deck.classList.remove('is-toward-ask', 'is-toward-assume');
    card.style.transform = '';
    card.style.removeProperty('--ask');
    card.style.removeProperty('--assume');
    if (Math.abs(dx) > 110) handleDeck({ dataset: { deck: dx > 0 ? 'ask' : 'assume' } });
  };
  deck.addEventListener('pointerup', release);
  deck.addEventListener('pointercancel', release);
}

function handleDeck(button) {
  if (state.deck.busy) return;
  const i = state.deck.i;
  const item = SORT_ITEMS[i];
  if (!item) return;
  const answer = button.dataset.deck;
  const correct = answer === item.answer;
  const top = $(`.deck__card[data-card="${i}"]`);
  const feedback = $('.deck__feedback');
  recordAttempt(`sort-${i}`, correct);
  if (!correct) {
    top.classList.remove('is-shaking', 'is-wrong');
    void top.offsetWidth;
    top.classList.add('is-shaking', 'is-wrong');
    feedback.className = 'deck__feedback is-wrong';
    feedback.textContent = `✕ ${item.wrong}`;
    return;
  }
  state.deck.busy = true;
  top.classList.remove('is-wrong');
  feedback.className = 'deck__feedback';
  feedback.textContent = '';
  // flip to the back: the verdict and the reason
  $('.deck__verdict', top).textContent = `✓ ${answer === 'ask' ? UI.deckAsk : UI.deckAssume}`;
  $('.deck__why', top).textContent = item.right;
  top.classList.add('is-flipped', `is-${answer}`);
  const run = state.run;
  const fast = reducedMotion.matches;
  setTimeout(() => {
    if (!isLive(run)) return;
    top.classList.add(answer === 'ask' ? 'fly-ask' : 'fly-assume');
    setTimeout(() => {
      if (!isLive(run)) return;
      top.hidden = true;
      const bin = $(`[data-bin="${answer}"]`);
      bin.textContent = String(Number(bin.textContent) + 1);
      const pile = $('.deck__pile', bin.parentElement);
      pile.insertAdjacentHTML('beforeend', `<i style="--r:${(Math.random() * 16 - 8).toFixed(1)}deg;--y:${pile.children.length * -5}px;--c:${DECK_STRIP[i % DECK_STRIP.length]}"></i>`);
      bin.parentElement.classList.remove('is-bump');
      void bin.offsetWidth;
      bin.parentElement.classList.add('is-bump');
      state.deck.i += 1;
      state.deck.busy = false;
      $('.deck__count').textContent = UI.deckProgress(state.deck.i, SORT_ITEMS.length);
      const next = $(`.deck__card[data-card="${state.deck.i}"]`);
      if (next) {
        next.removeAttribute('aria-hidden');
        next.classList.add('is-top');
        $('[data-deck="ask"]').focus({ preventScroll: true });
      } else {
        $('.deck__done').hidden = false;
        $$('[data-deck]').forEach((b) => { b.disabled = true; });
        celebrate($('#deck'));
        markSectionReady('ticket');
      }
    }, fast ? 0 : 520);
  }, fast ? 0 : 1500);
}
/* =============================================================
   6. Receipts (real POS slips)
   ============================================================= */
function lineValue(entry) {
  if (entry == null) return { text: null, open: true };
  if (typeof entry === 'string') return { text: entry, open: false };
  return { text: entry.text, open: Boolean(entry.open), alert: Boolean(entry.alert) };
}

/** lines: [{key,label,text,open,alert,mod,lit}] · interactive rows, drop zones, stamp, fresh/flash highlights */
function receiptHTML({ no, time, customer, lines, status, interactive, zones, stamp, fresh = new Set(), flash = new Set(), told }) {
  const allergyLine = lines.find((l) => l.key === 'allergy');
  const band = allergyLine && allergyLine.alert && !interactive
    ? `<p class="receipt__allergy">${UI.allergyBand(allergyLine.text)}${told ? `<small>✓ ${UI.prepTold}</small>` : ''}</p>` : '';
  const rows = lines.filter((l) => !(l.alert && !interactive)).map((l) => {
    const cls = ['receipt__line', l.open && 'is-open', l.mod && 'is-mod', fresh.has(l.key) && 'is-fresh', flash.has(l.key) && 'is-flash', l.lit && 'is-lit', interactive?.classes?.[l.key]].filter(Boolean).join(' ');
    const value = l.open ? '________' : l.text;
    const customTag = interactive?.tags?.[l.key];
    const tagHTML = customTag !== undefined ? `<span class="receipt__tag">${customTag}</span>` : (l.open ? `<span class="receipt__open">${UI.open}</span>` : '');
    if (interactive) {
      const pressed = interactive.pressed ? interactive.pressed.has(l.key) : false;
      return `<button class="${cls}" type="button" ${interactive.attr}="${l.key}" data-link="${l.key}" aria-pressed="${pressed}" ${interactive.disabled ? 'disabled' : ''}>
        <span class="k">${l.label}</span><span class="v">${value}</span>${tagHTML}</button>`;
    }
    return `<div class="${cls}" data-row="${l.key}"><span class="k">${l.label}</span><span class="v">${value}</span>${tagHTML}</div>`;
  }).join('');
  const openCount = lines.filter((l) => l.open).length;
  const statusText = status || (openCount ? UI.statusOpen(openCount) : UI.statusReady);
  return `
    <div class="receipt">
      <div class="receipt__shop"><span dir="ltr">${UI.shopName}</span><small>${UI.shopSub}</small></div>
      <p class="receipt__meta"><span>${UI.order} ${UI.ltr(`#${no}`)}</span><span>${UI.ltr(time)}</span></p>
      <p class="receipt__meta"><span>${UI.customerLabel}: ${customer}</span></p>
      ${band}${zones ? zones.top : ''}
      <hr class="receipt__rule">
      <div class="receipt__lines">${rows}</div>
      ${zones ? zones.bottom : ''}
      <hr class="receipt__rule">
      <p class="receipt__status ${!openCount && !status ? 'is-ready' : ''}" aria-live="polite"><span>${statusText}</span><span>${UI.ltr(`${lines.length - openCount}/${lines.length}`)}</span></p>
      <div class="barcode" aria-hidden="true"></div>
      ${stamp ? `<span class="receipt__stamp" aria-hidden="true">${stamp}</span>` : ''}
    </div>`;
}

function renderInto(host, html) {
  if (!host) return;
  host.classList.add('receipt-wrap');
  host.innerHTML = html;
}

/** Turn an order map {key: value} into receipt lines with RECEIPT_ROWS labels. */
function orderLines(map, keys) {
  return keys.map((key) => {
    const row = RECEIPT_ROWS.find((r) => r.key === key);
    const v = lineValue(map[key]);
    return { key, label: row.label, text: v.text, open: v.open, alert: v.alert, mod: key === 'mods' && !v.open };
  });
}

/* =============================================================
   7. Conversation helpers (chat log + character moods)
   ============================================================= */
const CUSTOMERS = ['dana', 'omer', 'maya', 'guest', 'noam', 'shira'];
function createMessage(who, text) {
  const kind = CUSTOMERS.includes(who) ? 'customer' : who;
  const message = createEl('div', `msg msg--${kind}`);
  message.innerHTML = `<span class="msg__who">${UI.who[who]}</span><p class="msg__text">${text}</p>`;
  return message;
}

function addMessage(chat, who, text) {
  const message = createMessage(who, text);
  chat.append(message);
  chat.scrollTo({ top: chat.scrollHeight, behavior: scrollBehavior() });
  return message;
}

/** Customers and the prep team "type" before they speak. Resolves false after a restart. */
async function say(chat, who, text, run = state.run) {
  if (!isLive(run)) return false;
  if (who !== 'you' && who !== 'note') {
    const typing = createEl('div', `msg msg--${CUSTOMERS.includes(who) ? 'customer' : who} msg--typing`,
      `<span class="msg__who">${UI.who[who]}</span><span class="typing"><i></i><i></i><i></i></span>`);
    typing.setAttribute('aria-hidden', 'true');
    chat.append(typing);
    chat.scrollTo({ top: chat.scrollHeight, behavior: scrollBehavior() });
    await wait(talkDelay());
    typing.remove();
  } else {
    await wait(reducedMotion.matches ? 0 : 200);
  }
  if (!isLive(run)) return false;
  addMessage(chat, who, text);
  return true;
}

/** A card that holds one practice decision (reply options or big keys). */
function renderChoice(host, { id, meta, prompt, options, variant = 'replies', figure, chat, who, onCorrect, onWrong }) {
  const card = createEl('div', `task-card choice choice--${variant}`);
  card.id = id;
  card.setAttribute('role', 'group');
  card.setAttribute('aria-labelledby', `${id}-prompt`);
  const buttons = options.map((opt, i) => (variant === 'keys'
    ? `<button class="reply reply--key" type="button" data-choice="${id}" data-option="${i}">${icon(opt.icon, 'reply__icon')}<span class="reply__text">${opt.text}</span><span class="opt__badge"></span></button>`
    : `<button class="reply" type="button" data-choice="${id}" data-option="${i}"><span class="reply__key" aria-hidden="true">${i + 1}</span><span class="reply__text">${opt.text}</span><span class="opt__badge"></span></button>`)).join('');
  card.innerHTML = `
    ${meta ? `<p class="task-card__meta">${meta}</p>` : ''}
    <p class="task-card__prompt" id="${id}-prompt" tabindex="-1">${prompt}</p>
    <div class="choice__list">${buttons}</div>
    <div class="feedback" aria-live="polite"></div>`;
  host.replaceChildren(card);
  state.choices.set(id, { options, figure, chat, who, onCorrect, onWrong });
  return card;
}

function showFeedback(box, kind, html) {
  box.className = `feedback feedback--${kind}`;
  box.innerHTML = `<p class="feedback__title">${UI.feedbackTitles[kind]}</p><div class="feedback__body">${html}</div>`;
}

function setBadge(button, text) {
  const badge = $('.opt__badge', button);
  if (badge) badge.textContent = text;
}

function handleReply(button) {
  const card = button.closest('.choice');
  const cfg = state.choices.get(card.id);
  if (!cfg || card.classList.contains('is-answered')) return;
  const option = cfg.options[Number(button.dataset.option)];
  const feedback = $('.feedback', card);
  recordAttempt(card.id, Boolean(option.correct));

  if (!option.correct) {
    button.classList.remove('is-shaking');
    void button.offsetWidth;
    button.classList.add('is-wrong', 'is-shaking');
    button.disabled = true;
    showFeedback(feedback, 'wrong', `<p>${option.feedback}</p><p><b>${UI.tryAgain}</b></p>`);
    setMood(cfg.figure, 'confused');
    if (option.reaction && cfg.chat) say(cfg.chat, cfg.who, option.reaction);
    if (option.note && cfg.chat) addMessage(cfg.chat, 'note', option.note);
    if (option.boss && cfg.chat) say(cfg.chat, 'boss', option.boss);
    if (cfg.onWrong) cfg.onWrong(option);
    return;
  }
  button.classList.add('is-correct');
  setBadge(button, UI.nice);
  card.classList.add('is-answered');
  $$('.reply', card).forEach((b) => { b.disabled = true; });
  showFeedback(feedback, 'correct', `<p>${option.feedback}</p>`);
  setMood(cfg.figure, 'happy');
  cfg.onCorrect(option, card);
}

function celebrate(anchor) {
  if (!anchor || reducedMotion.matches) return;
  const burst = createEl('span', 'burst');
  burst.setAttribute('aria-hidden', 'true');
  const colors = ['var(--red)', 'var(--yellow)', 'var(--cobalt)', 'var(--sky)', 'var(--milk)'];
  for (let i = 0; i < 18; i += 1) {
    const piece = document.createElement('i');
    piece.style.setProperty('--a', `${(360 / 18) * i + Math.random() * 10}deg`);
    piece.style.setProperty('--d', `${60 + Math.random() * 70}px`);
    piece.style.setProperty('--c', colors[i % colors.length]);
    burst.append(piece);
  }
  anchor.append(burst);
  setTimeout(() => burst.remove(), 1200);
}

/* =============================================================
   8. Stage 03 · Dana at the counter
   ============================================================= */
const counterEls = () => ({ chat: $('#counter-cafe .cafe__chat'), figure: $('#counter-cafe .cafe__person'), task: $('#counter-task'), receipt: $('[data-receipt="counter"]') });

function renderCounterReceipt() {
  const c = state.counter;
  const keys = ['item', 'size', 'temp', 'milk', 'mods', 'food', 'service', 'allergy'].filter((k) => k !== 'food' || c.receipt.food);
  renderInto(counterEls().receipt, receiptHTML({ ...COUNTER.receipt, lines: orderLines(c.receipt, keys), fresh: c.fresh, flash: c.flash }));
  c.fresh = new Set();
  c.flash = new Set();
}

function updateCounterReceipt(changes) {
  Object.assign(state.counter.receipt, changes);
  state.counter.fresh = new Set(Object.keys(changes));
  renderCounterReceipt();
}

function setQueue(count) {
  const queue = $('#counter-queue');
  $('.queue__dots', queue).innerHTML = Array.from({ length: count }, (_, i) => `<i class="${i >= COUNTER.queueStart ? 'is-new' : ''}"></i>`).join('');
  $('.queue__n', queue).textContent = UI.waiting(count);
  queue.classList.toggle('is-busy', count > COUNTER.queueStart);
}

function startCounter() {
  const { chat, figure, task } = counterEls();
  chat.innerHTML = '';
  task.innerHTML = '';
  $('#counter-next').innerHTML = '';
  setMood(figure, 'happy');
  setQueue(COUNTER.queueStart);
  $('#pastry-case').classList.remove('is-shown');
  $('#pastry-case').innerHTML = `<div class="case-glass">${MUFFIN_SVG('var(--cobalt)')}${MUFFIN_SVG('var(--yellow)')}</div>`;
  renderCounterReceipt();
  runCounterStep(0, true);
}

/** Lines appear one by one at a reading pace (longer lines stay longer);
   Dana "talks" while her line is typed. The learner acts only on questions. */
const readPause = (text) => (reducedMotion.matches ? 0 : Math.min(2600, 900 + text.length * 32));
async function sayPaced(lines, run, gateFirst = false) {
  const els = counterEls();
  for (let i = 0; i < (lines || []).length; i += 1) {
    if (i > 0 || gateFirst) {
      await wait(readPause(lines[i - 1]?.text || ''));
      if (!isLive(run)) return false;
    }
    const line = lines[i];
    if (line.who === 'dana') els.figure.classList.add('is-talking');
    const ok = await say(els.chat, line.who, line.text, run);
    els.figure.classList.remove('is-talking');
    if (!ok) return false;
  }
  return true;
}

async function runCounterStep(index, instant = false) {
  const run = state.run;
  const step = COUNTER.steps[index];
  const els = counterEls();
  state.counter.step = index;
  if (step.scene === 'pastry') $('#pastry-case').classList.add('is-shown');
  if (step.rush) { setQueue(COUNTER.queueRush); setMood(els.figure, 'thinking'); }
  if (instant) (step.before || []).forEach((l) => addMessage(els.chat, l.who, l.text));
  else if (!await sayPaced(step.before, run, true)) return;

  const meta = `${UI.question} ${UI.frac(index + 1, COUNTER.steps.length)}`;
  const card = renderChoice(els.task, {
    id: step.id, meta, prompt: step.prompt, options: step.options,
    variant: step.type === 'keys' ? 'keys' : 'replies',
    figure: els.figure, chat: els.chat, who: 'dana',
    onWrong: (opt) => { if (opt.effect === 'flash-allergy') { state.counter.flash = new Set(['allergy']); renderCounterReceipt(); } },
    onCorrect: () => finishCounterStep(index)
  });
  if (!instant) keepInView(card, $('.task-card__prompt', card));
}

async function finishCounterStep(index) {
  const run = state.run;
  const step = COUNTER.steps[index];
  const els = counterEls();
  if (!await sayPaced(step.after, run)) return;
  if (step.receipt) updateCounterReceipt(step.receipt);
  if (index < COUNTER.steps.length - 1) {
    if (isLive(run)) runCounterStep(index + 1);
  } else {
    setMood(els.figure, 'happy');
    celebrate($('.cafe__side'));
    markSectionReady('counter');
  }
}

/* =============================================================
   9. Stage 04 · prep station: a real bar. Cups on the shelf, an
   espresso machine with a live coffee stream, an ice bin and milk
   cartons. Rotem coaches in a speech bubble; Omer reacts in his.
   Everything is dragged to the cup under the machine (or tapped,
   then the cup is tapped). Wrong drops bounce back to their place.
   ============================================================= */
const prepEls = () => ({ station: $('#prep-station'), chat: $('#prep .prep__chat'), figure: $('#prep .prep__customer .person'), receipt: $('[data-receipt="build"]') });
const PREP_KEYS = ['item', 'size', 'temp', 'milk', 'mods', 'service'];
const CUP_SIZE = { small: 9, medium: 11, large: 13 }; // in cqw (scene width %)
const MILK_LABEL = { regular: '#ffffff', oat: '#f2d7a8', almond: '#e7c79e' };

function renderPrepReceipt() {
  const p = state.prep;
  renderInto(prepEls().receipt, receiptHTML({ ...BUILD.receipt, lines: orderLines(p.receipt, PREP_KEYS), fresh: p.fresh, stamp: p.done ? UI.doneTitle : '' }));
  p.fresh = new Set();
}

function updatePrepReceipt(changes) {
  Object.assign(state.prep.receipt, changes);
  state.prep.fresh = new Set(Object.keys(changes));
  renderPrepReceipt();
}

function startPrep() {
  const { chat, figure } = prepEls();
  chat.innerHTML = '';
  setMood(figure, 'happy');
  addMessage(chat, 'omer', BUILD.line);
  renderPrepReceipt();
  renderStation();
}

/* The espresso machine, drawn once per render. The cavity in the middle is where the cup stands. */
function machineSVG(brewing) {
  return `<svg viewBox="0 0 300 322" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="mc-steel" x1="0" x2="1"><stop offset="0" stop-color="#e9eceb"/><stop offset=".45" stop-color="#c5cbc7"/><stop offset="1" stop-color="#8a9590"/></linearGradient>
      <linearGradient id="mc-cave" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4b524f"/><stop offset="1" stop-color="#7d8783"/></linearGradient>
    </defs>
    <g fill="#fff" stroke="#111" stroke-width="3"><path d="M40 4h26l-3 16H43z"/><path d="M74 4h26l-3 16H77z"/><path d="M108 4h26l-3 16h-20z"/></g>
    <rect x="6" y="18" width="288" height="128" rx="16" fill="url(#mc-steel)" stroke="#111" stroke-width="4"/>
    <rect x="26" y="38" width="176" height="62" rx="10" fill="#d7261e" stroke="#111" stroke-width="4"/>
    <text x="150" y="80" text-anchor="middle" font-family="Phudu, Impact, sans-serif" font-weight="900" font-size="30" fill="#ffd23f" stroke="#111" stroke-width="1.2">POLY</text>
    <circle cx="246" cy="70" r="28" fill="#fffdf6" stroke="#111" stroke-width="4"/>
    <path d="M226 78a22 22 0 0 1 40 0" fill="none" stroke="#d7261e" stroke-width="4" stroke-dasharray="3 5"/>
    <g class="st-needle ${brewing ? 'is-brewing' : ''}" style="transform-origin:246px 70px"><path d="M246 70l-14-12" stroke="#111" stroke-width="4" stroke-linecap="round"/></g>
    <circle cx="246" cy="70" r="5" fill="#111"/>
    <rect x="6" y="146" width="48" height="172" fill="url(#mc-steel)" stroke="#111" stroke-width="4"/>
    <rect x="246" y="146" width="48" height="172" fill="url(#mc-steel)" stroke="#111" stroke-width="4"/>
    <rect x="54" y="146" width="192" height="150" fill="url(#mc-cave)" stroke="#111" stroke-width="4"/>
    <path d="M60 152h180" stroke="#fff" stroke-width="3" opacity=".25"/>
    <rect x="112" y="146" width="76" height="24" rx="6" fill="#2a2f2d" stroke="#111" stroke-width="4"/>
    <rect x="24" y="152" width="96" height="14" rx="7" fill="#111"/>
    <rect x="140" y="168" width="20" height="10" rx="3" fill="#2a2f2d" stroke="#111" stroke-width="3"/>
    <rect x="44" y="294" width="212" height="22" rx="5" fill="#8a9590" stroke="#111" stroke-width="4"/>
    <path d="M58 300v10M74 300v10M90 300v10M106 300v10M122 300v10M138 300v10M154 300v10M170 300v10M186 300v10M202 300v10M218 300v10M234 300v10" stroke="#111" stroke-width="3"/>
    <path d="M262 160c10 20 10 60 0 90" fill="none" stroke="#111" stroke-width="6" stroke-linecap="round"/>
    <path d="M262 160c10 20 10 60 0 90" fill="none" stroke="#e9eceb" stroke-width="2.5" stroke-linecap="round"/>
  </svg>`;
}

function stationCup(fresh = '') {
  const p = state.prep;
  if (!p.cup) return '';
  return `<div class="st-cup ${fresh === 'cup' ? 'is-landed' : ''} ${fresh === 'ice' ? 'is-clink' : ''}" style="--cupw:${CUP_SIZE[p.cup]}cqw">${cupSVG({ ice: p.ice, shots: p.shots, milk: p.milk, tray: p.serve === 'tray', fresh })}</div>`;
}

/* Milk pour: a steel pitcher comes in above the cup and tilts around its
   spout, so the stream always starts at the spout and ends in the cup. */
function pourHTML(milk) {
  const c = MILK_LABEL[milk] || '#fffaf0';
  return `<div class="st-pour" style="--milk:${c}" aria-hidden="true">
    <div class="st-pour__stream"><i></i></div>
    <svg class="st-pitcher" viewBox="0 0 110 110" focusable="false">
      <defs><linearGradient id="pitcher-steel" x1="0" x2="1"><stop offset="0" stop-color="#f4f6f5"/><stop offset=".35" stop-color="#cfd5d2"/><stop offset=".6" stop-color="#eef1f0"/><stop offset="1" stop-color="#7d8783"/></linearGradient></defs>
      <path d="M86 34q24 2 20 30q-2 22-20 24" fill="none" stroke="#111" stroke-width="9" stroke-linecap="round"/>
      <path d="M86 34q24 2 20 30q-2 22-20 24" fill="none" stroke="#c5cbc7" stroke-width="4" stroke-linecap="round"/>
      <path d="M6 14q10-6 20 2l56-4q6 0 6 6l4 76q1 14-14 14H34q-15 0-14-14l4-62q0-10-18-18z" fill="url(#pitcher-steel)" stroke="#111" stroke-width="4" stroke-linejoin="round"/>
      <ellipse cx="54" cy="17" rx="28" ry="4" fill="var(--milk)" stroke="#111" stroke-width="2.5"/>
      <path d="M36 30l-3 66" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>
    </svg>
  </div>`;
}

/** Put the spout tip right above the cup's liquid surface (measured, so it fits any size). */
function placePour(host) {
  const scene = $('.station__scene', host);
  const cup = $('.st-cup svg', host);
  const pour = $('.st-pour', host);
  if (!scene || !cup || !pour) return;
  const s = scene.getBoundingClientRect();
  const c = cup.getBoundingClientRect();
  const k = c.width / 120;
  const x = c.left - s.left + 64 * k;
  const surface = c.top - s.top + 64 * k;
  const len = 96 * k;
  pour.style.left = `${x}px`;
  pour.style.top = `${surface - len}px`;
  pour.style.setProperty('--len', `${len}px`);
  pour.style.setProperty('--pw', `${Math.max(64, 100 * k)}px`);
}

const milkCartonSVG = (color, label) => `<svg viewBox="0 0 70 104" aria-hidden="true" focusable="false">
  <path d="M12 26h46v74H12z" fill="${color}" stroke="#111" stroke-width="3.5" stroke-linejoin="round"/>
  <path d="M12 26l8-16h30l8 16z" fill="${color}" stroke="#111" stroke-width="3.5" stroke-linejoin="round"/>
  <rect x="26" y="2" width="18" height="10" rx="2" fill="#d7261e" stroke="#111" stroke-width="3"/>
  <rect x="18" y="46" width="34" height="30" rx="4" fill="#1e4fd8" stroke="#111" stroke-width="3"/>
  <path d="M24 58h22M24 66h14" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
  <path d="M16 30v64" stroke="#fff" stroke-width="4" opacity=".6"/>
  <title>${label}</title></svg>`;

function propsFor(stepId) {
  const p = state.prep;
  const step = BUILD.steps.find((s) => s.id === stepId);
  const picked = (v) => (state.picked?.ctx === 'prep' && state.picked.value === v ? 'is-picked' : '');
  const wrong = (v) => (p.wrongItem === v ? 'is-wrong' : '');
  if (stepId === 'cup') {
    return `<div class="st-row st-row--shelf">${step.options.map((opt) => `
      <button class="prop ${picked(`cup:${opt.id}`)} ${wrong(`cup:${opt.id}`)}" type="button" data-dnd-item="cup:${opt.id}" aria-label="${UI.cupAria(opt.label)}" style="--pw:${CUP_SIZE[opt.id] * 0.8}cqw">
        <span class="prop__art">${cupSVG({ empty: true })}</span><span class="prop__label">${opt.label}</span>
      </button>`).join('')}</div>`;
  }
  if (stepId === 'ice') {
    const cubes = Array.from({ length: step.need }, (_, i) => `
      <button class="prop prop--cube ${i < p.ice ? 'is-used' : ''} ${picked(`ice:${i}`)}" type="button" data-dnd-item="ice:${i}" aria-label="${UI.iceAria(i + 1)}" style="--i:${i}">
        <svg viewBox="0 0 40 40" aria-hidden="true"><rect x="4" y="4" width="32" height="32" rx="7" fill="rgba(255,255,255,.92)" stroke="#111" stroke-width="3.5"/><path d="M11 12h9" stroke="#62a9c6" stroke-width="4" stroke-linecap="round"/><path d="M28 26v4" stroke="#62a9c6" stroke-width="3" stroke-linecap="round"/></svg>
      </button>`).join('');
    return `<div class="st-icebin" aria-hidden="true"><svg viewBox="0 0 160 80" preserveAspectRatio="none"><path d="M6 10h148l-10 64H16z" fill="#62a9c6" stroke="#111" stroke-width="4" stroke-linejoin="round"/><path d="M14 18h132" stroke="#fff" stroke-width="3" opacity=".6"/><g fill="#fff" stroke="#111" stroke-width="2.5"><rect x="24" y="6" width="22" height="20" rx="4" transform="rotate(-10 35 16)"/><rect x="54" y="2" width="22" height="20" rx="4" transform="rotate(8 65 12)"/><rect x="88" y="5" width="22" height="20" rx="4" transform="rotate(-4 99 15)"/><rect x="116" y="8" width="22" height="20" rx="4" transform="rotate(12 127 18)"/></g></svg><span class="prop__label">${UI.ice}</span></div>
      <div class="st-row st-row--cubes">${cubes}</div>`;
  }
  if (stepId === 'milk') {
    return `<div class="st-row st-row--shelf">${step.options.map((opt) => `
      <button class="prop prop--carton ${picked(`milk:${opt.id}`)} ${wrong(`milk:${opt.id}`)}" type="button" data-dnd-item="milk:${opt.id}" aria-label="${opt.label}">
        <span class="prop__art">${milkCartonSVG(MILK_LABEL[opt.id], opt.label)}</span><span class="prop__label">${opt.label}</span>
      </button>`).join('')}</div>`;
  }
  if (stepId === 'serve') {
    return `<div class="st-row st-row--counter">
      <button class="prop prop--tray ${picked('serve:tray')} ${wrong('serve:tray')}" type="button" data-dnd-item="serve:tray"><span class="prop__art"><svg viewBox="0 0 120 40" aria-hidden="true"><ellipse cx="60" cy="24" rx="54" ry="13" fill="#7e4524" stroke="#111" stroke-width="3.5"/><ellipse cx="60" cy="20" rx="54" ry="13" fill="#a8653a" stroke="#111" stroke-width="3.5"/><ellipse cx="60" cy="20" rx="40" ry="8" fill="none" stroke="#7e4524" stroke-width="3"/></svg></span><span class="prop__label">${step.options[0].label}</span></button>
      <button class="prop prop--lid ${picked('serve:lid')} ${wrong('serve:lid')}" type="button" data-dnd-item="serve:lid"><span class="prop__art"><svg viewBox="0 0 90 80" aria-hidden="true"><path d="M52 4L45 66" stroke="#111" stroke-width="10" stroke-linecap="round"/><path d="M52 4L45 66" stroke="#d7261e" stroke-width="5" stroke-linecap="round"/><path d="M8 54Q45 22 82 54Z" fill="rgba(255,255,255,.85)" stroke="#111" stroke-width="3.5"/><rect x="4" y="52" width="82" height="9" rx="4" fill="#fff" stroke="#111" stroke-width="3.5"/></svg></span><span class="prop__label">${step.options[1].label}</span></button>
    </div>`;
  }
  return '';
}

function renderStation(fresh = '') {
  const p = state.prep;
  const host = prepEls().station;
  const total = BUILD.steps.length;
  const step = p.done ? null : BUILD.steps[p.step];
  const dots = BUILD.steps.map((s, i) => `<i class="${i < p.step || p.done ? 'is-done' : i === p.step ? 'is-now' : ''}"></i>`).join('');
  const coach = p.done ? BUILD.done : (p.coach || step.coach);
  const askBtn = step && step.ask && !p.milkAsked ? `<button class="pill pill--cobalt station__ask" type="button" data-ask-milk>${UI.ask(step.ask)}</button>` : '';
  const zoneStep = step && step.id !== 'shot';
  const brewing = fresh === 'shot';
  const zoneLabel = p.cup ? '' : `<span>${UI.dropCup}</span>`;
  host.innerHTML = `
    <div class="station__coach">
      <figure class="person station__boss" data-person="boss" data-mood="${p.coachMood || 'happy'}" aria-hidden="true"></figure>
      <div class="bubble station__say" aria-live="polite"><span class="guide__who">${UI.who.boss}</span><span class="station__title" tabindex="-1">${coach}</span></div>
    </div>
    <div class="station__bar">
      <span class="station__step">${UI.buildStep(p.done ? total : p.step + 1, total)}</span>
      <span class="station__dots" aria-hidden="true">${dots}</span>
      ${askBtn}
    </div>
    <div class="station__scene" data-step="${step ? step.id : 'done'}" aria-label="${UI.stationAria}">
      <div class="st-wall" aria-hidden="true"></div>
      <div class="st-lamp" aria-hidden="true"><i></i></div>
      <div class="st-shelf" aria-hidden="true"></div>
      <div class="st-counter" aria-hidden="true"></div>
      <div class="st-machine" aria-hidden="true">${machineSVG(brewing)}</div>
      <button class="st-shot ${brewing ? 'is-pressed' : ''}" type="button" data-shot ${step && step.id === 'shot' && !p.busy ? '' : 'disabled'} aria-label="${UI.pressShot}, ${UI.frac(p.shots, 2)}">
        <span class="st-shot__btn"></span><span class="prop__label">${UI.pressShot} ${UI.frac(p.shots, 2)}</span>
      </button>
      ${brewing ? '<div class="st-stream" aria-hidden="true"></div>' : ''}
      <div class="st-cupshadow ${p.cup ? 'is-on' : ''}" aria-hidden="true"></div>
      ${stationCup(fresh)}
      ${fresh === 'milk' ? pourHTML(p.milk) : ''}
      <div class="st-zone ${p.cup ? 'has-cup' : ''}" ${zoneStep ? 'data-dnd-zone="mat" role="button" tabindex="0"' : ''} aria-label="${UI.stationAria}">${zoneLabel}</div>
      <div class="st-props">${step ? propsFor(step.id) : ''}</div>
      ${p.done ? `<p class="st-done" tabindex="-1">${UI.doneTitle}</p>` : ''}
    </div>`;
  mountPeople(host);
  if (fresh === 'milk') placePour(host);
  const placing = state.picked?.ctx === 'prep';
  host.classList.toggle('is-placing', placing);
  p.wrongItem = null;
}

function setCoach(text, mood = 'happy') {
  state.prep.coach = text;
  state.prep.coachMood = mood;
}

function advancePrep(fresh, delay = 900) {
  const run = state.run;
  const p = state.prep;
  p.busy = true;
  p.coachMood = 'happy';
  renderStation(fresh);
  setTimeout(() => {
    if (!isLive(run)) return;
    p.step += 1;
    p.busy = false;
    p.coach = '';
    if (p.step >= BUILD.steps.length) {
      p.done = true;
      renderPrepReceipt();
      renderStation();
      setMood(prepEls().figure, 'happy');
      say(prepEls().chat, 'omer', BUILD.thanks);
      celebrate($('#prep-station .station__scene'));
      markSectionReady('build');
      return;
    }
    renderStation();
    $('.station__title').focus({ preventScroll: true });
  }, reducedMotion.matches ? 0 : delay);
}

/* Something went wrong: Omer says so, Rotem looks concerned, the item shakes. */
function prepOops(value, text, coach) {
  const p = state.prep;
  const { chat, figure } = prepEls();
  setMood(figure, 'confused');
  say(chat, 'omer', text);
  setCoach(coach || p.coach || '', 'thinking');
  p.wrongItem = value;
  renderStation();
}

/* Drop on the cup / machine. Returns false when the item should bounce back. */
function placePrep(value, zone) {
  const p = state.prep;
  state.picked = null;
  const step = BUILD.steps[p.step];
  const [kind, id] = value.split(':');
  if (zone !== 'mat' || p.busy || p.done || kind !== step.id) { renderStation(); return false; }
  if (kind === 'cup') {
    const ok = id === step.answer;
    recordAttempt('prep-cup', ok);
    if (!ok) { prepOops(value, step.oops); return false; }
    p.cup = id;
    setMood(prepEls().figure, 'happy');
    updatePrepReceipt(step.receipt);
    advancePrep('cup');
    return true;
  }
  if (kind === 'ice') {
    p.ice += 1;
    if (p.ice >= step.need) {
      recordAttempt('prep-ice', true);
      updatePrepReceipt(step.receipt);
      advancePrep('ice', 700);
    } else {
      renderStation('ice');
    }
    return true;
  }
  if (kind === 'milk') {
    if (!p.milkAsked) {
      recordAttempt('prep-milk', false);
      prepOops(value, step.guess, step.guessCoach);
      return false;
    }
    const ok = id === step.answer;
    recordAttempt('prep-milk', ok);
    if (!ok) { prepOops(value, step.oops); return false; }
    p.milk = id;
    setMood(prepEls().figure, 'happy');
    updatePrepReceipt(step.receipt);
    advancePrep('milk', 2400);
    return true;
  }
  if (kind === 'serve') {
    const ok = id === step.answer;
    recordAttempt('prep-serve', ok);
    if (!ok) { prepOops(value, step.oops); return false; }
    p.serve = id;
    setMood(prepEls().figure, 'happy');
    updatePrepReceipt(step.receipt);
    advancePrep('tray');
    return true;
  }
  renderStation();
  return false;
}

function pressShot() {
  const p = state.prep;
  const step = BUILD.steps[p.step];
  if (!step || step.id !== 'shot' || p.busy) return;
  const run = state.run;
  p.shots += 1;
  if (p.shots >= step.need) {
    recordAttempt('prep-shot', true);
    updatePrepReceipt(step.receipt);
    advancePrep('shot', 1500);
    return;
  }
  p.busy = true;
  renderStation('shot');
  setTimeout(() => {
    if (!isLive(run)) return;
    p.busy = false;
    renderStation();
    $('[data-shot]').focus({ preventScroll: true });
  }, reducedMotion.matches ? 0 : 1300);
}

async function askMilk(button) {
  const run = state.run;
  const p = state.prep;
  const step = BUILD.steps[p.step];
  button.disabled = true;
  const { chat, figure } = prepEls();
  // The learner asked: bring Omer's chat into view so they see the milk he wants
  keepInView($('.prep__customer'), null);
  if (!await say(chat, 'you', step.ask, run)) return;
  if (!await say(chat, 'omer', step.reply, run)) return;
  p.milkAsked = true;
  setCoach(step.afterAsk, 'happy');
  setMood(figure, 'happy');
  renderStation();
  $('[data-dnd-item^="milk:"]').focus({ preventScroll: true });
}

/* =============================================================
   10. Stage 05 · allergies (Maya)
   ============================================================= */
const allergyEls = () => ({ chat: $('.allergy-play__chat'), figure: $('.allergy-play .person'), task: $('#allergy-task'), receipt: $('[data-receipt="allergy"]') });
const ALLERGY_KEYS = ['item', 'size', 'temp', 'food', 'service', 'allergy'];

const BEANS = '<span class="beans" aria-hidden="true"><i style="--d:0;--r:-28deg"></i><i style="--d:1;--r:10deg"></i><i style="--d:2;--r:36deg"></i></span>';

function renderPrinciples() {
  $('#principles').innerHTML = ALLERGY.principles.map((p, i) => `
    <li class="principle reveal">${BEANS}<span class="principle__k">${i + 1}</span><h3>${p.title}</h3><p>${p.text}</p></li>`).join('');
  $('#allergy-note').textContent = ALLERGY.note;
}

function labelCard(card, { asSpan = false, extra = '' } = {}) {
  if (asSpan) return `<span class="label-card label-card--${card.style} ${extra}">${card.text}</span>`;
  const picked = state.picked?.ctx === 'allergy' && state.picked.value === card.id;
  return `<button class="label-card label-card--${card.style} ${picked ? 'is-picked' : ''} ${extra}" type="button" data-dnd-item="${card.id}" aria-pressed="${picked}">${card.text}</button>`;
}

function renderAllergyReceipt() {
  const a = state.allergy;
  const map = { ...ALLERGY.order, allergy: a.written ? { text: 'בוטנים', alert: true } : { text: '', open: true } };
  const lines = orderLines(map, ALLERGY_KEYS);
  let zones = null;
  if (a.step === 2 && !a.written) {
    const zoneHTML = (z) => {
      const card = a.placed && a.placed.zone === z.id ? ALLERGY.write.cards.find((c) => c.id === a.placed.card) : null;
      return `<div class="drop-zone ${card ? 'is-filled' : ''}" data-dnd-zone="${z.id}" role="button" tabindex="0" aria-label="${z.label}${card ? `: ${card.text}` : `, ${UI.empty}`}">
        ${card ? labelCard(card, { asSpan: true, extra: 'is-wrong' }) : `<span>${z.label}</span><small>${z.hint} · ${UI.dropHere}</small>`}</div>`;
    };
    zones = { top: zoneHTML(ALLERGY.write.zones[0]), bottom: zoneHTML(ALLERGY.write.zones[1]) };
    lines.splice(lines.findIndex((l) => l.key === 'allergy'), 1);
  }
  const host = allergyEls().receipt;
  renderInto(host, receiptHTML({ ...ALLERGY.receipt, lines, zones, told: a.told, stamp: a.told ? UI.statusSent : '' }));
  host.classList.toggle('is-flagged', a.written);
}

function startAllergy() {
  const { chat, figure, task } = allergyEls();
  chat.innerHTML = '';
  task.innerHTML = '';
  setMood(figure, 'happy');
  addMessage(chat, 'maya', ALLERGY.ask.line);
  renderAllergyReceipt();
  renderChoice(task, {
    id: ALLERGY.ask.id, meta: `${UI.stepWord} ${UI.frac(1, 3)}`, prompt: ALLERGY.ask.prompt, options: ALLERGY.ask.options,
    figure, chat, who: 'maya',
    onCorrect: async () => {
      const run = state.run;
      if (!await say(chat, 'you', ALLERGY.ask.you, run)) return;
      setMood(figure, 'thinking');
      if (!await say(chat, 'maya', ALLERGY.ask.reply, run)) return;
      setMood(figure, 'neutral');
      state.allergy.step = 2;
      renderAllergyReceipt();
      renderAllergyWrite();
      keepInView($('#allergy-write'), $('#allergy-write .task-card__prompt'));
    }
  });
}

function renderAllergyWrite() {
  const a = state.allergy;
  const card = createEl('div', 'task-card');
  card.id = 'allergy-write';
  card.innerHTML = `
    <p class="task-card__meta">${UI.stepWord} ${UI.frac(2, 3)}</p>
    <p class="task-card__prompt" tabindex="-1">${ALLERGY.write.prompt}</p>
    <p class="instruction instruction--small">${ALLERGY.write.hint}</p>
    <div class="labels" aria-label="${UI.labels}">${ALLERGY.write.cards.map((c) => labelCard(c)).join('')}</div>
    <div class="feedback" aria-live="polite"></div>`;
  allergyEls().task.replaceChildren(card);
  if (a.feedback) showFeedback($('.feedback', card), a.feedback.kind, a.feedback.html);
  $('.allergy-play').classList.toggle('is-placing', state.picked?.ctx === 'allergy');
}

function renderAllergyDnd() {
  renderAllergyReceipt();
  if (!state.allergy.written) renderAllergyWrite();
}

function placeAllergy(cardId, zoneId) {
  const a = state.allergy;
  state.picked = null;
  if (a.written || zoneId === 'tray') { renderAllergyDnd(); return; }
  const ok = cardId === ALLERGY.write.answer.card && zoneId === ALLERGY.write.answer.zone;
  recordAttempt('allergy-write', ok);
  const fb = ALLERGY.write.feedback;
  if (!ok) {
    a.placed = { card: cardId, zone: zoneId };
    a.feedback = { kind: 'wrong', html: `<p>${fb[`${cardId}:${zoneId}`] || fb[cardId]}</p><p><b>${UI.tryNote}</b></p>` };
    setMood(allergyEls().figure, 'confused');
    renderAllergyDnd();
    return;
  }
  Object.assign(a, { placed: null, written: true, step: 3, feedback: null });
  const run = state.run;
  const { task, chat, figure } = allergyEls();
  setMood(figure, 'happy');
  renderAllergyReceipt();
  $('.allergy-play').classList.remove('is-placing');
  celebrate($('[data-receipt="allergy"]'));
  const card = renderChoice(task, {
    id: ALLERGY.tell.id, meta: `${UI.stepWord} ${UI.frac(3, 3)}`, prompt: ALLERGY.tell.prompt, options: ALLERGY.tell.options,
    variant: 'keys', figure, chat, who: 'maya',
    onCorrect: async () => {
      if (!await say(chat, 'you', ALLERGY.tell.handoff, run)) return;
      if (!await say(chat, 'prep', ALLERGY.tell.prepReply, run)) return;
      state.allergy.told = true;
      renderAllergyReceipt();
      celebrate($('[data-receipt="allergy"]'));
      if (!await say(chat, 'maya', ALLERGY.tell.thanks, run)) return;
      setMood(figure, 'happy');
      markSectionReady('allergy');
    }
  });
  card.insertAdjacentHTML('afterbegin', `<p class="small"><b>✓ ${fb.success}</b></p>`);
  keepInView(card, $('.task-card__prompt', card));
}

/* =============================================================
   11. Stage 06 · read-back
   a) Listen: the conversation plays from recorded audio files
      (audio/rb-*.wav, a male voice for the barista and a female
      voice for Shira), with the bubbles in sync. If a file cannot
      play, the browser's speech engine (speechSynthesis) reads the
      line; without a Hebrew voice, it plays as timed captions.
   b) Build it: drag the parts of a read-back into the right order,
      then play your own read-back.
   ============================================================= */
const voice = { list: [], ready: false };

function loadVoices() {
  if (!('speechSynthesis' in window)) return;
  const all = window.speechSynthesis.getVoices();
  voice.list = all.filter((v) => /^(he|iw)([-_]|$)/i.test(v.lang));
  voice.ready = true;
}

function hasHebrewVoice() {
  if (!voice.ready) loadVoices();
  return voice.list.length > 0;
}

/* Browser-voice fallback (used only if the recorded files are missing).
   A voice is used only when its gender matches the character, so a woman
   never speaks with a man's voice; otherwise that line shows as a caption. */
const FEMALE_VOICE = /hila|carmit|female|woman|google|אישה/i;
const MALE_VOICE = /asaf|avri|\bmale\b|man\b|גבר/i;
function voiceFor(who) {
  const gender = (VOICES[who] || VOICES.you).gender;
  const list = voice.list;
  const v = gender === 'female'
    ? list.find((x) => FEMALE_VOICE.test(x.name) && !/\bmale\b/i.test(x.name))
    : list.find((x) => MALE_VOICE.test(x.name) && !/female/i.test(x.name));
  return v ? { v, pitch: 1, rate: 1 } : null;
}

let currentAudio = null;
let currentFinish = null; // resolves the line that is playing when it is paused
function playFile(file, run, startAt = 0) {
  return new Promise((resolve) => {
    const audio = new Audio(file);
    currentAudio = audio;
    let done = false;
    const finish = (ok) => {
      if (done) return; done = true;
      if (currentAudio === audio) currentAudio = null;
      if (currentFinish === finish) currentFinish = null;
      resolve(ok);
    };
    currentFinish = finish;
    audio.addEventListener('ended', () => finish(isLive(run) ? 'played' : false));
    audio.addEventListener('error', () => finish('missing'));
    const start = () => {
      if (startAt) { try { audio.currentTime = startAt; } catch (e) { /* play from the start */ } }
      audio.play().catch(() => finish('missing'));
    };
    // Resuming mid-line: wait until the length is known, then jump to where it was paused
    if (startAt) audio.addEventListener('loadedmetadata', start, { once: true });
    else start();
  });
}

/** Speak one line: the recorded file first, then a same-gender browser voice, else a timed caption. */
async function speakLine(text, who, run, file, startAt = 0) {
  if (!isLive(run)) return false;
  if (file) {
    const r = await playFile(file, run, startAt);
    if (r === 'played') { state.rb.mode = 'recorded'; return true; }
    if (r === false) return false;
  }
  const fallbackMs = Math.max(1600, text.length * 75);
  const pick = 'speechSynthesis' in window && hasHebrewVoice() ? voiceFor(who) : null;
  if (!pick) {
    state.rb.mode = 'captions';
    await wait(reducedMotion.matches ? 600 : fallbackMs);
    return isLive(run);
  }
  state.rb.mode = state.rb.mode === 'recorded' ? 'recorded' : 'browser';
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(text);
    u.voice = pick.v;
    u.lang = pick.v.lang;
    u.pitch = pick.pitch;
    u.rate = pick.rate;
    let done = false;
    const finish = () => { if (done) return; done = true; clearTimeout(timer); resolve(isLive(run)); };
    const timer = setTimeout(finish, fallbackMs + 4000);
    u.onend = finish;
    u.onerror = finish;
    window.speechSynthesis.speak(u);
  });
}

function stopSpeech() {
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  if (currentAudio) { currentAudio.pause(); currentAudio = null; }
  if (currentFinish) currentFinish(false);
}

function renderListen() {
  const a = READBACK.audio;
  const dots = a.lines.map((_, i) => `<i data-line="${i}"></i>`).join('');
  $('#listen').innerHTML = `
    <div class="listen__head">
      <p class="tag tag--milk">🎧 ${a.title}</p>
    </div>
    <div class="listen__stage">
      <div class="listen__deco" aria-hidden="true"><span class="listen__window"></span><span class="listen__neon" dir="ltr">POLY</span><span class="listen__lamp"></span><span class="listen__lamp listen__lamp--b"></span><span class="listen__machine"></span></div>
      <div class="listen__side listen__side--you">
        <div class="bubble listen__bubble" data-say="you" aria-hidden="true"></div>
        <figure class="person" data-person="you" data-mood="happy" aria-hidden="true"></figure>
        <span class="listen__name">${UI.who.you}</span>
      </div>
      <div class="listen__side listen__side--shira">
        <div class="bubble bubble--end listen__bubble" data-say="shira" aria-hidden="true"></div>
        <figure class="person" data-person="shira" data-mood="happy" aria-hidden="true"></figure>
        <span class="listen__name">${UI.who.shira}</span>
      </div>
      <div class="listen__counter" aria-hidden="true"><span class="listen__cup listen__cup--a"></span></div>
    </div>
    <div class="listen__controls">
      <button class="play" type="button" id="listen-play" aria-pressed="false">
        <span class="play__icon" aria-hidden="true"></span><span class="play__text">${UI.play}</span>
      </button>
      <div class="listen__track" aria-hidden="true">${dots}</div>
    </div>
    <ol class="listen__script visually-hidden" aria-live="polite" id="listen-script"></ol>
    <p class="listen__lesson" id="listen-lesson" hidden><span class="guide__who">${UI.who.boss}</span>${a.lesson}</p>`;
  mountPeople($('#listen'));
  $('.listen__cup--a').innerHTML = cupSVG({ kind: 'hot', steam: true });
  $('#readback-tips').innerHTML = READBACK.tips.map((t) => `<li class="reveal">${BEANS}<span>${t.k}</span><b>${t.title}</b>${t.text}</li>`).join('');
}

function setPlayButton(mode) {
  const btn = $('#listen-play');
  if (!btn) return;
  btn.dataset.mode = mode;
  btn.setAttribute('aria-pressed', String(mode === 'playing'));
  $('.play__text', btn).textContent = mode === 'playing' ? UI.stopAudio : mode === 'again' ? UI.replay : mode === 'paused' ? UI.resumeAudio : UI.play;
}

async function playConversation() {
  const rb = state.rb;
  if (rb.playing) { // Pause: remember the line and the moment inside it
    rb.playing = false;
    rb.resume = { line: rb.lineNow || 0, time: currentAudio ? currentAudio.currentTime : 0 };
    state.rb.audioRun = Symbol('stop');
    stopSpeech();
    $$('.listen__bubble').forEach((b) => b.classList.remove('is-talking'));
    $$('#listen .person').forEach((f) => f.classList.remove('is-talking'));
    setPlayButton('paused');
    return;
  }
  const run = state.run;
  const token = Symbol('audio');
  rb.audioRun = token;
  rb.playing = true;
  setPlayButton('playing');
  stopSpeech();
  const live = () => isLive(run) && rb.audioRun === token;
  const resume = rb.resume;
  rb.resume = null;
  const from = resume ? resume.line : 0;
  if (!resume) { // a fresh play (first time or "play again")
    $('#listen-script').innerHTML = '';
    $('#listen-lesson').hidden = true;
    $$('.listen__track i').forEach((d) => d.classList.remove('is-done', 'is-now'));
  }
  const lines = READBACK.audio.lines;
  for (let i = from; i < lines.length; i += 1) {
    rb.lineNow = i;
    const continuing = Boolean(resume) && i === from;
    if (!live()) return;
    const { who, text } = lines[i];
    const side = who === 'you' ? 'you' : 'shira';
    const other = side === 'you' ? 'shira' : 'you';
    const bubble = $(`.listen__bubble[data-say="${side}"]`);
    const fig = $(`.listen__side--${side} .person`);
    $(`.listen__bubble[data-say="${other}"]`).classList.add('is-dim');
    $(`.listen__side--${other} .person`).classList.remove('is-talking');
    bubble.classList.remove('is-dim');
    if (!continuing) bubble.replaceWith(bubble.cloneNode(false));
    const fresh = $(`.listen__bubble[data-say="${side}"]`);
    fresh.textContent = text;
    fresh.classList.add('is-talking');
    fig.classList.add('is-talking');
    if (who === 'shira' && i === 4) setMood($('.listen__side--you .person'), 'confused');
    if (i === 5) setMood($('.listen__side--you .person'), 'happy');
    if (!continuing) $('#listen-script').insertAdjacentHTML('beforeend', `<li>${UI.who[who]}: ${text}</li>`);
    $$('.listen__track i').forEach((d, k) => { d.classList.toggle('is-done', k < i); d.classList.toggle('is-now', k === i); });
    const ok = await speakLine(text, who, run, lines[i].file, continuing ? resume.time : 0);
    fig.classList.remove('is-talking');
    fresh.classList.remove('is-talking');
    if (!ok || !live()) return;
    await wait(reducedMotion.matches ? 0 : 250);
  }
  if (!live()) return;
  $$('.listen__track i').forEach((d) => { d.classList.add('is-done'); d.classList.remove('is-now'); });
  rb.playing = false;
  rb.listened = true;
  rb.lineNow = 0;
  setPlayButton('again');
  $('#listen-lesson').hidden = false;
  celebrate($('#listen .listen__controls'));
  checkReadbackReady();
}

/* --- b) Build the read-back --- */
const SEQ = READBACK.sequence;
const seqPart = (id) => SEQ.parts.find((x) => x.id === id);

function seqChip(id, extra = '') {
  const picked = state.picked?.ctx === 'seq' && state.picked.value === id ? 'is-picked' : '';
  const disabled = state.rb.solved ? 'disabled' : '';
  return `<button class="seq-chip ${picked} ${extra}" type="button" data-dnd-item="${id}" ${disabled}>${seqPart(id).text}</button>`;
}

function renderSeq() {
  const rb = state.rb;
  $('#seq-instruction').textContent = SEQ.coach;
  const inSlots = new Set(rb.slots.filter(Boolean));
  const slots = rb.slots.map((id, i) => {
    const cls = rb.marks[i] ? `is-${rb.marks[i]}` : '';
    return `<div class="seq-slot ${id ? 'is-filled' : ''} ${cls}" data-dnd-zone="slot-${i}" ${id ? '' : `role="button" tabindex="0" aria-label="${UI.slot(i + 1)}, ${UI.empty}"`}>
      <span class="seq-slot__n" aria-hidden="true">${i + 1}</span>${id ? seqChip(id) : ''}</div>`;
  }).join('');
  const tray = SEQ.shuffled.filter((id) => !inSlots.has(id)).map((id) => seqChip(id)).join('');
  $('#seq').innerHTML = `
    <ol class="seq__steps list-reset howto">${SEQ.steps.map((s) => `<li>${s}</li>`).join('')}</ol>
    <div class="seq__grid">
      <div class="seq__receipt"><div class="receipt-wrap" id="seq-receipt"></div></div>
      <div class="seq__work">
        <div class="seq__speech">
          <figure class="person seq__you" data-person="you" data-mood="${rb.solved ? 'happy' : 'neutral'}" aria-hidden="true"></figure>
          <div class="seq__slots" role="group" aria-label="${UI.seqSlots}">${slots}</div>
        </div>
        <div class="seq__tray ${tray ? '' : 'is-empty'}" ${rb.solved ? 'hidden' : ''} data-dnd-zone="tray" role="group" tabindex="0" aria-label="${UI.seqTray}">
          <span class="seq__tray-label" aria-hidden="true">${UI.seqTray}</span>${tray}
        </div>
        <div class="seq__actions">
          ${rb.solved ? '' : `<button class="pill pill--ink js-seq-check" type="button">${UI.seqCheck}</button>`}
        </div>
        <div class="feedback" aria-live="polite"></div>
      </div>
    </div>`;
  mountPeople($('#seq'));
  const lines = READBACK.order.map((r) => ({ key: r.key, label: r.label, text: r.value, open: false }));
  renderInto($('#seq-receipt'), receiptHTML({ ...READBACK.receipt, lines, status: rb.sent ? UI.statusSent : UI.statusReady, stamp: rb.sent ? UI.statusSent : '' }));
  if (rb.feedback) showFeedback($('#seq .feedback'), rb.feedback.kind, rb.feedback.html);
  $('#seq').classList.toggle('is-placing', state.picked?.ctx === 'seq');
}

function placeSeq(id, zone) {
  const rb = state.rb;
  state.picked = null;
  if (rb.solved) { renderSeq(); return true; }
  const from = rb.slots.indexOf(id);
  if (zone === 'tray') {
    if (from > -1) rb.slots[from] = null;
  } else {
    const to = Number(zone.replace('slot-', ''));
    const there = rb.slots[to];
    if (from > -1) rb.slots[from] = there; // swap when moving between slots
    rb.slots[to] = id;
  }
  rb.marks = [];
  rb.feedback = null;
  renderSeq();
  return true;
}

function checkSeq() {
  const rb = state.rb;
  if (rb.slots.some((s) => !s)) {
    rb.feedback = { kind: 'empty', html: `<p>${SEQ.incomplete}</p>` };
    renderSeq();
    return;
  }
  rb.marks = rb.slots.map((id, i) => (id === SEQ.parts[i].id ? 'right' : 'wrong'));
  const wrongCount = rb.marks.filter((m) => m === 'wrong').length;
  recordAttempt('readback-seq', wrongCount === 0);
  if (wrongCount) {
    rb.feedback = { kind: 'wrong', html: `<p>${SEQ.wrong(wrongCount)}</p>` };
    renderSeq();
    return;
  }
  rb.solved = true;
  rb.feedback = { kind: 'correct', html: `<p>${SEQ.right}</p>` };
  renderSeq();
  celebrate($('#seq .seq__slots'));
  readBackAloud().then((ok) => {
    if (!ok) return;
    rb.sent = true;
    rb.feedback = { kind: 'correct', html: `<p>${SEQ.right}</p><p><b>${UI.who.guest}:</b> "${SEQ.reply}" ${READBACK.done}</p>` };
    renderSeq();
    $$('#seq .seq-slot').forEach((slot) => slot.classList.add('is-lit'));
    checkReadbackReady();
  });
}

/** The employee says the finished read-back. Any other audio stops first, and the
    parts light up one by one in step with the voice. */
async function readBackAloud() {
  const run = state.run;
  const rb = state.rb;
  if (rb.playing) playConversation(); // stops the conversation player
  stopSpeech();
  const line = SEQ.voice;
  const chips = $$('#seq .seq-slot');
  $('#seq .seq__you')?.classList.add('is-talking');
  let per = 900;
  try {
    const probe = new Audio(line.file);
    await new Promise((resolve, reject) => {
      probe.addEventListener('loadedmetadata', resolve, { once: true });
      probe.addEventListener('error', reject, { once: true });
    });
    per = (probe.duration * 1000 * 0.9) / chips.length;
  } catch { /* no recording: the browser's male voice reads it */ }
  chips.forEach((chip, i) => setTimeout(() => { if (isLive(run)) chip.classList.add('is-lit'); }, reducedMotion.matches ? 0 : i * per));
  const ok = await speakLine(line.text, line.who, run, line.file);
  $('#seq .seq__you')?.classList.remove('is-talking');
  return ok && isLive(run);
}

function checkReadbackReady() {
  const rb = state.rb;
  if (rb.listened && rb.sent) markSectionReady('readback');
}

function startReadback() {
  stopSpeech();
  renderListen();
  setPlayButton('idle');
  renderSeq();
}

/* =============================================================
   12. Drag & drop (pointer + touch) with tap-to-place fallback
   ============================================================= */
const DND = {
  prep: { place: placePrep, render: () => renderStation(), locked: () => state.prep.done || state.prep.busy },
  allergy: { place: placeAllergy, render: renderAllergyDnd, locked: () => state.allergy.written },
  seq: { place: placeSeq, render: renderSeq, locked: () => state.rb.solved }
};
let drag = null;
let suppressClick = false;

const dndContext = (el) => el.closest('[data-dnd]')?.dataset.dnd || null;

function onPointerDown(event) {
  const item = event.target.closest('[data-dnd-item]');
  if (!item || item.disabled || event.button !== 0) return;
  const ctx = dndContext(item);
  if (!ctx || DND[ctx].locked()) return;
  drag = { item, ctx, value: item.dataset.dndItem, x: event.clientX, y: event.clientY, active: false, id: event.pointerId };
  if (event.pointerType === 'touch') {
    // On a phone a quick vertical swipe scrolls; a short hold (or a sideways move) lifts the item.
    const current = drag;
    current.touch = true;
    current.timer = setTimeout(() => {
      if (drag !== current) return;
      current.ready = true;
      item.classList.add('is-lifted');
      if (navigator.vibrate) navigator.vibrate(12);
    }, 180);
  }
}

/* While an item is lifted, the finger moves the item instead of the page. */
function onTouchMove(event) {
  if (drag && drag.touch && (drag.ready || drag.active)) event.preventDefault();
}

function zoneAt(x, y, ctx) {
  const el = document.elementFromPoint(x, y);
  const zone = el && el.closest('[data-dnd-zone]');
  return zone && dndContext(zone) === ctx ? zone : null;
}

function onPointerMove(event) {
  if (!drag || event.pointerId !== drag.id) return;
  if (!drag.active) {
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (Math.hypot(dx, dy) < 6) return;
    if (drag.touch && !drag.ready) {
      // Not held yet: a sideways move starts the drag, a vertical one is the page scrolling.
      if (Math.abs(dy) >= Math.abs(dx)) { clearTimeout(drag.timer); drag = null; return; }
    }
    const rect = drag.item.getBoundingClientRect();
    drag.active = true;
    drag.dx = drag.x - rect.left;
    drag.dy = drag.y - rect.top;
    drag.ghost = drag.item.cloneNode(true);
    drag.ghost.classList.add('drag-ghost');
    drag.ghost.style.width = `${rect.width}px`;
    document.body.append(drag.ghost);
    drag.item.classList.add('is-dragging');
    drag.item.closest('[data-dnd]').classList.add('is-placing');
  }
  event.preventDefault();
  drag.ghost.style.transform = `translate(${event.clientX - drag.dx}px, ${event.clientY - drag.dy}px) rotate(-4deg) scale(1.05)`;
  const zone = zoneAt(event.clientX, event.clientY, drag.ctx);
  $$('[data-dnd-zone].is-over').forEach((z) => { if (z !== zone) z.classList.remove('is-over'); });
  if (zone) zone.classList.add('is-over');
  if (event.clientY < 90) window.scrollBy(0, -14);
  else if (event.clientY > window.innerHeight - 70) window.scrollBy(0, 14);
}

function endDrag(event, cancelled = false) {
  if (!drag || event.pointerId !== drag.id) return;
  const current = drag;
  drag = null;
  clearTimeout(current.timer);
  current.item.classList.remove('is-lifted');
  if (!current.active) return;
  suppressClick = true;
  setTimeout(() => { suppressClick = false; }, 60);
  const zone = cancelled ? null : zoneAt(event.clientX, event.clientY, current.ctx);
  $$('[data-dnd-zone].is-over').forEach((z) => z.classList.remove('is-over'));
  current.item.classList.remove('is-dragging');
  current.item.closest('[data-dnd]')?.classList.remove('is-placing');
  state.picked = null;
  let accepted = false;
  if (zone) accepted = DND[current.ctx].place(current.value, zone.dataset.dndZone) !== false;
  else DND[current.ctx].render();
  if (accepted) current.ghost.remove();
  else flyBack(current.ghost, current.ctx, current.value);
}

/* A rejected item glides back to where it came from, then bounces. */
function flyBack(ghost, ctx, value) {
  const home = $(`[data-dnd="${ctx}"] [data-dnd-item="${value}"]`);
  if (!home || reducedMotion.matches) { ghost.remove(); return; }
  const r = home.getBoundingClientRect();
  home.style.visibility = 'hidden';
  ghost.style.transition = 'transform 0.45s var(--ease-out)';
  requestAnimationFrame(() => { ghost.style.transform = `translate(${r.left}px, ${r.top}px) rotate(0deg) scale(1)`; });
  setTimeout(() => {
    ghost.remove();
    home.style.visibility = '';
    home.classList.remove('is-back');
    void home.offsetWidth;
    home.classList.add('is-back');
  }, 470);
}

function handleDndItemClick(item) {
  if (suppressClick) return;
  const ctx = dndContext(item);
  if (!ctx || DND[ctx].locked()) return;
  const value = item.dataset.dndItem;
  const zone = item.closest('[data-dnd-zone]');
  state.picked = state.picked && state.picked.ctx === ctx && state.picked.value === value ? null : { ctx, value };
  DND[ctx].render();
  $(`[data-dnd="${ctx}"] [data-dnd-item="${value}"]`)?.focus({ preventScroll: true });
}

function handleDndZoneClick(zone) {
  if (suppressClick) return;
  const ctx = dndContext(zone);
  if (!ctx || DND[ctx].locked() || !state.picked || state.picked.ctx !== ctx) return;
  const { value } = state.picked;
  const key = zone.dataset.dndZone;
  state.picked = null;
  DND[ctx].place(value, key);
  $(`[data-dnd="${ctx}"] [data-dnd-zone="${key}"]`)?.focus({ preventScroll: true });
}

/* =============================================================
   13. Stage 07 · the shift (scored, one attempt per decision)
   ============================================================= */
const shiftEls = () => ({ chat: $('.shift__chat'), figure: $('#shift-play .person'), task: $('#shift-task'), receipt: $('[data-receipt="shift"]') });
const SHIFT_KEYS = ['item', 'size', 'temp', 'milk', 'mods', 'food', 'service', 'allergy'];

function renderShiftReceipt(stamp = '') {
  const s = state.shift;
  const keys = SHIFT_KEYS.filter((k) => k !== 'food' || s.receipt.food);
  renderInto(shiftEls().receipt, receiptHTML({ ...SHIFT.receipt, lines: orderLines(s.receipt, keys), fresh: s.fresh, stamp }));
  shiftEls().receipt.classList.toggle('is-flagged', Boolean(s.receipt.allergy?.alert));
  s.fresh = new Set();
}

function resetShift() {
  const { chat, task } = shiftEls();
  chat.innerHTML = '';
  task.innerHTML = '';
  $('#shift-start').hidden = false;
  $('#shift-play').hidden = true;
  $('#shift-intro').textContent = SHIFT.intro;
  renderShiftReceipt();
}

async function startShift() {
  state.shift.started = true;
  $('#shift-start').hidden = true;
  $('#shift-play').hidden = false;
  const run = state.run;
  const { chat, figure } = shiftEls();
  setMood(figure, 'happy');
  renderShiftReceipt();
  keepInView($('#shift-play'), null);
  if (!await say(chat, 'noam', SHIFT.steps[0].line, run)) return;
  renderShiftStep(0);
}

function renderShiftStep(index) {
  const q = SHIFT.steps[index];
  const s = state.shift;
  s.step = index;
  s.checked = false;
  const card = createEl('div', `task-card is-scored${q.style === 'ticket' ? ' task-card--ticket' : ''}`);
  card.id = `quiz-${q.id}`;
  card.setAttribute('role', 'group');
  card.setAttribute('aria-labelledby', `${q.id}-prompt`);
  let body;
  if (q.style === 'ticket') {
    // A printed prep ticket: tap the lines that are wrong or unclear.
    body = `<p class="small"><b>${UI.typeTicket}</b></p>
      <div class="receipt-wrap ticket-check"><div class="receipt">
        <div class="receipt__shop"><span dir="ltr">${UI.shopName}</span><small>${UI.shopSub}</small></div>
        <p class="receipt__meta"><span>${q.ticketTitle}</span><span>${UI.ltr(`#${SHIFT.receipt.no}`)}</span></p>
        <hr class="receipt__rule">
        <div class="receipt__lines">${q.options.map((opt, i) => `
          <button class="receipt__line" type="button" data-shift-opt="${i}" aria-pressed="false">
            <span class="k">${opt.label}</span><span class="v">${opt.value}</span><span class="opt__badge"></span>
          </button>`).join('')}</div>
        <hr class="receipt__rule"><div class="barcode" aria-hidden="true"></div>
      </div></div>`;
  } else {
    const isMulti = q.type === 'multi';
    const wrap = isMulti ? 'tagpick' : q.style === 'stickers' ? 'stickers' : 'choice__list';
    body = `${isMulti ? `<p class="small"><b>${UI.typeMulti}</b></p>` : ''}
      <div class="${wrap}">${q.options.map((opt, i) => `
        <button class="reply" type="button" data-shift-opt="${i}" aria-pressed="false" style="--r:${q.style === 'stickers' ? (i % 2 ? 1.5 : -1.5) : 0}deg">
          ${isMulti ? '' : `<span class="reply__key" aria-hidden="true">${i + 1}</span>`}<span class="reply__text">${opt.text}</span><span class="opt__badge"></span>
        </button>`).join('')}</div>`;
  }
  card.innerHTML = `
    <p class="task-card__meta">${UI.decisionMeta(index + 1, SHIFT.steps.length, q.skill)}</p>
    <p class="task-card__prompt" id="${q.id}-prompt" tabindex="-1">${q.prompt}</p>
    <div class="task-card__main">${body}</div>
    <div class="task-card__actions">
      <button class="pill pill--ink task-next js-shift-check" type="button">${UI.checkAnswer}</button>
      ${q.hint ? `<button class="pill hint__btn js-shift-hint" type="button" aria-expanded="false" aria-controls="${q.id}-hint">💡 ${UI.hintButton}</button>
      <span class="hint__cost small">${UI.hintCost(q.points, q.hintPoints)}</span>` : ''}
    </div>
    ${q.hint ? `<p class="hint__text" id="${q.id}-hint" hidden><b>${UI.hintTitle}:</b> ${q.hint}</p>` : ''}
    <div class="feedback" aria-live="polite"></div>`;
  shiftEls().task.replaceChildren(card);
  keepInView(card, $('.task-card__prompt', card));
}

function toggleShiftOpt(button) {
  const s = state.shift;
  if (s.checked) return;
  const q = SHIFT.steps[s.step];
  const card = button.closest('.task-card');
  if (q.type === 'single') $$('[data-shift-opt]', card).forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
  else button.setAttribute('aria-pressed', String(button.getAttribute('aria-pressed') !== 'true'));
  const fb = $('.feedback', card);
  if (fb.classList.contains('feedback--empty')) { fb.className = 'feedback'; fb.innerHTML = ''; }
}

function useShiftHint(button) {
  const s = state.shift;
  if (s.checked) return;
  s.hints.add(s.step);
  const card = button.closest('.task-card');
  $('.hint__text', card).hidden = false;
  button.setAttribute('aria-expanded', 'true');
  button.disabled = true;
  $('.hint__cost', card).hidden = true;
}

/* Points for one decision: the step's weight x the verdict's share; a used hint caps a correct answer. */
function shiftPoints(q, result, hintUsed) {
  if (hintUsed && result.verdict === 'correct' && q.hintPoints != null) return q.hintPoints;
  return result.score * q.points;
}

const listOf = (items) => items.map((text) => `<li>${text}</li>`).join('');

function evaluateSingle(q, picked) {
  const chosen = q.options[picked[0]];
  const best = q.options.find((opt) => opt.correct);
  // Short on purpose: one line on why, and on a wrong answer the better one.
  if (chosen.correct) return { score: 1, verdict: 'correct', html: `<p>${chosen.why}</p>` };
  return {
    score: 0, verdict: 'wrong',
    html: `<p>${chosen.why}</p><p class="feedback__better"><b>${UI.betterAnswer}:</b> ${best.text}</p>`
  };
}

/** Multi-select scoring: exact = 1, more right than wrong = 0.5. */
function evaluateMulti(q, picked) {
  const hits = [];
  const misses = [];
  const extras = [];
  q.options.forEach((opt, i) => {
    const chosen = picked.includes(i);
    if (opt.correct && chosen) hits.push(opt.text);
    else if (opt.correct) misses.push(opt.text);
    else if (chosen) extras.push(`${opt.text} (${opt.note})`);
  });
  const exact = !misses.length && !extras.length;
  const partial = !exact && hits.length > 0 && hits.length > extras.length;
  const verdict = exact ? 'correct' : partial ? 'partial' : 'wrong';
  const total = hits.length + misses.length;
  const summary = exact ? UI.summaryExact(hits.length) : UI.summaryPartial(hits.length, total, extras.length);
  // Short on purpose: what was missed and what was marked by mistake, one line each.
  const short = (text) => text.replace(/\s*\(.*\)\s*$/, '');
  const lines = [
    misses.length && `<p class="feedback__better"><b>${UI.stillMissing}:</b> ${misses.join(', ')}</p>`,
    extras.length && `<p class="feedback__better"><b>${UI.shouldntBe}:</b> ${extras.map(short).join(', ')}</p>`
  ].filter(Boolean).join('');
  return { score: exact ? 1 : partial ? 0.5 : 0, verdict, html: `<p>${summary}</p>${lines}` };
}

async function checkShift(button) {
  const s = state.shift;
  if (s.checked) return;
  const index = s.step;
  const q = SHIFT.steps[index];
  const card = button.closest('.task-card');
  const feedback = $('.feedback', card);
  const buttons = $$('[data-shift-opt]', card);
  const picked = buttons.filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => Number(b.dataset.shiftOpt));
  if (!picked.length) { showFeedback(feedback, 'empty', `<p>${q.type === 'multi' ? UI.emptyMulti : UI.emptySingle}</p>`); return; }
  const result = q.type === 'multi' ? evaluateMulti(q, picked) : evaluateSingle(q, picked);
  buttons.forEach((b, i) => {
    const isCorrect = q.options[i].correct;
    const chosen = picked.includes(i);
    b.disabled = true;
    if (chosen && isCorrect) { b.classList.add('is-correct'); setBadge(b, UI.badgeCorrect); }
    else if (chosen) { b.classList.add('is-wrong'); setBadge(b, UI.badgeWrong); }
    else if (isCorrect) { b.classList.add('is-missed'); setBadge(b, q.type === 'multi' ? UI.badgeMissed : UI.badgeBest); }
  });
  s.checked = true;
  // `picked` (option indices) and hint use are kept for the LMS report (js/scorm.js).
  const hintUsed = s.hints.has(index);
  const points = shiftPoints(q, result, hintUsed);
  if (hintUsed && result.verdict === 'correct') result.html += `<p class="feedback__hint">💡 ${UI.hintUsedNote(points, q.points)}</p>`;
  state.quizResults[index] = { ...result, picked: [...picked].sort((a, b) => a - b), points, hintUsed };
  const hintBtn = $('.js-shift-hint', card);
  if (hintBtn) { hintBtn.disabled = true; $('.hint__cost', card).hidden = true; }
  button.disabled = true;
  card.classList.add('is-answered');
  showFeedback(feedback, result.verdict, result.html);
  const { chat, figure } = shiftEls();
  setMood(figure, result.verdict === 'correct' ? 'happy' : result.verdict === 'partial' ? 'thinking' : 'confused');
  if (result.verdict === 'correct') celebrate(card);
  $('#quiz-error').textContent = '';

  const run = state.run;
  if (q.reply && !await say(chat, 'noam', q.reply, run)) return;
  if (q.receipt) {
    Object.assign(s.receipt, q.receipt);
    s.fresh = new Set(Object.keys(q.receipt));
    renderShiftReceipt();
  }
  const next = createEl('button', 'pill pill--ink task-next js-shift-next');
  next.type = 'button';
  next.innerHTML = `${index < SHIFT.steps.length - 1 ? UI.nextDecision : UI.toConfirm} <span class="arw" aria-hidden="true"></span>`;
  ($('.task-card__actions', card) || card).append(next);
  next.focus({ preventScroll: true });
}

async function nextShift() {
  const s = state.shift;
  if (s.step < SHIFT.steps.length - 1) {
    renderShiftStep(s.step + 1);
    return;
  }
  const run = state.run;
  const { chat, task, figure } = shiftEls();
  const card = createEl('div', 'task-card');
  card.innerHTML = `
    <p class="task-card__meta">${UI.lastReadback}</p>
    <p class="task-card__prompt" tabindex="-1">${UI.toConfirm}</p>
    <button class="pill pill--ink pill--big js-shift-send" type="button" disabled>${SHIFT.confirm.button} <span class="arw" aria-hidden="true"></span></button>`;
  task.replaceChildren(card);
  keepInView(card, $('.task-card__prompt', card));
  if (!await say(chat, 'you', SHIFT.confirm.you, run)) return;
  if (!await say(chat, 'noam', SHIFT.confirm.reply, run)) return;
  setMood(figure, 'happy');
  const send = $('.js-shift-send', card);
  send.disabled = false;
  send.focus({ preventScroll: true });
}

/* --- Name + start --- */
function validateName(showError) {
  const input = $('#learner-name');
  const value = input.value.trim();
  const valid = /^[\p{L}][\p{L}\s'’׳-]{1,29}$/u.test(value);
  let message = '';
  if (!value) message = UI.nameEmpty;
  else if (!valid) message = UI.nameInvalid;
  if (showError || valid) {
    $('#name-error').textContent = valid ? '' : message;
    input.setAttribute('aria-invalid', String(!valid));
  }
  return valid;
}

function handleQuizSubmit(event) {
  event.preventDefault();
  if (state.shift.started || state.finished) return;
  if (!validateName(true)) {
    $('#learner-name').focus();
    return;
  }
  startShift();
}

/* =============================================================
   14. Completion
   ============================================================= */
function finishModule() {
  if (state.finished || state.quizResults.some((r) => !r)) return;
  state.finished = true;
  const name = $('#learner-name').value.trim();
  const pct = Math.round(state.quizResults.reduce((sum, r) => sum + r.points, 0));
  const criticalIndex = QUIZ.findIndex((q) => q.critical);
  const allergyOk = criticalIndex < 0 || state.quizResults[criticalIndex].verdict === 'correct';
  const passed = pct >= PASS_SCORE && allergyOk;
  const firstTries = [...state.firstTry.values()];
  const firstTryRight = firstTries.filter(Boolean).length;

  $('#done-name').textContent = `, ${name}`;
  $('#done-verdict').textContent = !allergyOk ? ALLERGY_FAIL_TEXT : VERDICTS.find((v) => pct >= v.min).text;
  $('#receipt-name').textContent = name;
  $('#receipt-score').textContent = UI.ltr(UI.scoreLine(pct));
  $('#receipt-practice').textContent = UI.frac(firstTryRight, firstTries.length);
  $('#receipt-breakdown').innerHTML = QUIZ.map((q, i) =>
    `<li><span>${UI.qShort(i + 1)} · ${q.skill}</span><span>${UI.verdictLabels[state.quizResults[i].verdict]} · ${UI.ltr(UI.pointsOf(Math.round(state.quizResults[i].points * 10) / 10, q.points))}${state.quizResults[i].hintUsed ? ` · ${UI.hintTag}` : ''}</span></li>`).join('')
    ;
  $('.done__ticket .receipt')?.classList.toggle('is-failed', !passed);
  renderShiftReceipt(UI.statusSent);
  $('.js-shift-send')?.setAttribute('disabled', '');

  // Hook for the next project phase (SCORM / LMS reporting).
  document.dispatchEvent(new CustomEvent('module:complete', { detail: { name, score: pct, passed, allergyOk, results: state.quizResults } }));

  goToStage('done', 'final');
  setTimeout(() => celebrate($('.done__ticket .receipt-wrap')), 600);
}

/* =============================================================
   15. Shutter, init, reset & events
   ============================================================= */
/* While the shutter is down, the page behind it is out of reach:
   Tab and screen readers cannot land on buttons nobody can see. */
function lockBehindShutter(locked) {
  $$('.topbar, #main, .site-footer').forEach((el) => { el.inert = locked; });
}

function openShutter() {
  const shutter = $('#shutter');
  if (!shutter || shutter.classList.contains('is-open')) return;
  shutter.classList.add('is-open');
  lockBehindShutter(false);
  printSound.shutter();
  setTimeout(startHero, reducedMotion.matches ? 0 : 1100);
  setTimeout(() => document.body.classList.remove('is-locked'), reducedMotion.matches ? 0 : 900);
  setTimeout(() => {
    shutter.classList.add('is-gone');
    const title = $('#welcome-title');
    title.classList.add('is-in');
    title.setAttribute('tabindex', '-1');
    title.focus({ preventScroll: true });
  }, reducedMotion.matches ? 0 : 3450);
}

function fillGuides() {
  $$('[data-guide]').forEach((el) => {
    const text = GUIDE[el.dataset.guide];
    if (el.classList.contains('bubble')) { el.innerHTML = `<span class="guide__who">${UI.who.boss}</span>${text}`; return; }
    el.innerHTML = `<div class="guide__face" aria-hidden="true"><figure class="person" data-person="boss" data-mood="happy"></figure></div><p class="bubble"><span class="guide__who">${UI.who.boss}</span>${text}</p>`;
  });
}

function initModule() {
  if (state) stopSpeech();
  state = freshState();
  STAGES.slice(1).forEach(({ id }) => {
    const section = document.getElementById(id);
    section.hidden = true;
    section.classList.remove('is-revealed');
  });
  $$('.stage-next .js-next').forEach((button) => { button.disabled = true; button.classList.remove('is-ready'); });
  $$('.next-hint').forEach((hint) => { hint.textContent = hint.dataset.initial; });

  fillGuides();
  mountPeople();
  initHero();
  renderStory();
  resetAskScene();
  renderDeck();
  startCounter();
  startPrep();
  renderPrinciples();
  startAllergy();
  startReadback();

  $('#quiz-form').reset();
  $('#learner-name').removeAttribute('aria-invalid');
  $('#name-error').textContent = '';
  $('#quiz-error').textContent = '';
  resetShift();
  // SCORM (js/scorm.js): the form reset above clears the LMS name, put it back.
  if (typeof applyLearnerName === 'function') applyLearnerName();

  setMenuOpen(false);
  updateNav();
  observeReveals();
}

/* Accessibility: a button that pauses all animations (remembered on this device). */
function initCalmToggle() {
  const btn = $('#calm-toggle');
  if (!btn) return;
  let calm = false;
  try { calm = localStorage.getItem('poly-calm') === '1'; } catch (e) { /* storage blocked */ }
  const apply = () => {
    document.documentElement.classList.toggle('is-calm', calm);
    btn.setAttribute('aria-pressed', String(calm));
    btn.setAttribute('aria-label', calm ? UI.calmOff : UI.calmOn);
    btn.title = calm ? UI.calmOff : UI.calmOn;
    $('.calm-toggle__text', btn).textContent = calm ? UI.calmOffShort : UI.calmOnShort;
    $('.calm-toggle__short', btn).textContent = calm ? UI.calmOffTiny : UI.calmOnTiny;
  };
  apply();
  btn.addEventListener('click', () => {
    calm = !calm;
    try { localStorage.setItem('poly-calm', calm ? '1' : '0'); } catch (e) { /* storage blocked */ }
    apply();
    updateStory(true);
  });
}

function bindEvents() {
  initCalmToggle();
  $$('.next-hint').forEach((hint) => { hint.dataset.initial = hint.textContent; });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (state.picked) {
        const { ctx } = state.picked;
        state.picked = null;
        DND[ctx].render();
        return;
      }
      if ($('#stage-nav').classList.contains('is-open')) {
        setMenuOpen(false);
        $('#nav-toggle').focus();
      }
    }
    const zone = event.target.closest?.('[data-dnd-zone][role="button"], [data-dnd-zone="tray"]');
    if (zone && (event.key === 'Enter' || event.key === ' ') && event.target === zone) {
      event.preventDefault();
      handleDndZoneClick(zone);
    }
  });

  document.addEventListener('pointerdown', onPointerDown);
  document.addEventListener('pointermove', onPointerMove, { passive: false });
  document.addEventListener('touchmove', onTouchMove, { passive: false });
  // Hover effects get a tap twin on touch screens
  document.addEventListener('click', (event) => {
    const card = event.target.closest && event.target.closest('.principle, .tips li');
    if (card) card.classList.toggle('is-tapped');
  });
  document.addEventListener('pointerup', (event) => endDrag(event));
  document.addEventListener('pointercancel', (event) => endDrag(event, true));
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => updateStory(true));

  if ('speechSynthesis' in window) {
    loadVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
  }

  document.addEventListener('click', (event) => {
    const target = event.target;

    const link = target.closest('a[href^="#"]');
    if (link) {
      const id = link.getAttribute('href').slice(1);
      if (stageIndex(id) > -1 && !state.unlocked.has(id)) { event.preventDefault(); return; }
      setMenuOpen(false);
      return;
    }
    if (target.closest('#nav-toggle')) { setMenuOpen($('#nav-toggle').getAttribute('aria-expanded') !== 'true'); return; }
    if (!target.closest('#stage-nav') && $('#stage-nav').classList.contains('is-open')) setMenuOpen(false);

    const nextBtn = target.closest('.js-next');
    if (nextBtn && !nextBtn.disabled) { goToStage(nextBtn.dataset.next, nextBtn.closest('.stage').id); return; }

    const handlers = [
      ['[data-dnd-item]', handleDndItemClick],
      ['[data-dnd-zone]', handleDndZoneClick],
      ['[data-take]', playTake],
      ['[data-deck]', handleDeck],
      ['[data-shot]', pressShot],
      ['[data-ask-milk]', askMilk],
      ['#listen-play', playConversation],
      ['.js-seq-check', checkSeq],
      ['[data-shift-opt]', toggleShiftOpt],
      ['.js-shift-check', checkShift],
      ['.js-shift-hint', useShiftHint],
      ['.js-shift-next', nextShift],
      ['.js-shift-send', finishModule],
      ['[data-choice]', handleReply]
    ];
    for (const [selector, handler] of handlers) {
      const el = target.closest(selector);
      if (el && !el.disabled) { handler(el); return; }
    }
  });

  const nameInput = $('#learner-name');
  nameInput.addEventListener('blur', () => { if (nameInput.value) validateName(true); });
  nameInput.addEventListener('input', () => validateName(false));
  $('#quiz-form').addEventListener('submit', handleQuizSubmit);

  $('#restart-btn').addEventListener('click', () => {
    initModule();
    window.scrollTo({ top: 0, behavior: 'auto' });
    // initModule() re-renders a blank receipt: replay the opening so it prints again
    $('#welcome-title').classList.remove('is-in');
    startHero();
    $('#welcome-title').focus({ preventScroll: true });
  });
}

document.addEventListener('DOMContentLoaded', () => {
  $('.allergy-play').dataset.dnd = 'allergy';
  $('.allergy-play__receipt').removeAttribute('data-dnd');
  bindEvents();
  initSign();
  initModule();
  observeStages();
  onScroll();
  if (reducedMotion.matches) {
    $('#shutter').classList.add('is-gone');
    startHero();
    $('#welcome-title').classList.add('is-in');
  } else {
    document.body.classList.add('is-locked');
    lockBehindShutter(true);
  }
});
