import { PROJECTS, fetchRepoStats, fetchGitHub } from './cathedral-data.js';

const IDS = ['foundation', 'nave', 'workshop', 'chapels', 'choir', 'bell'];
const NAMES = ['Foundation', 'Nave', 'Workshop', 'Chapels', 'Choir', 'Bell tower'];

const floorLabel = document.querySelector('[data-floor-label]');
const floorName = document.querySelector('[data-floor-name]');
const buttons = [...document.querySelectorAll('.elevator [data-go]')];

function go(id) {
  const el = document.getElementById(id);
  if (!el) return;
  const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 40, behavior: smooth ? 'smooth' : 'auto' });
}
document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => go(b.dataset.go)));

// Elevator floor + room reveals
let ticking = false;
function onScroll() {
  ticking = false;
  const vh = window.innerHeight;
  let floor = -1, best = Infinity;
  IDS.forEach((id, i) => {
    const el = document.getElementById(id);
    const r = el.getBoundingClientRect();
    if (r.top < vh * 0.92 && r.bottom > 0) el.classList.add('is-seen');
    const d = Math.abs(r.top + r.height / 2 - vh / 2);
    if (r.top < vh && r.bottom > 0 && d < best) { best = d; floor = i; }
  });
  const g = document.getElementById('ground').getBoundingClientRect();
  if (g.top < vh * 0.4) floor = -1;

  floorLabel.textContent = floor < 0 ? 'G' : String(floor + 1).padStart(2, '0');
  floorName.textContent = floor < 0 ? 'Lobby' : NAMES[floor];
  const activeId = floor < 0 ? 'ground' : IDS[floor];
  buttons.forEach(b => {
    const on = b.dataset.go === activeId;
    b.classList.toggle('is-active', on);
    if (on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });

// Start on the ground floor (unless a #room was linked)
if (!location.hash) {
  requestAnimationFrame(() => requestAnimationFrame(() => {
    window.scrollTo(0, document.documentElement.scrollHeight);
    onScroll();
  }));
} else {
  setTimeout(onScroll, 200);
}

// Open source: live stars and forks
function renderOss(live) {
  const oss = PROJECTS.filter(x => x.group === 'oss').map(x => {
    const l = live[x.repo];
    return { ...x, stars: l ? l.stars : x.stars, forks: l ? l.forks : x.forks };
  }).sort((a, b) => b.stars - a.stars);
  const max = Math.max(1, ...oss.map(x => x.stars));
  const list = document.querySelector('[data-oss]');
  const tpl = list.querySelector('.oss__row');
  list.replaceChildren(...oss.map(x => {
    const row = tpl.cloneNode(true);
    row.href = x.link;
    row.querySelector('.oss__t').textContent = x.t;
    row.querySelector('.oss__lang').textContent = x.lang;
    row.querySelector('.oss__d').textContent = x.d;
    row.querySelector('.oss__stars').textContent = '★ ' + x.stars;
    row.querySelector('.oss__forks').textContent = '⑂ ' + x.forks;
    row.querySelector('.oss__bar').style.setProperty('--fill', x.stars / max);
    return row;
  }));
  document.querySelector('[data-oss-stars]').textContent = oss.reduce((a, x) => a + x.stars, 0);
  document.querySelector('[data-oss-forks]').textContent = oss.reduce((a, x) => a + x.forks, 0);
  document.querySelector('[data-oss-count]').textContent = oss.length;
  if (Object.keys(live).length) document.querySelector('[data-oss-live]').textContent = ', live from GitHub';
}
fetchRepoStats().then(renderOss);

fetchGitHub().then(gh => {
  if (!gh) return;
  document.querySelector('[data-gh-repos]').textContent = gh.repos;
  document.querySelector('[data-gh-followers]').textContent = gh.followers;
  document.querySelector('[data-gh-since]').textContent = gh.since;
  document.querySelector('[data-gh]').hidden = false;
});
