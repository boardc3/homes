// "On a real lot": the owner's site photographs, the clearing at golden hour, two Homable houses built in it with
// the same steps as the hero story, and a push in to one finished home.
// Everything is a pure function of progress q (0..1). On the site q is scroll position; for the film
// (lotfilm.html, recorded frame by frame) q comes from the clock and every moving picture is a frame sequence.
//   layers, bottom to top:  path photo · [sequence A: the moves into the clearing] · clearing photo · golden-hour plate
//                           (+ a living loop of it) · [three.js build] · two finished homes · [sequence B: the push in]
//                           · one home (+ a living loop of it)
import { initLotBuild, stageAt, encAt, B_STAKE, B_FRAME1 } from './lotbuild.js';
import { stages, N } from './scene.js';

const clamp = (k) => Math.min(1, Math.max(0, k));
const smooth = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
const two = (n) => String(n).padStart(2, '0');

/* ---------------------------------------------------------------- timeline (progress 0..1) */
export const Q = { P1: [0, .04], A1: [.04, .16], P2: [.16, .19], A2: [.19, .29], BUILD: [.29, .73], REAL: [.73, .80], PUSH: [.80, .93], HOME: [.93, 1] };
const seg = (q, r) => clamp((q - r[0]) / (r[1] - r[0]));
// where the close-up sits inside the wide frame, as fractions of the 16:9 frame (used when the push-in frames are not loaded)
const HOME_RECT = { x: 239.75 / 5461, y: 566 / 3072, w: 2857.5 / 5461, h: 1608 / 3072 };
const ENC_CAP = [
  ['Deck', 'Porcelain pavers on the platform: a deck all the way round each house.'],
  ['Glass', 'Glass on every outside wall. Two bedrooms in the wide wing, one long living room behind the patio.'],
  ['Roofs', 'A shed roof over the bedrooms, a gable over the living room, a canopy over the patio.'],
  ['The feature wall', 'Same house, two finishes: red brick on the left, travertine on the right.'],
];
// frame sequences on the site: subsampled WebP, two sizes (see tools/lotweb.py)
const WEB_SEQ = { a1: 31, a2: 25, c: 41 };

class Seq {                                                   // a run of frames, loaded lazily, drawn from whatever is ready
  constructor(pattern, n, pad = 3, base = 0) { this.n = n; this.url = (i) => pattern.replace('#', String(i + base).padStart(pad, '0')); this.img = new Array(n); this.ok = new Array(n).fill(false); this.pr = new Array(n); }
  idx(u) { return Math.round(clamp(u) * (this.n - 1)); }
  load(i) {
    if (!this.pr[i]) { const im = new Image(); im.decoding = 'async'; im.src = this.url(i); this.img[i] = im; this.pr[i] = im.decode().then(() => { this.ok[i] = true; }, () => {}); }
    return this.pr[i];
  }
  async preload(conc = 4) { let k = 0; const run = async () => { while (k < this.n) await this.load(k++); }; await Promise.all(Array.from({ length: conc }, run)); }
  at(i) { return this.ok[i] ? this.img[i] : null; }
  best(u, reach = 3) { const i = this.idx(u); for (let d = 0; d <= reach; d++) for (const j of d ? [i - d, i + d] : [i]) if (j >= 0 && j < this.n && this.ok[j]) return this.img[j]; return null; }
}

// a living loop made seamless: the clip's last K frames are cross-faded into its first K, so the loop is N - K frames long
const LOOP_N = 120, LOOP_K = 14, LOOP_L = LOOP_N - LOOP_K;
const loopAt = (sec) => { const f = (Math.floor(sec * 24) + LOOP_K) % LOOP_L; return f < LOOP_K ? [[f + LOOP_L, 1], [f, (f + 1) / (LOOP_K + 1)]] : [[f, 1]]; };

export function initLot(opt = {}) {
  const film = !!opt.film, $ = (id) => document.getElementById(id);
  const sec = $('lot'); if (!sec) return null;
  const stage = $('lot-stage'), frame = $('lot-frame');
  const el = { p1: $('lot-p1'), p2: $('lot-p2'), golden: $('lot-golden'), goldenLive: $('lot-golden-live'), two: $('lot-two'), home: $('lot-home'), homeLive: $('lot-home-live'),
    seqA: $('lot-seq-a'), seqB: $('lot-seq-b'), canvas: $('lot-canvas'), cap: $('lot-cap'), end: $('lot-end'), shade: $('lot-shade'), tag: $('lot-tag'), bar: $('lot-bar') };
  const ctxA = el.seqA.getContext('2d'), ctxB = el.seqB.getContext('2d');
  let bw = 16, bh = 9, fw = 16, fh = 9, build = null, seq = null, dirty = true, keyA = '', keyB = '', lastCap = '';

  /* ---------- sizing: one 16:9 frame, cover-fitted on wide screens, a full-width band on tall ones */
  function layout() {
    const vw = innerWidth, vh = innerHeight, wide = film || vw / vh >= 1.5;
    sec.classList.toggle('lot-band', !wide);
    bw = vw; bh = wide ? vh : Math.round(vw * 9 / 16);
    stage.style.width = bw + 'px'; stage.style.height = bh + 'px'; sec.style.setProperty('--lbh', bh + 'px');
    sec.classList.toggle('lot-over', !wide && vh - (58 + bh + 14) < 200);
    if (bw / bh > 16 / 9) { fw = bw; fh = bw * 9 / 16; } else { fh = bh; fw = bh * 16 / 9; }
    Object.assign(frame.style, { left: (bw - fw) / 2 + 'px', top: (bh - fh) / 2 + 'px', width: fw + 'px', height: fh + 'px' });
    const dpr = film ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    for (const c of [el.seqA, el.seqB]) { c.width = Math.round(fw * dpr); c.height = Math.round(fh * dpr); }
    if (build) build.size(fw, fh);
    keyA = keyB = ''; dirty = true;
  }

  /* ---------- small helpers: opacity without churn, a canvas that mixes up to two frames */
  const show = (e, a) => { const v = a <= .002 ? '0' : a >= .998 ? '1' : a.toFixed(3); if (e._o !== v) { e.style.opacity = v; e._o = v; } };
  function paint(ctx, cnv, list, prev) {                      // list: [[img, alpha], …] bottom first; returns the key it drew
    const key = list.map(([im, a]) => im.src + '@' + a.toFixed(2)).join('|'); if (key === prev) return key;
    ctx.globalAlpha = 1; let first = true;
    for (const [im, a] of list) { if (!first && a <= .004) continue; ctx.globalAlpha = first ? 1 : a; ctx.drawImage(im, 0, 0, cnv.width, cnv.height); first = false; }
    return key;
  }

  /* ---------- captions */
  function caption(q, b) {
    if (q < Q.A1[0] + (Q.A1[1] - Q.A1[0]) * .55) return ['The lot', 'Any lot will do.', 'This one is real: a hillside lot, photographed on a phone from the path.'];
    if (q < Q.A2[0] + (Q.A2[1] - Q.A2[0]) * .45) return ['The clearing', 'Find the level ground.', 'Past the scrub there is a clearing at the foot of the hill. This is where they go.'];
    if (q < Q.BUILD[0]) return ['Golden hour', 'Cleared by evening.', 'Brush cut back, grass mown. No slab to pour: each house stands on its own steel legs.'];
    if (q < Q.BUILD[1]) {
      if (b < B_STAKE) return ['Stake out', 'Two footprints.', 'Marked out in string, each turned to face the clearing and the evening sun.'];
      if (b < B_FRAME1) { const s = stageAt(b); return [`Frame · ${two(s)} of ${N - 1}`, stages[s].title, film ? 'Both frames go up together, step for step.' : 'Both frames go up together, step for step: the same ten steps as above.']; }   // the film stands alone: it never points at the page
      const e = encAt(b); return [`Enclosure · ${two(e + 1)} of 04`, ENC_CAP[e][0], ENC_CAP[e][1]];
    }
    return ['Home', 'Two homes, one clearing.', 'Same house, two finishes: red brick on the left, travertine on the right.'];
  }

  /* ---------- the frame for a given progress.  clk (film only) = { tb, td }: seconds into the two living loops */
  function draw(q, clk) {
    const a1 = seg(q, Q.A1), p2 = seg(q, Q.P2), a2 = seg(q, Q.A2), b = seg(q, Q.BUILD), r = seg(q, Q.REAL), c = seg(q, Q.PUSH), h = seg(q, Q.HOME);
    const inA1 = q >= Q.A1[0] && q < Q.A2[0], inA2 = q >= Q.A2[0] && q < Q.BUILD[0], built = q >= Q.BUILD[0];
    // ---- lower sequence: site photo → the clearing → golden hour (and, in the film, the living plate)
    const A = [];
    if (seq) {
      if (inA1) { const f = seq.a1.best(a1); if (f) { A.push([f, 1]); const g = film && p2 > .4 && seq.a2.best(0); if (g) A.push([g, smooth((p2 - .4) / .6)]); } }
      else if (inA2) { const f = seq.a2.best(a2); if (f) A.push([f, 1]); }
      else if (built) {
        const f = seq.a2.best(1);
        if (film) { if (clk.tb < .3 && f) A.push([f, 1]); for (const [i, al] of loopAt(clk.tb)) { const g = seq.b.at(i); if (g) A.push([g, A.length && al === 1 ? smooth(clk.tb / .3) : al]); } }
        else if (f && b < .05) A.push([f, 1]);
      }
    }
    if (A.length) keyA = paint(ctxA, el.seqA, A, keyA);
    show(el.seqA, A.length ? (!film && inA1 ? smooth(a1 / .05) : 1) : 0);          // on the site the crisp still hands over to the frames as the move starts
    show(el.p1, q < Q.A2[0] ? 1 : 0);
    el.p1.style.transform = A.length || q < Q.A1[0] ? '' : `scale(${(1 + .6 * a1 * a1).toFixed(4)})`;
    // the clearing photo itself: crisp over the last frame of the move while it is held; the whole transition when there are no frames
    show(el.p2, film ? 0 : A.length ? (inA1 ? smooth((a1 - .93) / .07) : inA2 ? 1 - smooth(a2 / .08) : 0) : inA1 ? smooth((a1 - .35) / .3) : inA2 ? 1 : 0);
    // ---- the golden-hour plate under the build
    const goldenA = film ? 0 : !built ? (inA2 && !A.length ? smooth((a2 - .3) / .5) : 0) : r > .75 ? 0 : A.length ? smooth(b / .05) : 1;
    show(el.golden, goldenA);
    // ---- the build, then the finished homes dissolve in over it
    const showBuild = built && r < .75;
    if (showBuild && build) build.draw(b);
    show(el.canvas, showBuild && build ? 1 : 0);
    const C = [];
    if (seq && q >= Q.PUSH[0]) {
      const f = seq.c.best(c);
      if (film) { const g = h > 0 && seq.d.best(clamp(clk.td * 24 / 120)); if (f && !(g && clk.td >= .3)) C.push([f, 1]); if (g) C.push([g, C.length ? smooth(clk.td / .3) : 1]); }
      else if (f && h < .3) C.push([f, 1]);
    }
    if (C.length) keyB = paint(ctxB, el.seqB, C, keyB);
    show(el.seqB, C.length ? (film ? 1 : smooth(c / .05)) : 0);
    show(el.two, q >= Q.REAL[0] && h < .3 ? smooth(r / .6) : 0);
    if (!C.length && q >= Q.PUSH[0]) {                         // no frames yet: zoom the still to the close-up instead
      const k = smooth(c), s = 1 + (1 / HOME_RECT.w - 1) * k;
      el.two.style.transformOrigin = `${(HOME_RECT.x / (1 - HOME_RECT.w) * 100).toFixed(3)}% ${(HOME_RECT.y / (1 - HOME_RECT.h) * 100).toFixed(3)}%`; el.two.style.transform = `scale(${s.toFixed(4)})`;
    } else el.two.style.transform = '';
    show(el.home, film ? 0 : C.length ? smooth(h / .3) : q >= Q.PUSH[0] ? smooth((c - .82) / .18) : 0);
    // ---- words
    const endK = smooth((h - .12) / .4);
    show(el.shade, smooth(h / .45) * .95); show(el.end, endK); el.end.classList.toggle('on', endK > .5);
    show(el.cap, 1 - smooth(h / .12));
    const cap = caption(q, b), key = cap.join('|');
    if (key !== lastCap) {
      lastCap = key; $('lot-k').textContent = cap[0]; $('lot-t').textContent = cap[1]; $('lot-n').textContent = cap[2];
      if (!film) { el.cap.classList.remove('in'); void el.cap.offsetWidth; el.cap.classList.add('in'); }
    }
    el.tag.textContent = q < Q.A2[0] + (Q.A2[1] - Q.A2[0]) * .4 ? 'Site photograph' : 'Conceptual rendering';
    el.bar.style.transform = `scaleX(${q})`;
    if (!film) ambient(q, b, h);
  }

  /* ---------- film: every moving picture is a full frame sequence, loaded before it is drawn */
  if (film) {
    document.documentElement.classList.add('lot-film');
    seq = Object.fromEntries(Object.entries(opt.seq).map(([k, v]) => [k, new Seq(v.pattern, v.n, 4, 1)]));
    build = initLotBuild(el.canvas, { record: true });
    layout();
    const ensure = (q, clk) => {                               // the frames draw() will ask for at this instant
      const need = [];
      const want = (s, u) => need.push(s.load(s.idx(u)));
      if (q >= Q.A1[0] && q < Q.A2[0]) { want(seq.a1, seg(q, Q.A1)); want(seq.a2, 0); }
      if (q >= Q.A2[0] && q < Q.BUILD[0]) want(seq.a2, seg(q, Q.A2));
      if (q >= Q.BUILD[0]) { want(seq.a2, 1); for (const [i] of loopAt(clk.tb)) need.push(seq.b.load(i)); }
      if (q >= Q.PUSH[0]) { want(seq.c, seg(q, Q.PUSH)); if (q >= Q.HOME[0]) want(seq.d, clamp(clk.td * 24 / 120)); }
      return Promise.all(need);
    };
    return { draw, ensure, layout, ready: Promise.all([...sec.querySelectorAll('img')].map((i) => { i.loading = 'eager'; return i.decode().catch(() => {}); })) };
  }

  /* ---------- site: scroll drives it; the living loops play on their own while their stage is on screen */
  const big = () => fw * Math.min(window.devicePixelRatio || 1, 2) > 900;
  function loadSeq() {
    if (seq) return; const sz = big() ? 'l' : 's';
    seq = Object.fromEntries(Object.entries(WEB_SEQ).map(([k, n]) => [k, new Seq(`/media/lot-v1/${k}-${sz}-#.webp`, n)]));
    (async () => { for (const k of ['a1', 'a2', 'c']) { await seq[k].preload(); dirty = true; } })();
  }
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function live(v, on) {
    if (reduce) return;
    if (on) { if (!v.src) { v.src = v.dataset.src; v.addEventListener('playing', () => v.classList.add('playing'), { once: true }); } if (v.paused) v.play().catch(() => {}); }
    else if (v.src && !v.paused) v.pause();
  }
  function ambient(q, b, h) {
    live(el.goldenLive, active && q >= Q.BUILD[0] && b > .05 && q < Q.REAL[0] + (Q.REAL[1] - Q.REAL[0]) * .75);
    show(el.goldenLive, q >= Q.BUILD[0] && b > .05 && seg(q, Q.REAL) < .75 && el.goldenLive.classList.contains('playing') ? 1 : 0);
    live(el.homeLive, active && h >= .3);
    show(el.homeLive, h >= .3 && el.homeLive.classList.contains('playing') ? 1 : 0);
  }
  const progress = () => { const r = sec.getBoundingClientRect(), len = sec.offsetHeight - innerHeight; return clamp(-r.top / len); };
  let active = false, target = 0, shown = -1, last = -2;
  function tick() {
    requestAnimationFrame(tick);
    if (!active) return;
    target = progress();
    if (shown < 0 || reduce) shown = target; else shown += (target - shown) * .2;
    if (Math.abs(target - shown) < .0004) shown = target;
    if (shown !== last || dirty) { draw(shown); last = shown; dirty = false; }
  }
  new IntersectionObserver((es) => {
    active = es.some((e) => e.isIntersecting);
    if (active) { if (!build) { build = initLotBuild(el.canvas); build.size(fw, fh); } loadSeq(); dirty = true; }
    else { live(el.goldenLive, false); live(el.homeLive, false); }
  }, { rootMargin: '100% 0px' }).observe(sec);
  for (const v of [el.goldenLive, el.homeLive]) v.addEventListener('playing', () => { dirty = true; });
  // the film, in a lightbox
  const dlg = $('lot-film'), fv = dlg && dlg.querySelector('video');
  if (dlg) {
    $('lot-play').addEventListener('click', () => { if (!fv.src) fv.src = fv.dataset.src; dlg.showModal(); fv.currentTime = 0; fv.play().catch(() => {}); });
    dlg.addEventListener('close', () => fv.pause());
    dlg.addEventListener('click', (ev) => { if (ev.target === dlg || ev.target.closest('[data-close]')) dlg.close(); });
  }
  addEventListener('resize', layout);
  layout(); draw(0); tick();
  return { draw, layout };
}
