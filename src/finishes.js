// Finishes: sixteen finish studies (four places × four corners), each a different stone, brick and tile palette.
// A filterable grid; tap a study to open it large, arrow keys or buttons to move through, Esc to close.
const PLACES = ['Laguna Beach', 'Mountains', 'Autumn woods', 'Finger Lakes'];
const CORNERS = ['from the south-west', 'from the north-west', 'from the north-east', 'from the south-east'];
const STUDIES = [
  ['Coastal limestone', 'Limestone wall'], ['Terracotta and white', 'Terracotta brick wall'], ['Travertine', 'Travertine wall'], ['Bluestone', 'Limewashed gray brick wall'],
  ['Charcoal slate', 'Slate ledgestone wall'], ['Granite and red brick', 'Red brick wall'], ['Basalt and white brick', 'Basalt wall'], ['Warm sandstone', 'Sandstone wall'],
  ['Honey limestone and hex tile', 'Red-brown brick wall'], ['Clinker brick', 'Clinker brick wall'], ['Basketweave brick', 'Fieldstone wall'], ['Terrazzo', 'White limewashed brick wall'],
  ['Farmhouse buff brick', 'Fieldstone wall'], ['Gray limestone', 'Charcoal brick wall'], ['Terracotta tile', 'Honey sandstone wall'], ['Marble-look porcelain', 'Pale gray-white brick wall'],
].map(([palette, wall], i) => ({ n: i + 1, palette, wall, place: PLACES[Math.floor(i / 4)], corner: CORNERS[i % 4], f: `homable-finish-${String(i + 1).padStart(2, '0')}` }));

export function initFinishes() {
  const $ = (id) => document.getElementById(id);
  const grid = $('fin-grid'), tabs = $('fin-tabs'), box = $('fin-box');
  grid.innerHTML = STUDIES.map((s, i) => `
    <button class="fin" data-i="${i}" data-place="${s.place}" aria-label="Open study ${s.n}: ${s.palette}, ${s.wall.toLowerCase()}, ${s.place}">
      <img src="/media/${s.f}-1280.webp" alt="${s.palette}: ${s.wall.toLowerCase()}, ${s.place} (conceptual rendering)" width="1280" height="720" loading="lazy" decoding="async">
      <span><b>${s.palette}</b><i>${s.wall} · ${s.place}</i></span>
    </button>`).join('');
  tabs.innerHTML = ['All', ...PLACES].map((p, i) => `<button data-p="${p}" aria-pressed="${i === 0}">${p}</button>`).join('');
  const cards = [...grid.children];
  tabs.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    [...tabs.children].forEach((x) => x.setAttribute('aria-pressed', x === b));
    cards.forEach((c) => c.classList.toggle('hide', b.dataset.p !== 'All' && c.dataset.place !== b.dataset.p));
  });
  let cur = 0;
  const visible = () => cards.filter((c) => !c.classList.contains('hide')).map((c) => +c.dataset.i);
  const show = (i) => {
    cur = i; const s = STUDIES[i];
    $('fin-img').src = `/media/${s.f}.webp`; $('fin-img').alt = `${s.palette}: ${s.wall.toLowerCase()}, ${s.place}, ${s.corner} (conceptual rendering)`;
    $('fin-t').textContent = `${String(s.n).padStart(2, '0')} · ${s.palette}`;
    $('fin-s').textContent = `${s.wall} · ${s.place}, ${s.corner}`;
  };
  const step = (d) => { const v = visible(), k = v.indexOf(cur); show(v[(k + d + v.length) % v.length]); };
  grid.addEventListener('click', (e) => { const b = e.target.closest('.fin'); if (!b) return; show(+b.dataset.i); box.showModal(); });
  $('fin-prev').onclick = () => step(-1); $('fin-next').onclick = () => step(1); $('fin-x').onclick = () => box.close();
  box.addEventListener('click', (e) => { if (e.target === box) box.close(); });
  box.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1); });
}
