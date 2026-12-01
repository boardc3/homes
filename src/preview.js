// The share video (iMessage / social preview, og:video), a seamless loop that tells the hero story in 14 seconds:
// the HOMABLE logo as a dimensional sign on a brick wall → it presses flat, the brick gives way to paper → the logo
// lies down on the grid and becomes the staked footprint and the brick wall's centre line → the steel frame goes up →
// deck, glass, roofs, brick → the camera settles on the Laguna view and the finished home resolves, day then dusk →
// back to the brick. The middle is the site's own scroll story (src/story.js), drawn frame by frame.
import '@fontsource/fraunces/600.css';
import { initStory } from './story.js';
import LOGO from './data/logo.json';
const $ = (id) => document.getElementById(id);
const clamp = (k) => Math.min(1, Math.max(0, k));
const smooth = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };

const story = initStory({ preview: true, center: true, logoH: .5 });

// the dimensional sign: white face, a short return in warm grey, a soft cast shadow on the brick
const [LW, LH] = LOGO.vb, SW = LOGO.sw;
const body = `<polygon points="${LOGO.outline.map((q) => q.join(',')).join(' ')}" fill="none" stroke="currentColor" stroke-width="${SW}" stroke-linejoin="miter" stroke-miterlimit="12"/>` +
  `<line x1="${LOGO.cline[0][0]}" y1="${LOGO.cline[0][1]}" x2="${LOGO.cline[1][0]}" y2="${LOGO.cline[1][1]}" stroke="currentColor" stroke-width="${SW}"/><g fill="currentColor">${LOGO.text}</g>`;
const RET = 7;                                                     // layers in the return (letter depth)
const sign = $('sign');
sign.setAttribute('viewBox', `0 0 ${LW} ${LH}`);
sign.innerHTML = `<defs><g id="lg">${body}</g><filter id="blur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.6"/></filter></defs>` +
  `<use id="sh" href="#lg" style="color:#1d0904" filter="url(#blur)"/>` +
  Array.from({ length: RET }, (_, i) => `<use class="ret" href="#lg" style="color:${['#b9b0a4', '#bdb4a8', '#c2b9ad', '#c7beb2', '#ccc4b8', '#d2cabf', '#d8d1c6'][i]}"/>`).join('') +
  `<use id="face" href="#lg" style="color:#fbf8f2"/>`;
const rets = [...sign.querySelectorAll('.ret')], sh = $('sh'), face = $('face'), wall = $('brick').querySelector('img');

function place() {
  const r = story.logoRect();
  Object.assign(sign.style, { left: `${r.cx - r.LW / 2 * r.sc}px`, top: `${r.cy - r.LH / 2 * r.sc}px`, width: `${r.LW * r.sc}px`, height: `${r.LH * r.sc}px` });
}
window.__size = (w, h) => { story.layout(); place(); };

// timeline, seconds → story progress
const T = 14;
const KN = [[0, 0], [2.4, 0], [3.9, .042], [4.3, .06], [8.6, .60], [10.2, .80], [11.4, .93], [12.0, .99], [T, .99]];
function prog(t) {
  for (let i = 0; i < KN.length - 1; i++) {
    const [t0, p0] = KN[i], [t1, p1] = KN[i + 1];
    if (t <= t1) return p0 + (p1 - p0) * clamp((t - t0) / (t1 - t0));
  }
  return KN[KN.length - 1][1];
}
window.__ptotal = T;
window.__pv = (t) => {
  // the sign: presses flat (1.0–1.7 s), the brick gives way (1.5–2.4 s); it all comes back for the loop (13.4–14 s)
  const back = smooth((t - 13.4) / .6);
  const depth = Math.max(1 - smooth((t - 1.0) / .6), back);
  const brickA = Math.max(1 - smooth((t - 1.45) / .85), back);
  const ink = smooth((t - 1.5) / .8) * (1 - back);              // the face turns from white paint to the ink line underneath
  face.style.color = `rgb(${[251, 248, 242].map((c, i) => Math.round(c + ([20, 20, 20][i] - c) * ink)).join(',')})`;
  sign.style.visibility = t > 2.35 && back <= 0 ? 'hidden' : 'visible';
  rets.forEach((u, i) => u.setAttribute('transform', `translate(${((RET - i) * .5 * depth).toFixed(2)} ${((RET - i) * .62 * depth).toFixed(2)})`));
  sh.setAttribute('transform', `translate(${(6 * depth).toFixed(2)} ${(7.5 * depth).toFixed(2)})`); sh.style.opacity = .55 * depth;
  wall.style.opacity = brickA;
  // a slow push that settles before the logo lies down, and eases back out for the loop
  const s = 1 + .05 * (1 - smooth(t / 2.4)) + .05 * back;
  $('wrap').style.transform = `scale(${s.toFixed(5)})`;
  story.draw(prog(t));
  // end card over the dusk view
  const card = smooth((t - 12.0) / .5) * (1 - back);
  $('price').style.opacity = card; $('shade').style.opacity = card;
};
window.__size(innerWidth, innerHeight);
Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode().catch(() => {}))]).then(() => { window.__pv(0); window.__ready = true; });
