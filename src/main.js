import '@fontsource/fraunces/400-italic.css';
import '@fontsource/fraunces/400.css';
import '@fontsource/fraunces/600.css';
import './style.css';
import { stages, dims, fmt } from './scene.js';
import { initStory } from './story.js';
import { initLot } from './lotstory.js';
import { initMore } from './more.js';
import { initFinishes } from './finishes.js';
import north from './data/elev_north.svg?raw';
import south from './data/elev_south.svg?raw';
import east from './data/elev_east.svg?raw';
import west from './data/elev_west.svg?raw';
import floorplan from './data/floorplan.svg?raw';
const $ = (id) => document.getElementById(id);

initStory();
initLot();
initMore();
initFinishes();

/* 3D model: load three.js extras only when the section is near */
let viewerLoaded = false;
new IntersectionObserver((es, io) => {
  if (viewerLoaded || !es.some((e) => e.isIntersecting)) return;
  viewerLoaded = true; io.disconnect();
  import('./viewer.js').then((m) => m.initViewer());
}, { rootMargin: '600px' }).observe($('viewer'));

/* film plays only while on screen */
const vid = $('film-video');
new IntersectionObserver((es) => { for (const e of es) { if (e.isIntersecting) vid.play().catch(() => {}); else vid.pause(); } }, { threshold: .35 }).observe(vid);

/* elevations + drainage */
$('elev-grid').innerHTML = [['North', north], ['South', south], ['East', east], ['West', west]]
  .map(([n, s]) => `<figure class="elev"><h4>${n} elevation</h4><div class="svgbox">${s}</div></figure>`).join('');
$('rake-w').innerHTML = west; $('rake-s').innerHTML = south;

/* plan: the architectural floor plan, drawn from the model (tools/floorplan.py) */
$('plan-svg').innerHTML = floorplan;

/* price: what the $100,000 is, all from the model */
$('price-list').innerHTML = [
  ['2 bedrooms', 'Each with its own door off the hall, glass on two sides'],
  ['Living, dining, kitchen', 'One 24 by 16 ft room under the gable'],
  [fmt(dims.gray) + ' sq ft', 'indoors'],
  [fmt(dims.total) + ' sq ft', 'of platform, covered patio and deck'],
  ['Brick, stone and tile', 'No wood to sand, stain or seal'],
  ['54 steel legs', 'It stands on its own frame and sets down on your lot'],
].map(([b, s]) => `<li><b>${b}</b><span>${s}</span></li>`).join('');

/* numbers */
$('big-figs').innerHTML = [
  [fmt(dims.gray) + ' sq ft', 'Indoors (12 floor cells)'],
  [fmt(dims.total) + ' sq ft', 'Platform, patio and deck included'],
  [fmt(dims.l4) + ' ft', '4 in. square tube'],
  [fmt(dims.l3) + ' ft', '3 × 2 in. tube'],
  [fmt((dims.col - dims.deck) / 12, 0) + ' ft', 'Brick wall above the deck'],
  [dims.archW + ' in.', 'Walk-through arches, two'],
  [fmt(dims.lPitch, 0) + '°', 'Living-wing gable pitch'],
  [fmt((dims.roofTower - dims.roofEast) / 12, 0) + ' ft', 'Bedroom-wing roof fall'],
].map(([v, k]) => `<div class="big"><b>${v}</b><span>${k}</span></div>`).join('');
const members = (s) => s.id === 'footings' ? 54 : s.id === 'floors' ? 15 : s.items.length;
$('stage-table').innerHTML = `<thead><tr><th>#</th><th>Assembly</th><th class="num">Members</th><th class="num">4 in. tube, ft</th><th class="num">3 × 2 tube, ft</th><th class="num">Running 4 in.</th><th class="num">Running 3 × 2</th></tr></thead><tbody>` +
  stages.slice(1).map((s, k) => `<tr><td>${k + 1}</td><td>${s.title}</td><td class="num">${members(s)}</td><td class="num">${s.l4 ? fmt(s.l4) : '—'}</td><td class="num">${s.l3 ? fmt(s.l3) : '—'}</td><td class="num">${fmt(s.cum4)}</td><td class="num">${fmt(s.cum3)}</td></tr>`).join('') +
  `<tr><td></td><td>Total</td><td class="num"></td><td class="num">${fmt(dims.l4)}</td><td class="num">${fmt(dims.l3)}</td><td class="num"></td><td class="num"></td></tr></tbody>`;
