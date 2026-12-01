// The overview film: everything in under 30 seconds, recorded frame by frame (tools/recpage.py reel.html __rf).
//   the logo as a sign on brick → it lies down as the staked footprint → the ten frame steps and the four enclosure
//   layers (the site's own build, src/story.js, driven by the clock) → Laguna, day into sunset → the plan →
//   inside → finishes → other settings → two homes on a real lot → the price.
// Every beat has a pop-up card saying what is being built or shown; the counters run with the frame.
// Nothing in it refers to a website: no address, no "scroll", no "above".
// Moving pictures are frame sequences in lotwork/frames/ (tools/lotclip_qc.py); pick the time-lapse take with ?lapse=NAME, or ?lapse=none.
import '@fontsource/fraunces/600.css';
import { initStory, TL } from './story.js';
import { stages, dims, fmt, N } from './scene.js';
import LOGO from './data/logo.json';
import floorplan from './data/floorplan.svg?raw';

const $ = (id) => document.getElementById(id);
const clamp = (k) => Math.min(1, Math.max(0, k));
const smooth = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
const easeOut = (k) => 1 - Math.pow(1 - clamp(k), 3);
const back = (k) => { k = clamp(k); const c = 1.70158; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
const two = (n) => String(n).padStart(2, '0');
const W = 1920, H = 1080, qs = new URLSearchParams(location.search);

/* ---------------------------------------------------------------- timeline, seconds */
// The score runs at 100 BPM in four: one beat every 0.6 s, a bar every 2.4 s, with the first downbeat at 0.8 s, as the sign starts to press flat.
// Every section below starts on a downbeat or on beat three: the frame (3.2), the photograph (12.8), the plan (15.2), the finishes (20.0), the other
// settings (22.4), the lot (24.8) and the price (27.2) all open a bar. Each frame step and enclosure layer takes one beat, the inside shots a beat
// and a half, the finishes half a beat. lot → end is 2.5 s, the push-in at exactly twice its speed, so the price starts to fade in on the downbeat.
const BEAT = .6, BEAT0 = .2, BAR0 = .8;
const S = { ground: 1.9, frame: 3.2, enc: 9.2, settle: 11.6, lapse: 12.8, plan: 15.2, inside: 16.4, fin: 20.0, any: 22.4, lot: 24.8, end: 27.3 };
const T = 30.0, STEP = (S.enc - S.frame) / (N - 1), ESTEP = (S.settle - S.enc) / 4;
const KN = [[0, 0], [S.ground, 0], [2.9, TL.P_LOGO], [S.frame, TL.P_FRAME0], [S.enc, TL.P_FRAME1], [S.settle, TL.P_ENC1], [S.lapse, TL.P_REAL1], [S.plan, TL.P_DUSK1]];
function prog(t) {
  for (let i = 0; i < KN.length - 1; i++) { const [t0, p0] = KN[i], [t1, p1] = KN[i + 1]; if (t <= t1) return p0 + (p1 - p0) * clamp((t - t0) / (t1 - t0)); }
  return KN[KN.length - 1][1];
}
const LAPSE = qs.get('lapse') === 'none' ? null : qs.get('lapse') || 'TLa';      // Laguna, day into sunset (121 frames)
const PUSH = 'C4k', HOME = 'D4k';                                                // the lot: two homes → one; the living close-up
const fr = (name, i) => `/lotwork/frames/${name}/f${String(i + 1).padStart(4, '0')}.jpg`;
const M = (n) => `/media/homable-${n}.webp`;

/* ---------------------------------------------------------------- the pop-ups */
const FRAME_NOTE = [
  '54 steel legs, each on a 10 in. plate.',
  'A grid of 4 in. square steel tube.',
  'Twelve cells for rooms, three for the patio.',
  'Twelve columns, 15 ft above the deck.',
  'Under a gable: 10 ft walls, a 14 ft ridge.',
  'Under a shed roof: 14 ft falling to 10 ft.',
  '3 × 2 in. joists every 4 ft over the deck.',
  'On over the patio and the north deck.',
  'Joists over the deck around the bedrooms.',
  'A 4 in. beam on four slim posts.',
];
const ENC_T = [['Deck', 'Porcelain pavers, all the way round.'], ['Glass', 'On every outside wall.'], ['Roofs', 'A gable, a shed and deep overhangs.'], ['The brick wall', '40 in. thick, an arch at each end.']];
const INSIDE = [['walk', 'Through the wall', 'The deck runs right through an arch.'], ['living', 'Living room', 'One room under the gable, glass on three sides.'],
  ['kitchen', 'Kitchen and dining', 'A full kitchen along the brick wall.'], ['bedroom', 'Two bedrooms', 'Each with its own door off the hall.']];
const FIN = [[1, 'Limestone wall', 'Laguna Beach'], [6, 'Red brick wall', 'Mountains'], [11, 'Fieldstone wall', 'Autumn woods'], [16, 'Pale gray-white brick wall', 'Finger Lakes'], [3, 'Travertine wall', 'Laguna Beach'], [7, 'Basalt wall', 'Mountains'],
  [10, 'Clinker brick wall', 'Autumn woods'], [14, 'Charcoal brick wall', 'Finger Lakes']];
const ANY = [['lake-dusk', 'By a mountain lake', 'It stands on its own steel legs.'], ['street', 'On an ordinary street', 'It fits an ordinary lot.'], ['backyard', 'In your own backyard', 'Room for a parent, a grown kid, a tenant.']];
const D_IN = (S.fin - S.inside) / INSIDE.length, D_FIN = (S.any - S.fin) / FIN.length, ANY_T = [0, .9, 1.8, S.lot - S.any];

const EV = [{ t0: S.ground, g: 'ground', k: '01 · Ground', t: 'Any lot will do.', n: 'Staked out: 50 ft 6 in. by 33 ft.' }];
for (let s = 1; s < N; s++) {
  const st = stages[s], c = []; if (st.l4) c.push(`+${fmt(st.l4)} ft of 4 in. tube`); if (st.l3) c.push(`+${fmt(st.l3)} ft of 3 × 2 in. tube`);
  EV.push({ t0: S.frame + (s - 1) * STEP, g: 'frame', k: `02 · Frame · ${two(s)} of ${N - 1}`, t: st.title, n: FRAME_NOTE[s - 1], c });
}
ENC_T.forEach(([t, n], e) => EV.push({ t0: S.enc + e * ESTEP, g: 'enc', k: `03 · Enclosure · ${two(e + 1)} of 04`, t, n }));
EV.push({ t0: S.settle + .55, g: 'place', k: '04 · Place', t: 'Laguna Beach', n: 'A coastal hillside, Catalina on the horizon.' });
EV.push({ t0: S.plan, g: 'plan', k: '05 · Plan', t: `${fmt(dims.gray)} sq ft indoors`, n: 'Two bedrooms and one long living room.' });
INSIDE.forEach(([, t, n], i) => EV.push({ t0: S.inside + i * D_IN, g: 'inside', k: '06 · Inside', t, n }));
FIN.forEach(([, wall, place], i) => EV.push({ t0: S.fin + i * D_FIN, g: 'fin', k: '07 · Finishes', t: 'Brick, stone and tile.', n: 'Sixteen palettes. Nothing to sand, stain or seal.', c: [`${wall} · ${place}`], hold: i > 0 }));
ANY.forEach(([, t, n], i) => EV.push({ t0: S.any + ANY_T[i], g: 'any', k: '08 · Anywhere', t, n }));
EV.push({ t0: S.lot, g: 'lot', k: '09 · A real lot', t: 'Two homes, one clearing.', n: 'Red brick on the left, travertine on the right.' });
const CHIPPED = new Set(['frame', 'fin']);

/* ---------------------------------------------------------------- the photographs (inside, finishes, anywhere): Ken Burns on a canvas */
const SHOTS = [];
const add = (t0, dur, url, o) => SHOTS.push({ t0, t1: t0 + dur, url, z0: 1.03, z1: 1.075, x0: 0, x1: 0, xf: .1, ...o });
INSIDE.forEach(([n], i) => add(S.inside + i * D_IN, D_IN, M(n), [{ xf: .16, x0: -.006, x1: .006 }, { z0: 1.075, z1: 1.03 }, { x0: .006, x1: -.006 }, { z0: 1.07, z1: 1.025 }][i]));
FIN.forEach(([n], i) => add(S.fin + i * D_FIN, D_FIN, M(`finish-${two(n)}`), { xf: i ? 0 : .1, z0: 1.02 + .045 * i / FIN.length, z1: 1.02 + .045 * (i + 1) / FIN.length }));
ANY.forEach(([n], i) => add(S.any + ANY_T[i], ANY_T[i + 1] - ANY_T[i], M(n), [{ z0: 1.02, z1: 1.065 }, { z0: 1.07, z1: 1.03, x0: -.005, x1: .005 }, { z0: 1.025, z1: 1.06 }][i]));
const shotOp = (s, t, a = 1) => { const u = clamp((t - s.t0) / (s.t1 - s.t0)); return { url: s.url, a, z: s.z0 + (s.z1 - s.z0) * u, x: s.x0 + (s.x1 - s.x0) * u }; };
// a frame of a sequence; `blend` mixes the two nearest frames (right for the locked-off time-lapse, wrong for a camera move, which would ghost)
const seqOps = (name, f, a = 1, z = 1, blend = true) => { f = clamp(f / 120) * 120; if (!blend) return [{ url: fr(name, Math.round(f)), a, z }];
  const i = Math.floor(f), k = f - i, ops = [{ url: fr(name, i), a, z }]; if (k > .02 && i < 120) ops.push({ url: fr(name, i + 1), a: a * k, z }); return ops; };

// what is on the picture canvas at time t: draw operations, bottom first
function picture(t) {
  if (t < S.lapse) return [];
  if (t < S.inside) return LAPSE ? seqOps(LAPSE, (Math.min(t, S.plan) - S.lapse) / (S.plan - S.lapse) * 120, 1, 1 + .045 * clamp((t - S.lapse) / (S.plan - S.lapse))) : [];
  if (t < S.lot) {
    const i = SHOTS.findIndex((s) => t < s.t1), s = SHOTS[i], ops = [];
    if (i > 0 && s.xf && t - s.t0 < s.xf) { ops.push(shotOp(SHOTS[i - 1], s.t0)); ops.push(shotOp(s, t, smooth((t - s.t0) / s.xf))); } else ops.push(shotOp(s, t));
    return ops;
  }
  if (t < S.end) {
    const ops = t - S.lot < .16 ? [shotOp(SHOTS[SHOTS.length - 1], S.lot)] : [], a = ops.length ? smooth((t - S.lot) / .16) : 1;
    return ops.concat(seqOps(PUSH, (t - S.lot) / (S.end - S.lot) * 120, a, 1, false));
  }
  const dt = t - S.end, ops = dt < .3 ? seqOps(PUSH, 120, 1, 1, false) : [];
  return ops.concat(seqOps(HOME, dt * 24, ops.length ? smooth(dt / .3) : 1, 1, false));
}

/* ---------------------------------------------------------------- set-up */
// the build sits right of centre while the cards are up, and is back in register before the photograph fades in
const story = initStory({ preview: true, center: true, logoH: .5, shift: (p) => .07 * smooth(p / TL.P_FRAME0) * (1 - smooth((p - TL.P_ENC1) / (TL.P_REAL0 - TL.P_ENC1))) });
const [LW, LH] = LOGO.vb, SW = LOGO.sw;
const body = `<polygon points="${LOGO.outline.map((q) => q.join(',')).join(' ')}" fill="none" stroke="currentColor" stroke-width="${SW}" stroke-linejoin="miter" stroke-miterlimit="12"/>` +
  `<line x1="${LOGO.cline[0][0]}" y1="${LOGO.cline[0][1]}" x2="${LOGO.cline[1][0]}" y2="${LOGO.cline[1][1]}" stroke="currentColor" stroke-width="${SW}"/><g fill="currentColor">${LOGO.text}</g>`;
// the dimensional sign on the brick: white face, a short return in warm grey, a soft cast shadow
const RET = 7, sign = $('sign');
sign.setAttribute('viewBox', `0 0 ${LW} ${LH}`);
sign.innerHTML = `<defs><g id="lg">${body}</g><filter id="blur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.6"/></filter></defs>` +
  `<use id="sh" href="#lg" style="color:#1d0904" filter="url(#blur)"/>` +
  Array.from({ length: RET }, (_, i) => `<use class="ret" href="#lg" style="color:${['#b9b0a4', '#bdb4a8', '#c2b9ad', '#c7beb2', '#ccc4b8', '#d2cabf', '#d8d1c6'][i]}"/>`).join('') +
  `<use id="face" href="#lg" style="color:#fbf8f2"/>`;
const rets = [...sign.querySelectorAll('.ret')], sh = $('sh'), face = $('face'), wall = $('brick').querySelector('img');
const wm = $('wm'); wm.setAttribute('viewBox', `0 -2 ${LW} ${LH}`); wm.innerHTML = body;
$('plan-svg').innerHTML = floorplan;
const cnv = $('shots'), ctx = cnv.getContext('2d'); ctx.imageSmoothingQuality = 'high';
function place() { story.layout(); const r = story.logoRect(); Object.assign(sign.style, { left: `${r.cx - r.LW / 2 * r.sc}px`, top: `${r.cy - r.LH / 2 * r.sc}px`, width: `${r.LW * r.sc}px`, height: `${r.LH * r.sc}px` }); }

// images: stills stay loaded; sequence frames are dropped once the film has moved past them
const cache = new Map();
const load = (url) => { let e = cache.get(url); if (!e) { const im = new Image(); im.decoding = 'async'; im.src = url; e = { im, ok: false }; e.p = im.decode().then(() => { e.ok = true; }, () => {}); cache.set(url, e); } return e; };
function draw(op) {
  const e = cache.get(op.url); if (!e || !e.ok) return;
  const im = e.im, s = Math.max(W / im.naturalWidth, H / im.naturalHeight) * (op.z || 1), w = im.naturalWidth * s, h = im.naturalHeight * s;
  ctx.globalAlpha = op.a; ctx.drawImage(im, (W - w) / 2 + (op.x || 0) * W, (H - h) / 2, w, h);
}

/* ---------------------------------------------------------------- one frame */
const pop = $('pop'), popK = $('pop-k'), popT = $('pop-t'), popN = $('pop-n'), popC = $('pop-c');
let shownEv = -1;
function fit(el) { el.style.fontSize = ''; const r = el.clientWidth / el.scrollWidth; if (r < 1) el.style.fontSize = `${parseFloat(getComputedStyle(el).fontSize) * r * .995}px`; }
function popUp(t) {
  const i = EV.findLastIndex((e) => e.t0 <= t);
  if (i < 0 || t >= S.end) { pop.style.opacity = 0; return; }
  const ev = EV[i]; let j = i; while (j > 0 && EV[j - 1].g === ev.g) j--;
  if (i !== shownEv) {
    shownEv = i; popK.textContent = ev.k; popT.textContent = ev.t; popN.textContent = ev.n;
    popC.innerHTML = (ev.c || []).map((c) => `<span>${c}</span>`).join(''); pop.classList.toggle('nochip', !CHIPPED.has(ev.g)); fit(popT); fit(popN);
  }
  const ga = t - EV[j].t0, a = t - ev.t0, k = back(ga / .34);
  pop.style.opacity = (smooth(ga / .1) * (1 - smooth((t - S.end + .5) / .25))).toFixed(3);          // the last card leaves as the push-in settles
  pop.style.transform = `translateY(${((1 - k) * 2.2).toFixed(3)}vh) scale(${(.9 + .1 * k).toFixed(4)})`;
  const sw = i === j ? 1 : smooth(a / .09), ty = i === j ? 0 : (1 - easeOut(a / .17)) * 1.1;
  for (const el of ev.hold ? [popC] : [popT, popN, popC]) { el.style.opacity = sw.toFixed(3); el.style.transform = `translateY(${ty.toFixed(3)}vh)`; }
  if (ev.hold) for (const el of [popT, popN]) { el.style.opacity = 1; el.style.transform = ''; }
}

window.__total = T;
window.__cues = { T, BEAT, BEAT0, BAR0, S, cards: EV.map((e) => ({ t: +e.t0.toFixed(3), g: e.g, title: e.t })), cuts: SHOTS.map((x) => +x.t0.toFixed(3)) };   // tools/reelmix.py reads this
window.__rf = async (t) => {
  // the opening: the sign presses flat, the brick gives way to paper, the camera settles
  const depth = 1 - smooth((t - .75) / .5), brickA = 1 - smooth((t - 1.05) / .7), ink = smooth((t - 1.1) / .65);
  face.style.color = `rgb(${[251, 248, 242].map((c) => Math.round(c + (20 - c) * ink)).join(',')})`;
  sign.style.visibility = t > 1.86 ? 'hidden' : 'visible'; wall.style.opacity = brickA;
  rets.forEach((u, i) => u.setAttribute('transform', `translate(${((RET - i) * .5 * depth).toFixed(2)} ${((RET - i) * .62 * depth).toFixed(2)})`));
  sh.setAttribute('transform', `translate(${(6 * depth).toFixed(2)} ${(7.5 * depth).toFixed(2)})`); sh.style.opacity = .55 * depth;
  $('wrap').style.transform = `scale(${(1 + .05 * (1 - smooth(t / 2.2))).toFixed(5)})`;
  if (t < S.plan + .2) story.draw(prog(t));
  // the picture canvas
  const ops = picture(t); await Promise.all(ops.map((o) => load(o.url).p));
  if (ops.length) { ctx.globalAlpha = 1; for (const o of ops) draw(o); }
  cnv.style.opacity = !ops.length ? 0 : t < S.plan ? smooth((t - S.lapse) / .16) : 1;
  const keep = new Set(ops.map((o) => o.url)); for (const u of cache.keys()) if (u.includes('/lotwork/frames/') && !keep.has(u)) cache.delete(u);
  // the plan, the furniture, the words
  const planA = smooth((t - S.plan) / .16) * (1 - smooth((t - S.inside) / .16)), real = t >= S.lapse - .3;
  $('plan').style.opacity = planA; $('plan-svg').style.transform = `scale(${(1.035 - .035 * easeOut((t - S.plan) / (S.inside - S.plan))).toFixed(5)})`;
  const endK = smooth((t - S.end + .15) / .45);
  $('shade').style.opacity = real ? (.5 * smooth((t - S.lapse + .3) / .5) * (1 - planA) + .45 * smooth((t - S.end + .3) / .5)).toFixed(3) : 0;
  $('hud').style.opacity = (smooth((t - 3.0) / .3) * (1 - smooth((t - 11.9) / .5))).toFixed(3);
  $('tag').style.opacity = (smooth((t - S.lapse + .2) / .3) * (1 - planA)).toFixed(3);
  $('end').style.opacity = endK.toFixed(3); $('end').style.transform = `translateY(${((1 - easeOut((t - S.end + .15) / .6)) * 1.6).toFixed(3)}vh)`;
  wm.style.opacity = (.5 * smooth((t - 2.1) / .5) + .45 * smooth((t - S.end) / .6)).toFixed(3);
  wm.style.transform = `scale(${(1 + .3 * smooth((t - S.end) / .7)).toFixed(4)})`;
  popUp(t);
};
window.__size = () => place();
place();
const STILLS = [...SHOTS.map((s) => s.url)];
Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode().catch(() => {})), ...STILLS.map((u) => load(u).p)]).then(async () => { await window.__rf(0); window.__ready = true; });
