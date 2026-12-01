// Two Homable houses placed in the lot clearing (public/media/homable-lot-empty.jpg, the widened golden-hour plate).
// Same massing style as refs.js (the references every approved rendering was made from): flat colours, black edges,
// pale-blue glass you can see the rooms through. The camera here is the single source of truth for the lot view:
// the photoreal render is locked to this massing, and the lot build animation is drawn with the same camera.
import * as THREE from 'three';
import bo from './data/buildout.json';
import model from './data/model.json';
import { LOT, lotCamera, placeHouse } from './lotcam.js';
const { dims } = model;
const CX = (dims.xmin + dims.xmax) / 2, CY = (dims.ymin + dims.ymax) / 2;
const P3 = ([x, y, z]) => [x - CX, z, -(y - CY)];
const TRI = [[0,2,1],[0,3,2],[4,5,6],[4,6,7],[0,1,5],[0,5,4],[1,2,6],[1,6,5],[2,3,7],[2,7,6],[3,0,4],[3,4,7]];
const MAT = {
  deck: ['#b9b3a9', 1], floor: ['#c9c6bf', 1], steel: ['#1b1d20', 1], leg: ['#2a2c30', 1],
  spine: ['#8e3b2c', 1], roof: ['#5b5f63', 1], glass: ['#9fc4d6', .28], wall: ['#ece6dc', 1], door: ['#26272a', 1], idoor: ['#f1efe9', 1],
  rug: ['#d9d2c3', 1], sofa: ['#8d8a82', 1], table: ['#5a3d2b', 1], cab: ['#3a3d42', 1], bed: ['#f4f2ee', 1], night: ['#a0794f', 1],
};
const canvas = document.getElementById('c');
if (canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0xbdb8aa, 1.15));
  const sun = new THREE.DirectionalLight(0xffffff, 1.1); sun.position.set(-600, 900, 500); scene.add(sun);
  const cam = new THREE.PerspectiveCamera(LOT.fov, 16 / 9, 5, 40000);
  const LV = new THREE.Vector3(.25, .75, -.6).normalize(), shade = (n) => .6 + .4 * Math.max(0, n.dot(LV));
  const geos = bo.map((it) => {
    const pos = [], sh = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
    for (const t of TRI) { const q = t.map((i) => P3(it.v[i])); a.set(...q[0]); b.set(...q[1]); c.set(...q[2]); n.crossVectors(b.clone().sub(a), c.clone().sub(a)).normalize(); const k = shade(n); for (const v of q) { pos.push(...v); sh.push(k); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.userData.sh = sh;
    const xs = it.v.map((v) => v[0]);
    return { g, c: it.c, e: new THREE.EdgesGeometry(g, 25), frost: it.c === 'wall' && Math.min(...xs) >= 520 };
  });
  const tinted = (g, hex) => { const col = new THREE.Color(hex), arr = []; for (const k of g.userData.sh) arr.push(col.r * k, col.g * k, col.b * k); const h = g.clone(); h.setAttribute('color', new THREE.Float32BufferAttribute(arr, 3)); return h; };
  let live = [];
  window.__lot = (spec = {}) => {
    live.forEach((o) => scene.remove(o)); live = [];
    Object.assign(LOT, spec.cam || {});
    document.getElementById('bg').style.visibility = spec.plate === false ? 'hidden' : 'visible'; document.body.style.background = spec.plate === false ? 'transparent' : '#fff'; document.documentElement.style.background = spec.plate === false ? 'transparent' : '#fff';
    for (const s of spec.houses || LOT.houses) {
      const grp = new THREE.Group();
      for (const { g, c, e, frost } of geos) {
        if (spec.only && !spec.only.includes(c)) continue;
        const [col, op] = MAT[c], color = frost ? '#fbfcfc' : (s.pal && s.pal[c]) || col;
        if (!spec.wire) grp.add(new THREE.Mesh(op < 1 ? g : tinted(g, color), op < 1
          ? new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, side: THREE.DoubleSide, depthWrite: false })
          : new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })));
        grp.add(new THREE.LineSegments(e, new THREE.LineBasicMaterial({ color: spec.wire ? 0x00e5ff : 0x111111, transparent: true, opacity: spec.wire ? 1 : c === 'glass' ? .35 : .8 })));
      }
      placeHouse(grp, s); scene.add(grp); live.push(grp);
    }
    const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); lotCamera(cam, w, h); renderer.render(scene, cam);
  };
  // model inches (x east, y north, z up) of house i -> pixel in the current frame
  window.__proj = (i, pts) => { const s = (LOT.houses)[i], g = new THREE.Group(); placeHouse(g, s); const w = innerWidth, h = innerHeight; lotCamera(cam, w, h); cam.updateMatrixWorld(true);
    return pts.map((q) => { const v = new THREE.Vector3(...P3(q)).applyMatrix4(g.matrixWorld).project(cam); return [Math.round((v.x + 1) / 2 * w), Math.round((1 - v.y) / 2 * h)]; }); };
  window.__ready = true;
}
