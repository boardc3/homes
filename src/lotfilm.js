// The lot film, recorded frame by frame (tools/reclot.py): the site's own lot section on one 16:9 screen, driven by the
// clock instead of scroll. The camera moves and the living backgrounds are full frame sequences in lotwork/frames/
// (extracted from the generated clips by tools/lotclip_qc.py); the build in the middle is the live three.js build.
import '@fontsource/fraunces/600.css';
import './style.css';
import { initLot, Q } from './lotstory.js';

const SEGS = [['P1', .5], ['A1', 3.0], ['P2', .4], ['A2', 3.0], ['BUILD', 11.0], ['REAL', 1.3], ['PUSH', 4.0], ['HOME', 3.8]];   // seconds
const CLIP = { a1: 'A1b', a2: 'A2b', b: 'Bb', c: 'C4k', d: 'D4k' };
const lot = initLot({ film: true, seq: Object.fromEntries(Object.entries(CLIP).map(([k, v]) => [k, { pattern: `/lotwork/frames/${v}/f#.jpg`, n: 121 }])) });
const start = {}; let total = 0; for (const [k, d] of SEGS) { start[k] = total; total += d; }
window.__total = total;
function at(t) {
  let k = SEGS[SEGS.length - 1][0], d = SEGS[SEGS.length - 1][1];
  for (const [n, len] of SEGS) if (t < start[n] + len) { k = n; d = len; break; }
  const u = Math.min(1, Math.max(0, (t - start[k]) / d));
  return { q: Q[k][0] + (Q[k][1] - Q[k][0]) * u, clk: { tb: Math.max(0, t - start.BUILD), td: Math.max(0, t - start.HOME) } };
}
window.__size = () => lot.layout();
window.__lf = async (t) => { const { q, clk } = at(t); await lot.ensure(q, clk); lot.draw(q, clk); };
Promise.all([document.fonts.ready, lot.ready]).then(async () => { await window.__lf(0); window.__ready = true; });
