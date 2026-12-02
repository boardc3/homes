// "On a real lot": the owner's site photographs, the clearing at golden hour, two Homable houses built in it, and a
// push in to one finished home. Two drivers share the layers and the build (src/lotbuild.js):
//   the site   four beats on scroll, made of stills and transforms only, so it stays smooth on any device:
//              the lot (a quick push into the clearing) · both houses going up in one move · the finished homes ·
//              in to one home, and the price
//   the film   (lotfilm.html, recorded frame by frame) the clock drives it, with a caption for every build step,
//              and every moving picture is a frame sequence
//   layers, bottom to top:  path photo · [film: sequence A] · clearing photo · golden-hour plate (+ a living loop of it)
//                           · [three.js build] · two finished homes · [film: sequence B] · one home (+ a living loop of it)
import { initLotBuild, stageAt, encAt, B_STAKE, B_FRAME1 } from './lotbuild.js';
import { stages, N } from './scene.js';

const clamp = (k) => Math.min(1, Math.max(0, k));
const smooth = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
const two = (n) => String(n).padStart(2, '0');
const seg = (q, r) => clamp((q - r[0]) / (r[1] - r[0]));

/* ---------------------------------------------------------------- timelines (progress 0..1) */
// the film
export const Q = { P1: [0, .04], A1: [.04, .16], P2: [.16, .19], A2: [.19, .29], BUILD: [.29, .73], REAL: [.73, .80], PUSH: [.80, .93], HOME: [.93, 1] };
// the site: IN = the push from the path photo into the clearing, GOLD = midday gives way to golden hour, BUILD = stake-out to finished
// model, REAL = the photograph of the two homes arrives, PUSH = in to the red-brick house, HOME = the price
export const QS = { IN: [.03, .13], GOLD: [.12, .18], BUILD: [.15, .60], REAL: [.60, .70], PUSH: [.74, .90], HOME: [.90, 1] };
// where the close-up sits inside the wide frame, as fractions of the 16:9 frame: the site's push in is a zoom of the wide still onto it
const HOME_RECT = { x: 239.75 / 5461, y: 566 / 3072, w: 2857.5 / 5461, h: 1608 / 3072 };
// where the site's picture looks, as a fraction of the frame's width: the path, the red-brick house (left), the travertine house (right), the close-up.
// On a wide screen the whole frame is in view and these only nudge it; on a phone the frame is cropped to under half its width and they are the shot.
const LOOK = { lot: .46, left: .30, right: .76, home: .52, y: .52 };
const lerp = (a, b, k) => a + (b - a) * k;
const ENC_CAP = [
  ['Deck', 'Porcelain pavers on the platform: a deck all the way round each house.'],
  ['Glass', 'Glass on every outside wall. Two bedrooms in the wide wing, one long living room behind the patio.'],
  ['Roofs', 'A shed roof over the bedrooms, a gable over the living room, a canopy over the patio.'],
  ['The feature wall', 'Same house, two finishes: red brick on the left, travertine on the right.'],
];
const SITE_CAP = [
  ['The lot', 'Any lot will do.', 'This one is real: a hillside lot, with a clearing past the scrub at the foot of the hill.'],
  ['The build', 'Two frames go up together.', 'Staked out in string, then the same steel steps and the same four layers: deck, glass, roofs, the feature wall.'],
  ['Home', 'Two homes, one clearing.', 'Same house, two finishes: red brick on the left, travertine on the right.'],
];

class Seq {                                                   // a run of frames, loaded lazily, drawn from whatever is ready (film only)
  constructor(pattern, n, pad = 3, base = 0) { this.n = n; this.url = (i) => pattern.replace('#', String(i + base).padStart(pad, '0')); this.img = new Array(n); this.ok = new Array(n).fill(false); this.pr = new Array(n); }
  idx(u) { return Math.round(clamp(u) * (this.n - 1)); }
  load(i) {
    if (!this.pr[i]) { const im = new Image(); im.decoding = 'async'; im.src = this.url(i); this.img[i] = im; this.pr[i] = im.decode().then(() => { this.ok[i] = true; }, () => {}); }
    return this.pr[i];
  }
  at(i) { return this.ok[i] ? this.img[i] : null; }
  best(u, reach = 3) { const i = this.idx(u); for (let d = 0; d <= reach; d++) for (const j of d ? [i - d, i + d] : [i]) if (j >= 0 && j < this.n && this.ok[j]) return this.img[j]; return null; }
}

// a living loop made seamless: the clip's last K frames are cross-faded into its first K, so the loop is N - K frames long
const LOOP_N = 120, LOOP_K = 14, LOOP_L = LOOP_N - LOOP_K;
const loopAt = (sec) => { const f = (Math.floor(sec * 24) + LOOP_K) % LOOP_L; return f < LOOP_K ? [[f + LOOP_L, 1], [f, (f + 1) / (LOOP_K + 1)]] : [[f, 1]]; };

export function initLot(opt = {}) {
  const film = !!opt.film, $ = (id) => document.getElementById(id);
  const sec = $('lot'); if (!sec) return null;
  const stage = $('lot-stage'), frame = $('lot-frame'), stick = sec.querySelector('.lot-sticky');
  const el = { p1: $('lot-p1'), p2: $('lot-p2'), golden: $('lot-golden'), goldenLive: $('lot-golden-live'), two: $('lot-two'), home: $('lot-home'), homeLive: $('lot-home-live'),
    seqA: $('lot-seq-a'), seqB: $('lot-seq-b'), canvas: $('lot-canvas'), cap: $('lot-cap'), end: $('lot-end'), shade: $('lot-shade'), tag: $('lot-tag'), bar: $('lot-bar') };
  let bw = 16, bh = 9, fw = 16, fh = 9, vw0 = 0, vh0 = 0, build = null, seq = null, dirty = true, keyA = '', keyB = '', lastCap = '';

  /* ---------- sizing: one 16:9 frame, cover-fitted on wide screens, a full-width band on tall ones.
     The height is the pinned box's own (100svh), which does not change when a phone's toolbar slides away, so nothing re-lays-out mid-scroll. */
  const viewH = () => (!film && stick && stick.offsetHeight) || innerHeight;
  function layout() {
    const vw = innerWidth, vh = viewH(), wide = film || vw / vh >= 1.5; vw0 = vw; vh0 = vh;
    sec.classList.toggle('lot-band', !wide);
    // tall screens: a band under the header, as tall as leaves room for the words (never shorter than 16:9, never taller than 4:5), with the
    // picture cropped to it. The crop is what makes the houses big enough to read on a phone; draw() chooses where it looks.
    bw = vw; bh = wide ? vh : Math.round(Math.min(vw * 1.25, Math.max(vw * 9 / 16, vh - 58 - 290)));
    stage.style.width = bw + 'px'; stage.style.height = bh + 'px'; sec.style.setProperty('--lbh', bh + 'px');
    sec.classList.toggle('lot-over', !wide && vh - (58 + bh + 14) < 200);
    if (bw / bh > 16 / 9) { fw = bw; fh = bw * 9 / 16; } else { fh = bh; fw = bh * 16 / 9; }
    Object.assign(frame.style, { left: (bw - fw) / 2 + 'px', top: (bh - fh) / 2 + 'px', width: fw + 'px', height: fh + 'px' });
    if (film) for (const c of [el.seqA, el.seqB]) { c.width = Math.round(fw); c.height = Math.round(fh); }
    if (build) build.size(fw, fh);
    keyA = keyB = ''; dirty = true;
  }

  /* ---------- small helpers: opacity and transform without churn, a canvas that mixes up to two frames */
  const show = (e, a) => { const v = a <= .002 ? '0' : a >= .998 ? '1' : a.toFixed(3); if (e._o !== v) { e.style.opacity = v; e._o = v; } };
  const move = (e, t) => { if (e._t !== t) { e.style.transform = t; e._t = t; } };
  function paint(ctx, cnv, list, prev) {                      // list: [[img, alpha], …] bottom first; returns the key it drew
    const key = list.map(([im, a]) => im.src + '@' + a.toFixed(2)).join('|'); if (key === prev) return key;
    ctx.globalAlpha = 1; let first = true;
    for (const [im, a] of list) { if (!first && a <= .004) continue; ctx.globalAlpha = first ? 1 : a; ctx.drawImage(im, 0, 0, cnv.width, cnv.height); first = false; }
    return key;
  }
  function words(cap, pop) {
    const key = cap.join('|'); if (key === lastCap) return; lastCap = key;
    $('lot-k').textContent = cap[0]; $('lot-t').textContent = cap[1]; $('lot-n').textContent = cap[2];
    if (pop) { el.cap.classList.remove('in'); void el.cap.offsetWidth; el.cap.classList.add('in'); }
  }

  /* ================================================================ the film */
  if (film) {
    const ctxA = el.seqA.getContext('2d'), ctxB = el.seqB.getContext('2d');
    const caption = (q, b) => {
      if (q < Q.A1[0] + (Q.A1[1] - Q.A1[0]) * .55) return ['The lot', 'Any lot will do.', 'This one is real: a hillside lot, photographed on a phone from the path.'];
      if (q < Q.A2[0] + (Q.A2[1] - Q.A2[0]) * .45) return ['The clearing', 'Find the level ground.', 'Past the scrub there is a clearing at the foot of the hill. This is where they go.'];
      if (q < Q.BUILD[0]) return ['Golden hour', 'Cleared by evening.', 'Brush cut back, grass mown. No slab to pour: each house stands on its own steel legs.'];
      if (q < Q.BUILD[1]) {
        if (b < B_STAKE) return ['Stake out', 'Two footprints.', 'Marked out in string, each turned to face the clearing and the evening sun.'];
        if (b < B_FRAME1) { const s = stageAt(b); return [`Frame · ${two(s)} of ${N - 1}`, stages[s].title, 'Both frames go up together, step for step.']; }   // the film stands alone: it never points at a page
        const e = encAt(b); return [`Enclosure · ${two(e + 1)} of 04`, ENC_CAP[e][0], ENC_CAP[e][1]];
      }
      return ['Home', 'Two homes, one clearing.', 'Same house, two finishes: red brick on the left, travertine on the right.'];
    };
    // the frame for a given progress.  clk = { tb, td }: seconds into the two living loops
    const draw = (q, clk) => {
      const a1 = seg(q, Q.A1), p2 = seg(q, Q.P2), a2 = seg(q, Q.A2), b = seg(q, Q.BUILD), r = seg(q, Q.REAL), c = seg(q, Q.PUSH), h = seg(q, Q.HOME);
      const inA1 = q >= Q.A1[0] && q < Q.A2[0], inA2 = q >= Q.A2[0] && q < Q.BUILD[0], built = q >= Q.BUILD[0];
      // lower sequence: site photo → the clearing → golden hour → the living plate
      const A = [];
      if (inA1) { const f = seq.a1.best(a1); if (f) { A.push([f, 1]); const g = p2 > .4 && seq.a2.best(0); if (g) A.push([g, smooth((p2 - .4) / .6)]); } }
      else if (inA2) { const f = seq.a2.best(a2); if (f) A.push([f, 1]); }
      else if (built) { const f = seq.a2.best(1); if (clk.tb < .3 && f) A.push([f, 1]); for (const [i, al] of loopAt(clk.tb)) { const g = seq.b.at(i); if (g) A.push([g, A.length && al === 1 ? smooth(clk.tb / .3) : al]); } }
      if (A.length) keyA = paint(ctxA, el.seqA, A, keyA);
      show(el.seqA, A.length ? 1 : 0); show(el.p1, q < Q.A2[0] ? 1 : 0);
      move(el.p1, A.length || q < Q.A1[0] ? '' : `scale(${(1 + .6 * a1 * a1).toFixed(4)})`);
      show(el.p2, 0); show(el.golden, 0);
      // the build, then the finished homes dissolve in over it
      const showBuild = built && r < .75;
      if (showBuild) build.draw(b);
      show(el.canvas, showBuild ? 1 : 0);
      const C = [];
      if (q >= Q.PUSH[0]) { const f = seq.c.best(c), g = h > 0 && seq.d.best(clamp(clk.td * 24 / 120)); if (f && !(g && clk.td >= .3)) C.push([f, 1]); if (g) C.push([g, C.length ? smooth(clk.td / .3) : 1]); }
      if (C.length) keyB = paint(ctxB, el.seqB, C, keyB);
      show(el.seqB, C.length ? 1 : 0);
      show(el.two, q >= Q.REAL[0] && h < .3 ? smooth(r / .6) : 0); show(el.home, 0);
      // words
      const endK = smooth((h - .12) / .4);
      show(el.shade, smooth(h / .45) * .95); show(el.end, endK); show(el.cap, 1 - smooth(h / .12));
      words(caption(q, b), false);
      el.tag.textContent = q < Q.A2[0] + (Q.A2[1] - Q.A2[0]) * .4 ? 'Site photograph' : 'Conceptual rendering';
      el.bar.style.transform = `scaleX(${q})`;
    };
    document.documentElement.classList.add('lot-film');
    seq = Object.fromEntries(Object.entries(opt.seq).map(([k, v]) => [k, new Seq(v.pattern, v.n, 4, 1)]));
    build = initLotBuild(el.canvas, { record: true });
    layout();
    const ensure = (q, clk) => {                               // the frames draw() will ask for at this instant
      const need = [], want = (s, u) => need.push(s.load(s.idx(u)));
      if (q >= Q.A1[0] && q < Q.A2[0]) { want(seq.a1, seg(q, Q.A1)); want(seq.a2, 0); }
      if (q >= Q.A2[0] && q < Q.BUILD[0]) want(seq.a2, seg(q, Q.A2));
      if (q >= Q.BUILD[0]) { want(seq.a2, 1); for (const [i] of loopAt(clk.tb)) need.push(seq.b.load(i)); }
      if (q >= Q.PUSH[0]) { want(seq.c, seg(q, Q.PUSH)); if (q >= Q.HOME[0]) want(seq.d, clamp(clk.td * 24 / 120)); }
      return Promise.all(need);
    };
    return { draw, ensure, layout, ready: Promise.all([...sec.querySelectorAll('img')].map((i) => { i.loading = 'eager'; return i.decode().catch(() => {}); })) };
  }

  /* ================================================================ the site */
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ZOOM = 1 / HOME_RECT.w;                                // the wide still, magnified this much, is the close-up
  el.two.style.transformOrigin = `${(HOME_RECT.x / (1 - HOME_RECT.w) * 100).toFixed(3)}% ${(HOME_RECT.y / (1 - HOME_RECT.h) * 100).toFixed(3)}%`;
  let active = false, lastB = -1;
  function live(v, on) {                                       // the living loops play only while their picture is up
    if (reduce) return;
    if (on) { if (!v.src) { v.src = v.dataset.src; v.addEventListener('playing', () => { v.classList.add('playing'); dirty = true; }, { once: true }); } if (v.paused) v.play().catch(() => {}); }
    else if (v.src && !v.paused) v.pause();
  }
  function draw(q) {
    const z = seg(q, QS.IN), zs = smooth(z), g = smooth(seg(q, QS.GOLD)), b = seg(q, QS.BUILD), r = seg(q, QS.REAL), c = seg(q, QS.PUSH), cs = smooth(c), h = seg(q, QS.HOME);
    // where the picture looks: over to the red-brick house as the light turns, across to the travertine one mid-build, back and in for the close-up;
    // when the whole frame fits the screen it eases in a little (1.1×) for the build instead
    const V = bw / fw, Z = 1 + .1 * smooth((V - .9) / .1) * smooth(seg(q, [.12, .24])) * (1 - cs);
    const fx = lerp(lerp(lerp(LOOK.lot, LOOK.left, smooth(seg(q, [.12, .2]))), LOOK.right, smooth(seg(b, [.52, .63]))), LOOK.home, cs);
    const mx = Math.max(0, (fw * Z - bw) / 2), my = Math.max(0, (fh * Z - bh) / 2);
    const tx = Math.max(-mx, Math.min(mx, -(fx - .5) * fw * Z)), ty = Math.max(-my, Math.min(my, -(LOOK.y - .5) * fh * Z));
    move(frame, `translate3d(${tx.toFixed(1)}px,${ty.toFixed(1)}px,0) scale(${Z.toFixed(4)})`);
    // 1 · the lot: the path photograph pushes into the scrub and dissolves into the clearing, which turns to golden hour
    show(el.p1, z < 1 ? 1 : 0); move(el.p1, z > 0 && z < 1 ? `scale(${Math.pow(1.7, zs).toFixed(4)})` : '');
    show(el.p2, g < 1 ? smooth((z - .3) / .5) : 0); move(el.p2, z < 1 ? `scale(${(1.12 - .12 * zs).toFixed(4)})` : '');
    show(el.golden, r < 1 ? g : 0);
    // 2 · the build: both houses, stake-out to finished model, one continuous move
    const building = q >= QS.BUILD[0] && r < 1 && !!build;
    if (building && (b !== lastB || dirty)) { build.draw(b); lastB = b; }
    show(el.canvas, building ? 1 : 0);
    // 3 · the finished homes dissolve in over the model, 4 · then the picture closes in on the red-brick house
    show(el.two, q >= QS.REAL[0] && c < 1 ? smooth(r / .8) : 0); move(el.two, c > 0 && c < 1 ? `scale(${Math.pow(ZOOM, cs).toFixed(4)})` : '');
    const homeA = smooth((c - .72) / .28); show(el.home, homeA);
    // the living loops: grass and light move a little under the build, and in the last picture
    const goldLive = active && b > .04 && r < 1; live(el.goldenLive, goldLive); show(el.goldenLive, goldLive && r < .85 && el.goldenLive.classList.contains('playing') ? 1 : 0);
    const homeLive = active && homeA >= 1; live(el.homeLive, homeLive); show(el.homeLive, homeLive && el.homeLive.classList.contains('playing') ? 1 : 0);
    // words: three captions, then the price
    const endK = smooth((h - .05) / .5);
    show(el.shade, smooth(h / .5) * .95); show(el.end, endK); el.end.classList.toggle('on', endK > .5);
    show(el.cap, 1 - smooth((c - .45) / .3));
    words(SITE_CAP[q < QS.GOLD[0] + .03 ? 0 : q < QS.REAL[0] + .03 ? 1 : 2], true);
    const tag = g < .5 ? 'Site photograph' : 'Conceptual rendering'; if (el.tag._s !== tag) { el.tag.textContent = tag; el.tag._s = tag; }
    el.bar.style.transform = `scaleX(${q.toFixed(4)})`;
  }

  const progress = () => { const r = sec.getBoundingClientRect(), len = sec.offsetHeight - vh0; return clamp(-r.top / len); };
  const ready = () => {                                        // the build and the stills, made ready before they are needed
    if (!build) { build = initLotBuild(el.canvas, { sharp: 1.1 }); build.size(fw, fh); dirty = true; }
    for (const im of [el.p2, el.golden, el.two, el.home]) if (!im._d) { im._d = true; im.loading = 'eager'; if (im.decode) im.decode().catch(() => {}); }
  };
  let target = 0, shown = -1, last = -2, then = 0;
  function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.min(.1, Math.max(.001, (now - then) / 1000)); then = now;
    if (!active) return;
    target = progress();
    if (shown < 0 || reduce) shown = target; else shown += (target - shown) * (1 - Math.exp(-dt / .07));       // a short glide after the scroll, the same at any refresh rate
    if (Math.abs(target - shown) < .0004) shown = target;
    if (shown !== last || dirty) { draw(shown); last = shown; dirty = false; }
  }
  new IntersectionObserver((es) => {
    active = es.some((e) => e.isIntersecting);
    if (active) { ready(); dirty = true; } else { live(el.goldenLive, false); live(el.homeLive, false); }
  }, { rootMargin: '100% 0px' }).observe(sec);
  // build the two houses while the page is idle, so reaching the section costs nothing
  const idle = window.requestIdleCallback || ((f) => setTimeout(f, 1200));
  addEventListener('load', () => idle(() => { if (!build) { build = initLotBuild(el.canvas, { sharp: 1.1 }); build.size(fw, fh); dirty = true; } }, { timeout: 4000 }), { once: true });
  // the film, in a lightbox
  const dlg = $('lot-film'), fv = dlg && dlg.querySelector('video');
  if (dlg) {
    $('lot-play').addEventListener('click', () => { if (!fv.src) fv.src = fv.dataset.src; dlg.showModal(); fv.currentTime = 0; fv.play().catch(() => {}); });
    dlg.addEventListener('close', () => fv.pause());
    dlg.addEventListener('click', (ev) => { if (ev.target === dlg || ev.target.closest('[data-close]')) dlg.close(); });
  }
  addEventListener('resize', () => { if (innerWidth !== vw0 || viewH() !== vh0) layout(); });
  layout(); draw(0); requestAnimationFrame(tick);
  return { draw, layout };
}
