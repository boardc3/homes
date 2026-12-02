// Scroll-driven story: bare ground → steel frame → enclosure → a real place in the wild.
// Everything is a pure function of scroll progress, so scrolling up un-builds just as smoothly.
import * as THREE from 'three';
import { buildModel, bake, hexGeo, stages, dims, N, fmt } from './scene.js';
import LOGO from './data/logo.json';
import bo from './data/buildout.json';

const clamp = (k) => Math.min(1, Math.max(0, k));
const ease = (k) => 1 - Math.pow(1 - clamp(k), 3);
const smooth = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
const lerp = (a, b, t) => a + (b - a) * t;
const D2R = Math.PI / 180;

/* ---------------------------------------------------------------- timeline (progress 0..1) */
const P_LOGO = .042;                   // 0 → P_LOGO: the HOMABLE logo lies down and becomes the staked footprint
const P_FRAME0 = .06, P_FRAME1 = .60, P_ENC1 = .80, P_CAM = .88, P_REAL0 = .86, P_REAL1 = .93, P_DUSK0 = .955, P_DUSK1 = .99;
const SPAN = (P_FRAME1 - P_FRAME0) / (N - 1);
const stageStart = (s) => P_FRAME0 + (s - 1) * SPAN;
const ENC = [                         // enclosure layers, in build order
  { key: 'deck',  kinds: ['deck', 'floor'], t: 'Deck', n: `A deck all the way round: ${fmt(dims.total)} sq ft of platform, ${fmt(dims.gray)} of it indoors. Porcelain pavers outside, stone and tile within.` },
  { key: 'walls', kinds: ['glass', 'wall', 'door', 'idoor'], t: 'Glass', n: 'Every outside wall is glass, because daylight is the one finish that costs nothing. Inside, a hall with its own door to each bedroom, and a bathroom at the end.' },
  { key: 'roofs', kinds: ['roof'], t: 'Roofs', n: 'A pitched gable over the living wing, a tall shed roof over the bedrooms, deep overhangs to keep the sun off the glass.' },
  { key: 'spine', kinds: ['spine'], t: 'The brick wall', n: 'The columns that carry it all, wrapped in a 40 in. wall of brick, with an arch at each end so the deck runs all the way round.' },
];
const ENC_SPAN = (P_ENC1 - P_FRAME1) / ENC.length;
export const TL = { P_LOGO, P_FRAME0, P_FRAME1, P_ENC1, P_CAM, P_REAL0, P_REAL1, P_DUSK0, P_DUSK1 };   // for films that drive the story from a clock (src/reel.js)

/* ---------------------------------------------------------------- camera keyframes */
// spherical around a target (three coords): th = azimuth from south (+z) toward east (+x)
const CAM_A = { pos: [760, 120, -880], tgt: [-10, 95, 0], fov: 40 };    // = refs/A_lake_ne (photoreal hero)
const aRel = [CAM_A.pos[0] - CAM_A.tgt[0], CAM_A.pos[1] - CAM_A.tgt[1], CAM_A.pos[2] - CAM_A.tgt[2]];
const A_R = Math.hypot(...aRel), A_TH = Math.atan2(aRel[0], aRel[2]) / D2R, A_EL = Math.asin(aRel[1] / A_R) / D2R;
const KEYS = [
  { p: 0,        th: 18,   el: 40,   r: 1950, tx: 0,   ty: 30, fov: 30 },
  { p: P_FRAME0, th: 26,   el: 34,   r: 1760, tx: 0,   ty: 45, fov: 30 },
  { p: P_FRAME1, th: 92,   el: 27,   r: 1560, tx: 0,   ty: 70, fov: 31 },
  { p: P_ENC1,   th: 122,  el: 13,   r: 1380, tx: -5,  ty: 85, fov: 36 },
  { p: P_CAM,    th: A_TH, el: A_EL, r: A_R,  tx: -10, ty: 95, fov: 40 },
  { p: 1,        th: A_TH, el: A_EL, r: A_R,  tx: -10, ty: 95, fov: 40 },
];
function camAt(p) {
  let i = 0; while (i < KEYS.length - 2 && p > KEYS[i + 1].p) i++;
  const a = KEYS[i], b = KEYS[i + 1], k = smooth((p - a.p) / (b.p - a.p));
  const o = {}; for (const key of ['th', 'el', 'r', 'tx', 'ty', 'fov']) o[key] = lerp(a[key], b[key], k);
  return o;
}

// opt.preview: no scrolling, the caller draws frames with the returned draw(p) (the share video, preview.html).
// opt.center: the logo starts centred in the frame (height opt.logoH × frame height) instead of right of the headline.
// opt.shift(p): a fraction of the frame width to slide the 3D build to the right at progress p (must be 0 once the photograph is in).
export function initStory(opt = {}) {
  const DUM = document.createElement('div');                 // stands in for page furniture the preview page doesn't have
  const $ = (id) => document.getElementById(id) || DUM;
  const sec = document.getElementById('story'), stick = sec && sec.querySelector('.sticky');
  // the height everything is laid out to: the pinned box's own (100svh), which does not change when a phone's toolbar slides away mid-scroll
  const viewH = () => (!opt.preview && stick && stick.offsetHeight) || innerHeight;
  let vw0 = 0, vh0 = 0;
  const box = document.getElementById('stage-box');
  const canvas = document.getElementById('story-canvas');
  if (!document.getElementById('morph')) canvas.insertAdjacentHTML('afterend',
    `<svg id="morph" aria-hidden="true"><polygon id="mo-out" points="${LOGO.outline.map((q) => q.join(',')).join(' ')}" fill="none" stroke="#141414" stroke-linejoin="miter" stroke-miterlimit="12"/>` +
    `<line id="mo-line" stroke="#141414"/><g id="mo-text" fill="#141414">${LOGO.text}</g></svg>`);
  const PLACES = { laguna: ['laguna-day', 'laguna-dusk'], lake: ['lake-day', 'lake-dusk'] };
  let place = 'laguna';
  const imgs = Object.fromEntries(Object.entries(PLACES).map(([k, [d, n]]) => [k, [$(d), $(n)]]));
  const placeSeg = $('place');
  placeSeg.addEventListener('click', (ev) => {
    const b = ev.target.closest('button'); if (!b) return; place = b.dataset.place;
    [...placeSeg.children].forEach((x) => x.setAttribute('aria-pressed', x === b)); lastKey = ''; dirty = true;
  });

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  if (window.__dbg) (window.__gl = window.__gl || []).push(renderer);               // tests read renderer.info from here
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(30, 16 / 9, 10, 20000);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb8b2a2, 1.05));
  const sun = new THREE.DirectionalLight(0xffffff, 1.25); sun.position.set(-500, 900, 700); scene.add(sun);
  const fill = new THREE.DirectionalLight(0xffffff, .35); fill.position.set(600, 300, -400); scene.add(fill);
  const grid = new THREE.GridHelper(4000, 34, 0xb4af9f, 0xd7d2c4); grid.position.y = -.8; scene.add(grid);
  const m = buildModel(); scene.add(m.root);
  for (const pp of m.per) pp.bake = bake(m.root, pp.items.map((it) => { it.key = it.base.getHexString() + (it.flat ? 'k' : ''); return it; }));   // a finished stage is drawn merged

  // footprint stake-out
  const W = dims.xmax - dims.xmin, D = dims.ymax - dims.ymin;
  const fp = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-W / 2, .3, D / 2), new THREE.Vector3(W / 2, .3, D / 2), new THREE.Vector3(W / 2, .3, -D / 2), new THREE.Vector3(-W / 2, .3, -D / 2)]),
    new THREE.LineDashedMaterial({ color: 0x1f6f8b, dashSize: 14, gapSize: 9, transparent: true, opacity: 0 }));
  fp.computeLineDistances(); scene.add(fp);
  const SX = 311 - (dims.xmin + dims.xmax) / 2;                       // centre line of the 40 in. brick wall
  const wl = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(SX, .4, -D / 2), new THREE.Vector3(SX, .4, D / 2)]),
    new THREE.LineDashedMaterial({ color: 0x9b3e2b, dashSize: 14, gapSize: 9, transparent: true, opacity: 0 }));
  wl.computeLineDistances(); scene.add(wl);
  grid.material.transparent = true;

  // the logo morph: outline → footprint, centre line → the brick wall, the name fades away
  const mo = $('morph'), moOut = $('mo-out'), moLine = $('mo-line'), moText = $('mo-text');
  const [LW, LH] = LOGO.vb, LO = LOGO.outline, LC = LOGO.cline;
  const FP = [[-W / 2, D / 2], [-W / 2, -D / 2], [SX, -D / 2], [W / 2, -D / 2], [W / 2, D / 2]];   // BL, EL, apex, ER, BR
  const FC = [[SX, -D / 2], [SX, D / 2]];
  const v3 = new THREE.Vector3();
  const toScreen = ([x, z]) => { v3.set(x, .3, z).project(cam); return [(v3.x + 1) / 2 * bw, (1 - v3.y) / 2 * bh]; };
  const mix = (a, b, t) => a + (b - a) * t;
  const mixCol = (a, b, t) => '#' + [0, 2, 4].map((i) => Math.round(mix(parseInt(a.substr(i + 1, 2), 16), parseInt(b.substr(i + 1, 2), 16), t)).toString(16).padStart(2, '0')).join('');
  function logoRect() {                                     // where the logo stands before it lies down
    const wide = !document.documentElement.classList.contains('tall');
    if (opt.center) { const Hs = Math.min(bh * (opt.logoH || .5), bw * .4); return { sc: Hs / LH, cx: bw / 2, cy: bh / 2, LW, LH }; }
    const Hs = wide ? Math.min(bh * .44, bw * .28) : Math.min(bh * .56, bw * .62);
    return { sc: Hs / LH, cx: wide ? bw * .72 : bw / 2, cy: bh * (wide ? .5 : .45), LW, LH };
  }
  function morph(p) {
    const fade = 1 - smooth((p - P_LOGO) / .012);
    mo.style.opacity = fade; mo.style.visibility = fade > .001 ? 'visible' : 'hidden';
    if (fade <= .001) return;
    const r = logoRect(), sc = r.sc, cx = r.cx, cy = r.cy;
    const L = ([u, v]) => [cx + (u - LW / 2) * sc, cy + (v - LH / 2) * sc];
    const k = smooth(clamp(p / P_LOGO)), kk = k * k * (3 - 2 * k);
    const P = LO.map((q, i) => { const a = L(q), b = toScreen(FP[i]); return [mix(a[0], b[0], kk), mix(a[1], b[1], kk)]; });
    const C = LC.map((q, i) => { const a = L(q), b = toScreen(FC[i]); return [mix(a[0], b[0], kk), mix(a[1], b[1], kk)]; });
    moOut.setAttribute('points', P.map((q) => q.map((n) => n.toFixed(1)).join(',')).join(' '));
    moLine.setAttribute('x1', C[0][0].toFixed(1)); moLine.setAttribute('y1', C[0][1].toFixed(1));
    moLine.setAttribute('x2', C[1][0].toFixed(1)); moLine.setAttribute('y2', C[1][1].toFixed(1));
    const w = mix(LOGO.sw * sc, 2.2, smooth(k / .8));
    moOut.setAttribute('stroke-width', w.toFixed(2)); moLine.setAttribute('stroke-width', w.toFixed(2));
    moOut.setAttribute('stroke', mixCol('#141414', '#1f6f8b', smooth((k - .55) / .45)));
    moLine.setAttribute('stroke', mixCol('#141414', '#9b3e2b', smooth((k - .4) / .5)));
    const [tx0, ty0] = L([0, 0]);
    moText.setAttribute('transform', `translate(${tx0.toFixed(1)} ${ty0.toFixed(1)}) scale(${sc.toFixed(4)})`);
    moText.style.opacity = 1 - smooth(k / .22);
  }

  // enclosure layers (same geometry as the photoreal references)
  const ENC_COL = { wall: '#ece8e0', deck: '#d6d0c4', floor: '#ece7dc', spine: '#9b3e2b', roof: '#4f5357', glass: '#9fc4d6', door: '#26272a', idoor: '#f1efe9' };
  const layers = ENC.map(() => []), order = [];
  for (const it of bo) {
    const li = ENC.findIndex((L) => L.kinds.includes(it.c)); if (li < 0) continue;
    const geo = hexGeo(it.v), glass = it.c === 'glass';
    const mat = new THREE.MeshStandardMaterial({ color: ENC_COL[it.c], roughness: .7, metalness: .05, transparent: true, opacity: 0, flatShading: true, side: THREE.DoubleSide, depthWrite: !glass });
    const lmat = new THREE.LineBasicMaterial({ color: 0x111111, transparent: true, opacity: 0 });
    const g = new THREE.Group(); g.add(new THREE.Mesh(geo, mat)); g.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 25), lmat));
    g.visible = false; scene.add(g);
    const part = { g, mat, lmat, glass, drop: it.c === 'roof' || it.c === 'spine', key: it.c, blend: glass, li }; layers[li].push(part); order.push(part);
  }
  { const baked = bake(scene, order); layers.forEach((L, li) => { L.bake = baked.filter((B) => B.part.li === li); }); }
  const STEEL = new THREE.Color('#1b1d20');
  const tmp = new THREE.Color();

  /* ---------- sizing: one virtual 16:9 frame, cover-fit on wide screens, banded on tall ones */
  let fw = 16, fh = 9, ox = 0, oy = 0, bw = 16, bh = 9;
  function layout() {
    const vw = innerWidth, vh = viewH(), wide = vw / vh >= 1.15; vw0 = vw; vh0 = vh;
    document.documentElement.classList.toggle('tall', !wide);
    if (wide) { bw = vw; bh = vh; } else { bw = vw; bh = Math.round(Math.min(vw * 9 / 16 * 1.5, vh * .46)); }
    box.style.width = bw + 'px'; box.style.height = bh + 'px';
    document.documentElement.style.setProperty('--bh', bh + 'px');
    if (bw / bh > 16 / 9) { fw = bw; fh = bw * 9 / 16; ox = 0; oy = (fh - bh) / 2; }
    else { fh = bh; fw = bh * 16 / 9; oy = 0; ox = (fw - bw) / 2; }
    renderer.setSize(bw, bh, false);
    mo.setAttribute('width', bw); mo.setAttribute('height', bh); mo.setAttribute('viewBox', `0 0 ${bw} ${bh}`);
    cam.aspect = fw / fh; cam.setViewOffset(fw, fh, ox, oy, bw, bh); cam.updateProjectionMatrix();
    dirty = true;
  }

  /* ---------- captions */
  const rail = $('rail'), chapters = [...rail.querySelectorAll('button')];
  const CH = [0, P_FRAME0, P_FRAME1, P_REAL0];
  chapters.forEach((b, i) => b.onclick = () => scrollToP(CH[i] + (i === 0 ? 0 : .012)));
  function scrollToP(p) {
    const top = sec.offsetTop + p * (sec.offsetHeight - vh0);
    scrollTo({ top, behavior: 'smooth' });
  }
  let lastKey = '', lastCi = -1;
  function caption(p) {
    let kick, title, note, chips = [];
    const two = (n) => String(n).padStart(2, '0');
    if (p < P_FRAME0) { kick = '01 Ground'; title = stages[0].title; note = stages[0].note; }
    else if (p < P_FRAME1) {
      const s = Math.min(N - 1, 1 + Math.floor((p - P_FRAME0) / SPAN)), st = stages[s];
      kick = `02 Frame · ${two(s)} of ${N - 1}`; title = st.title; note = st.note;
      if (st.l4) chips.push(`+${fmt(st.l4)} ft of 4 in. tube`); if (st.l3) chips.push(`+${fmt(st.l3)} ft of 3 × 2 in. tube`);
    } else if (p < P_REAL0) {
      const e = Math.min(ENC.length - 1, Math.floor((p - P_FRAME1) / ENC_SPAN));
      kick = `03 Enclosure · ${two(e + 1)} of ${two(ENC.length)}`; title = ENC[e].t; note = ENC[e].n;
    } else {
      const d = p >= P_DUSK0, L = place === 'laguna';
      kick = '04 Place'; title = L ? 'Laguna Beach' : 'Mountain lake';
      note = 'Same house, same $100,000. ' + (L ? 'This time on a coastal hillside, Catalina on the horizon.' : 'This time in a clearing by the water.');
    }
    const key = kick + title + place + note;
    if (key === lastKey) return; lastKey = key;
    $('cap-k').textContent = kick; $('cap-t').textContent = title; $('cap-n').textContent = note;
    $('cap-c').innerHTML = chips.map((c) => `<span>${c}</span>`).join('');
    const ci = p < P_FRAME0 ? 0 : p < P_FRAME1 ? 1 : p < P_REAL0 ? 2 : 3, cap = $('cap');
    if (ci !== lastCi) { lastCi = ci; cap.dataset.ch = ci; cap.classList.remove('in'); void cap.offsetWidth; cap.classList.add('in'); }   // the card arrives once a chapter; inside a chapter the words just change
    chapters.forEach((b, i) => { b.classList.toggle('on', i === ci); b.classList.toggle('done', i < ci); });
  }

  /* ---------- the frame for a given progress */
  let target = 0, shown = -1, dirty = true;
  function draw(p) {
    const encK = smooth((p - P_FRAME1) / (P_ENC1 - P_FRAME1));            // 0 → 1 across the enclosure
    // steel: build-up per stage, then diagram colours turn to black steel
    m.per.forEach((pp, si) => {
      if (si === 0) return;
      const t0 = stageStart(si), n = pp.items.length, done = p >= t0 + SPAN;
      if (done !== pp.done) { pp.done = done; for (const B of pp.bake) B.mesh.visible = B.lines.visible = done; if (done) for (const it of pp.items) it.g.visible = false; }
      if (done) {                                                           // the whole stage is in: one mesh a colour
        for (const B of pp.bake) { B.mat.opacity = 1; B.lmat.opacity = .9 * (1 - .6 * encK); tmp.copy(B.part.base); if (!B.part.flat) tmp.lerp(STEEL, encK); B.mat.color.copy(tmp); }
        return;
      }
      pp.items.forEach((it, k) => {
        const a = clamp(((p - t0) / SPAN - (n > 1 ? k / (n - 1) * .55 : 0)) / .45), e = ease(a);
        it.g.visible = a > .002;
        if (!it.g.visible) return;
        it.mat.opacity = e; it.lmat.opacity = e * .9 * (1 - .6 * encK);
        it.g.position.y = it.flat ? 0 : (1 - e) * 60;
        const keepCol = it.kind === 'floor' || it.kind === 'patio';
        tmp.copy(it.base); if (!keepCol) tmp.lerp(STEEL, encK); it.mat.color.copy(tmp);
        const live = p < P_FRAME1 && Math.min(N - 1, 1 + Math.floor((p - P_FRAME0) / SPAN)) === si;
        it.mat.emissive.set(live ? 0x7a8a96 : 0x000000); it.mat.emissiveIntensity = live ? .26 : 0;
      });
    });
    // enclosure layers
    layers.forEach((L, li) => {
      const t0 = P_FRAME1 + li * ENC_SPAN, n = L.length, done = p >= t0 + ENC_SPAN;
      if (done !== L.done) {
        L.done = done; if (done) for (const o of L) o.g.visible = false;
        for (const B of L.bake) { B.mesh.visible = B.lines.visible = done; B.mat.opacity = B.part.glass ? .5 : 1; B.lmat.opacity = B.part.glass ? .25 : .55; }
      }
      if (done) return;
      L.forEach((o, k) => {
        const a = clamp(((p - t0) / ENC_SPAN - (n > 1 ? k / (n - 1) * .4 : 0)) / .6), e = ease(a);
        o.g.visible = a > .002; if (!o.g.visible) return;
        o.mat.opacity = e * (o.glass ? .5 : 1); o.lmat.opacity = e * (o.glass ? .25 : .55);
        o.g.position.y = o.drop ? (1 - e) * 50 : 0;
      });
    });
    const land = smooth((p - P_LOGO + .006) / .012) * (1 - smooth((p - stageStart(2)) / SPAN));
    fp.material.opacity = .85 * land; wl.material.opacity = .9 * land;
    grid.material.opacity = smooth(p / P_LOGO);
    // camera
    const c = camAt(p), th = c.th * D2R, el = c.el * D2R;
    if (!opt.center && !document.documentElement.classList.contains('tall')) c.tx += -330 * (1 - smooth(p / P_FRAME0));
    cam.position.set(c.tx + Math.sin(th) * Math.cos(el) * c.r, c.ty + Math.sin(el) * c.r, Math.cos(th) * Math.cos(el) * c.r);
    cam.lookAt(c.tx, c.ty, 0);
    if (cam.fov !== c.fov) { cam.fov = c.fov; cam.updateProjectionMatrix(); }
    if (opt.shift) { cam.setViewOffset(fw, fh, ox - opt.shift(p) * bw, oy, bw, bh); cam.updateProjectionMatrix(); }   // films: slide the build aside to make room for the pop-ups
    renderer.render(scene, cam);
    morph(p);
    // photoreal
    const rk = smooth((p - P_REAL0) / (P_REAL1 - P_REAL0)), dk = smooth((p - P_DUSK0) / (P_DUSK1 - P_DUSK0));
    for (const [k, [d, n]] of Object.entries(imgs)) { d.style.opacity = k === place ? rk : 0; n.style.opacity = k === place ? dk : 0; }
    placeSeg.classList.toggle('show', p > P_REAL0 + .02);
    // counters
    let c4 = 0, c3 = 0;
    for (let i = 1; i < N; i++) {
      const k = ease((p - stageStart(i)) / SPAN), p4 = stages[i - 1].cum4 || 0, p3 = stages[i - 1].cum3 || 0;
      if (p >= stageStart(i)) { c4 = p4 + (stages[i].cum4 - p4) * k; c3 = p3 + (stages[i].cum3 - p3) * k; }
    }
    $('k4').textContent = fmt(c4); $('k3').textContent = fmt(c3);
    const fl = smooth((p - stageStart(3)) / SPAN);
    $('ka').textContent = fmt(dims.gray * fl);
    $('intro').style.opacity = 1 - smooth(p / .035);
    $('cap').style.opacity = smooth((p - .03) / .02);
    $('cue').style.opacity = 1 - smooth(p / .02);
    $('bar').style.transform = `scaleX(${p})`;
    caption(p);
  }

  function progress() {
    const r = sec.getBoundingClientRect(), len = sec.offsetHeight - vh0;
    return clamp(-r.top / len);
  }
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let then = 0;
  function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.min(.1, Math.max(.001, (now - then) / 1000)); then = now;
    target = progress();
    if (shown < 0 || reduce) shown = target;
    else shown += (target - shown) * (1 - Math.exp(-dt / .07));          // a short glide after the scroll, the same at any refresh rate
    if (Math.abs(target - shown) < .0004) shown = target;
    if (shown !== tick.last || dirty) { draw(shown); tick.last = shown; dirty = false; }
  }
  layout();
  if (opt.preview) return { draw, layout, logoRect, size: () => [bw, bh] };
  addEventListener('resize', () => { if (innerWidth !== vw0 || viewH() !== vh0) layout(); });
  requestAnimationFrame(tick);
}
