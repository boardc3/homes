// "Keep going →": vertical scroll pans RIGHT through the finished house inside and out, and in other places.
// Desktop: a pinned track driven by scroll, about a third of a screen of scroll a picture, each picture held while the
// scroll passes it (+ trackpad sideways swipes, arrow keys, buttons). Phones: a native swipe carousel with snap.
// [image, title, subtitle, camera]  — cameras are the exact model cameras each rendering was made from
const CAM = {
  A: [[1022.5, 1027.5], [252.5, 147.5], 66], W: [[95, 318], [331, 268], 96], N: [[-380, 760], [290, 150], 66], S: [[-430, -560], [270, 150], 66],
  I1: [[262, 152], [2, 99], 92], I2: [[40, 150], [291, 90], 92], I3: [[508, 262], [331, 226], 94],
};
const SLIDES = [
  ['homable-laguna-dusk', 'Laguna Beach', 'Sunset', 'A', 'The view is the luxury. The house is $100,000.'],
  ['homable-walk', 'Through the wall', 'Laguna Beach · Morning', 'W', 'The deck runs all the way round, straight through an arch in the brick wall.'],
  ['homable-living', 'Living room', 'Laguna Beach · Golden hour', 'I1', 'One open room under the gable, glass on three sides, stone underfoot.'],
  ['homable-kitchen', 'Kitchen and dining', 'Laguna Beach · Morning', 'I2', 'A full kitchen along the brick wall, the hall to the bedrooms beyond.'],
  ['homable-bedroom', 'Bedroom', 'Laguna Beach · First light', 'I3', 'Two bedrooms, each with its own door off the hall. Mornings arrive early.'],
  ['homable-street', 'Suburban street', 'Golden hour', 'N', 'It fits an ordinary lot on an ordinary street.'],
  ['homable-backyard', 'Backyard', 'Suburban lot · Golden hour', 'S', 'Set it behind the house you have: room for a parent, a grown kid, a tenant.'],
  ['homable-lake-dusk', 'Mountain lake', 'Blue hour', 'A', 'Or go far from everything. It stands on its own legs.'],
];
// key plan: the house in plan (north up) with the camera position and its field of view
function keyPlan(k) {
  const [[ex, ey], [tx, ty], fov] = CAM[k], cx = 262.5, cy = 147.5, inside = k[0] === 'I';
  let px = ex, py = ey;
  if (!inside) { const dx = ex - cx, dy = ey - cy, d = Math.hypot(dx, dy); px = cx + dx / d * 430; py = cy + dy / d * 430; }
  const a = Math.atan2(ty - py, tx - px), h = fov / 2 * Math.PI / 180, L = inside ? 150 : 190;
  const p1 = [px + Math.cos(a - h) * L, py + Math.sin(a - h) * L], p2 = [px + Math.cos(a + h) * L, py + Math.sin(a + h) * L];
  const R = (x0, y0, x1, y1, c) => `<rect x="${x0}" y="${-y1}" width="${x1 - x0}" height="${y1 - y0}" class="${c}"/>`;
  return `<svg viewBox="-280 -660 1065 1020" aria-hidden="true">
    ${R(-50.5, -50.5, 575.5, 345.5, 'kp-deck')}${R(2, 2, 291, 196, 'kp-room')}${R(331, 2, 523, 293, 'kp-room')}${R(331, 124, 439, 127, 'kp-wall')}${R(331, 169, 439, 172, 'kp-wall')}${R(439, 106, 442, 190, 'kp-wall')}
    ${R(2, 198, 291, 343.5, 'kp-patio')}${R(291, -50.5, 331, 345.5, 'kp-spine')}${R(291, 297, 331, 341, 'kp-arch')}${R(291, -46, 331, -2, 'kp-arch')}
    <path d="M${px} ${-py} L${p1[0]} ${-p1[1]} A${L} ${L} 0 0 1 ${p2[0]} ${-p2[1]} Z" class="kp-cone"/>
    <circle cx="${px}" cy="${-py}" r="${inside ? 16 : 22}" class="kp-cam"/>
    <text x="-250" y="-600" class="kp-n">N ↑</text></svg>`;
}
export function initMore() {
  const sec = document.getElementById('more'), track = document.getElementById('mtrack');
  const N = SLIDES.length, $ = (id) => document.getElementById(id);
  track.innerHTML = SLIDES.map(([f, t, sub, cam, line], i) => `
    <figure class="mslide">
      <img src="/media/${f}-1280.webp" srcset="/media/${f}-1280.webp 1280w, /media/${f}.webp 2400w" sizes="100vw" alt="${t}, ${sub.toLowerCase()} (conceptual rendering)" ${i < 2 ? '' : 'loading="lazy"'} decoding="async">
      <figcaption><span class="mk">${String(i + 1).padStart(2, '0')} / ${N}</span><b>${t}</b><span class="ml">${line}</span><span class="ms">${sub}</span></figcaption>
      <div class="kp" title="Camera position">${keyPlan(cam)}</div>
    </figure>`).join('');
  sec.style.setProperty('--n', N);
  const slides = [...track.children], imgs = slides.map((s) => s.querySelector('img'));
  const tall = () => document.documentElement.classList.contains('tall');
  const len = () => sec.offsetHeight - innerHeight;
  const prog = () => Math.min(1, Math.max(0, -sec.getBoundingClientRect().top / len()));
  const goSlide = (i) => {
    i = Math.max(0, Math.min(N - 1, i));
    if (tall()) { track.scrollTo({ left: slides[i].offsetLeft - (track.clientWidth - slides[i].clientWidth) / 2, behavior: 'smooth' }); return; }
    scrollTo({ top: sec.offsetTop + (i / (N - 1)) * len(), behavior: 'smooth' });
  };
  let cur = 0;
  const setCur = (i) => { if (i === cur) return; cur = i; $('mcount').textContent = `${String(i + 1).padStart(2, '0')} / ${N}`; };
  $('mprev').onclick = () => goSlide(cur - 1); $('mnext').onclick = () => goSlide(cur + 1);
  $('mcount').textContent = `01 / ${N}`;
  let shown = 0, then = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(.1, Math.max(.001, (now - then) / 1000)); then = now;
    if (tall()) { track.style.transform = ''; return; }
    const r = sec.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
    // Each picture holds for the first and last fifth of its stretch of scroll and the move happens in between, so wherever the scroll
    // stops it is on a picture and not between two. Nothing scrolls the page on its own: position is a pure function of scroll.
    const raw = prog() * (N - 1), i = Math.min(N - 2, Math.floor(raw)), k = Math.min(1, Math.max(0, (raw - i - .2) / .6)), t = i + k * k * (3 - 2 * k);
    shown += (t - shown) * (1 - Math.exp(-dt / .08)); if (Math.abs(t - shown) < .001) shown = t;
    track.style.transform = `translate3d(${-shown * innerWidth}px,0,0)`;
    imgs.forEach((im, i) => { const d = i - shown; if (Math.abs(d) < 1.5) im.style.transform = `translate3d(${d * -12}%,0,0) scale(1.12)`; });
    setCur(Math.round(shown));
    $('mbar').style.transform = `scaleX(${prog()})`;
    $('mhint').style.opacity = shown < .25 ? 1 : 0;
  }
  requestAnimationFrame(frame);
  // sideways trackpad swipes / shift+wheel move the track too
  sec.addEventListener('wheel', (e) => {
    if (tall()) return; const dx = e.shiftKey ? e.deltaY : e.deltaX;
    if (Math.abs(dx) > Math.abs(e.deltaY) || e.shiftKey) { e.preventDefault(); scrollBy(0, dx * 1.4); }
  }, { passive: false });
  addEventListener('keydown', (e) => {
    const r = sec.getBoundingClientRect(); if (r.top > 1 || r.bottom < innerHeight - 1) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); goSlide(cur + 1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); goSlide(cur - 1); }
  });
  track.addEventListener('scroll', () => { if (!tall()) return; const i = Math.round(track.scrollLeft / slides[0].clientWidth); setCur(Math.max(0, Math.min(N - 1, i))); $('mbar').style.transform = `scaleX(${track.scrollLeft / (track.scrollWidth - track.clientWidth)})`; }, { passive: true });
}
