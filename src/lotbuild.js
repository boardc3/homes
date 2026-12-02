// The lot build: two Homable houses going up in the clearing, drawn exactly like the hero story's build
// (staked footprint -> the ten frame steps in their diagram colours -> deck, glass, roofs, the feature wall),
// with the lot camera (src/lot.js), over a transparent background so it sits on the site photograph.
// Everything is a pure function of b (0..1), so it can be recorded frame by frame or driven by scroll.
import * as THREE from 'three';
import { buildModel, bake, hexGeo, dims, N } from './scene.js';
import bo from './data/buildout.json';
import { LOT, lotCamera, placeHouse } from './lotcam.js';

const clamp = (k) => Math.min(1, Math.max(0, k));
const ease = (k) => 1 - Math.pow(1 - clamp(k), 3);
const smooth = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
export const B_STAKE = .09, B_FRAME1 = .64, B_ENC1 = .93;                 // stake-out | frame | enclosure | complete
const SPAN = (B_FRAME1 - B_STAKE) / (N - 1);
const ENC = [['deck', 'floor'], ['glass', 'wall', 'door', 'idoor'], ['roof'], ['spine']];
const ENC_SPAN = (B_ENC1 - B_FRAME1) / ENC.length;
const ENC_COL = { wall: '#ece8e0', deck: '#cfc8bb', floor: '#ece7dc', spine: '#9b3e2b', roof: '#3f4347', glass: '#a9cbd9', door: '#1d1f22', idoor: '#f1efe9' };
const STEEL = new THREE.Color('#1b1d20');
export function stageAt(b) { return b < B_STAKE ? 0 : Math.min(N - 1, 1 + Math.floor((b - B_STAKE) / SPAN)); }
export function encAt(b) { return Math.min(ENC.length - 1, Math.floor((b - B_FRAME1) / ENC_SPAN)); }

export function initLotBuild(canvas, opt = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: !!opt.record });
  renderer.setPixelRatio(opt.record ? 1 : Math.min((window.devicePixelRatio || 1) * (opt.sharp || 1), 2)); renderer.setClearColor(0x000000, 0);   // sharp: the page magnifies the canvas by this much at most
  if (window.__dbg) (window.__gl = window.__gl || []).push(renderer);               // tests read renderer.info from here
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xfff4e6, 0x8f8a78, 1.0));
  const sun = new THREE.DirectionalLight(0xffe2bd, 1.5); sun.position.set(-900, 700, -700); scene.add(sun);      // low, from the upper left, behind
  const fill = new THREE.DirectionalLight(0xffffff, .5); fill.position.set(300, 500, 900); scene.add(fill);
  const cam = new THREE.PerspectiveCamera(LOT.fov, 16 / 9, 5, 40000);
  const W = dims.xmax - dims.xmin, D = dims.ymax - dims.ymin, SX = 311 - (dims.xmin + dims.xmax) / 2;
  const blob = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 20, 128, 128, 128);
    g.addColorStop(0, 'rgba(0,0,0,.9)'); g.addColorStop(.7, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c); })();

  const houses = LOT.houses.map((spec, hi) => {
    const grp = new THREE.Group(); placeHouse(grp, spec); scene.add(grp);
    const m = buildModel(); grp.add(m.root);
    for (const pp of m.per) pp.bake = bake(m.root, pp.items.map((it) => { it.key = it.base.getHexString() + (it.flat ? 'k' : ''); return it; }));   // a finished stage is drawn merged (see scene.js)
    const layers = ENC.map(() => []), order = [];
    for (const it of bo) {
      const li = ENC.findIndex((k) => k.includes(it.c)); if (li < 0) continue;
      const geo = hexGeo(it.v), glass = it.c === 'glass', col = (spec.pal && spec.pal[it.c]) || ENC_COL[it.c];
      const mat = new THREE.MeshStandardMaterial({ color: col, roughness: .72, metalness: .05, transparent: true, opacity: 0, flatShading: true, side: THREE.DoubleSide, depthWrite: !glass });
      const lmat = new THREE.LineBasicMaterial({ color: 0x111111, transparent: true, opacity: 0 });
      const g = new THREE.Group(); g.add(new THREE.Mesh(geo, mat)); g.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 25), lmat));
      g.visible = false; grp.add(g); const part = { g, mat, lmat, glass, drop: it.c === 'roof' || it.c === 'spine', key: it.c, blend: glass, li }; layers[li].push(part); order.push(part);
    }
    { const baked = bake(grp, order); layers.forEach((L, li) => { L.bake = baked.filter((B) => B.part.li === li); }); }
    // stake-out, as it reads from eye level: a stake at each corner with a flag of tape, string run between them,
    // and a second, brick-coloured string along the line of the feature wall (the same lines the hero story draws on the ground)
    const stake = new THREE.Group(); grp.add(stake);
    const sm = (c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0 });
    const white = sm(0xffffff), tape = sm(0xff6a3d), brick = sm(0xff9c7e), box = new THREE.BoxGeometry(1, 1, 1);
    const bar = (m, x0, z0, x1, z1, y, t) => { const o = new THREE.Mesh(box, m), dx = x1 - x0, dz = z1 - z0; o.scale.set(Math.hypot(dx, dz), t, t); o.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); o.rotation.y = -Math.atan2(dz, dx); stake.add(o); };
    const post = (x, z) => { const o = new THREE.Mesh(box, white); o.scale.set(2.4, 34, 2.4); o.position.set(x, 17, z); stake.add(o); const f = new THREE.Mesh(box, tape); f.scale.set(9, 5, .6); f.position.set(x + 4.5, 30, z); stake.add(f); };
    const C4 = [[-W / 2, D / 2], [W / 2, D / 2], [W / 2, -D / 2], [-W / 2, -D / 2]];
    C4.forEach(([x, z], k) => { post(x, z); const [x1, z1] = C4[(k + 1) % 4]; bar(white, x, z, x1, z1, 24, 1.5); });
    post(SX, -D / 2); post(SX, D / 2); bar(brick, SX, -D / 2, SX, D / 2, 26, 1.8);
    stake.userData.mats = [white, tape, brick];
    // a soft contact shadow that deepens as the house fills in
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.28, D * 1.5), new THREE.MeshBasicMaterial({ map: blob, transparent: true, opacity: 0, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2; sh.position.set(40, .4, 30); sh.renderOrder = -1; grp.add(sh);
    return { m, layers, stake, sh, lag: hi * .035 };
  });
  const tmp = new THREE.Color();
  function size(w, h) { renderer.setSize(w, h, false); lotCamera(cam, w, h, 16 / 9); }        // the canvas is the 16:9 frame itself
  function draw(bAll) {
    for (const H of houses) {
      const b = clamp((bAll - H.lag) / (1 - .035));
      const encK = smooth((b - B_FRAME1) / (B_ENC1 - B_FRAME1));
      H.m.per.forEach((pp, si) => {
        if (si === 0) return;
        const t0 = B_STAKE + (si - 1) * SPAN, n = pp.items.length, done = b >= t0 + SPAN;
        if (done !== pp.done) { pp.done = done; for (const B of pp.bake) B.mesh.visible = B.lines.visible = done; if (done) for (const it of pp.items) it.g.visible = false; }
        if (done) {
          for (const B of pp.bake) { B.mat.opacity = 1; B.lmat.opacity = .9 * (1 - .6 * encK); tmp.copy(B.part.base); if (!B.part.flat) tmp.lerp(STEEL, encK); B.mat.color.copy(tmp); }
          return;
        }
        pp.items.forEach((it, k) => {
          const a = clamp(((b - t0) / SPAN - (n > 1 ? k / (n - 1) * .55 : 0)) / .45), e = ease(a);
          it.g.visible = a > .002; if (!it.g.visible) return;
          it.mat.opacity = e; it.lmat.opacity = e * .9 * (1 - .6 * encK);
          it.g.position.y = it.flat ? 0 : (1 - e) * 70;
          const keep = it.kind === 'floor' || it.kind === 'patio';
          tmp.copy(it.base); if (!keep) tmp.lerp(STEEL, encK); it.mat.color.copy(tmp);
          const live = b < B_FRAME1 && stageAt(b) === si;
          it.mat.emissive.set(live ? 0x9fb3c2 : 0x000000); it.mat.emissiveIntensity = live ? .3 : 0;
        });
      });
      H.layers.forEach((L, li) => {
        const t0 = B_FRAME1 + li * ENC_SPAN, n = L.length, done = b >= t0 + ENC_SPAN;
        if (done !== L.done) {
          L.done = done; if (done) for (const o of L) o.g.visible = false;
          for (const B of L.bake) { B.mesh.visible = B.lines.visible = done; B.mat.opacity = B.part.glass ? .42 : 1; B.lmat.opacity = B.part.glass ? .25 : .5; }
        }
        if (done) return;
        L.forEach((o, k) => {
          const a = clamp(((b - t0) / ENC_SPAN - (n > 1 ? k / (n - 1) * .4 : 0)) / .6), e = ease(a);
          o.g.visible = a > .002; if (!o.g.visible) return;
          o.mat.opacity = e * (o.glass ? .42 : 1); o.lmat.opacity = e * (o.glass ? .25 : .5);
          o.g.position.y = o.drop ? (1 - e) * 60 : 0;
        });
      });
      const stake = smooth(b / (B_STAKE * .45)) * (1 - smooth((b - (B_STAKE + 1.4 * SPAN)) / SPAN));
      for (const m of H.stake.userData.mats) m.opacity = stake; H.stake.visible = stake > .003;
      H.sh.material.opacity = .34 * smooth((b - B_STAKE - SPAN) / (B_FRAME1 - B_STAKE));
    }
    renderer.render(scene, cam);
  }
  size(canvas.clientWidth || 1920, canvas.clientHeight || 1080);
  return { draw, size };
}
