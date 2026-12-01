// The lot camera: the one source of truth for the view of the clearing (a phone at eye height, then the frame the
// site photograph was widened to). The massing reference (lot.html), the photoreal renders locked to it, the build
// animation (lotbuild.js) and the site's scroll section (lotstory.js) all use it, so everything lines up.
export const LOT_ASPECT = 5504 / 3072;                 // the widened plate; its 16:9 centre crop is what the site and film show
export const LOT = { fov: 53.1, eye: 64, pitch: 0, S: 1.05, DY: -.0164,      // level camera, horizon 48% down the frame, verticals vertical
  houses: [{ x: -370, d: 1120, rot: 217.8 },                                   // left: red brick, seen 20° east of north: the patio front, the front door, the living room
    { x: 520, d: 1220, rot: 198, pal: { spine: '#e6dfcf', deck: '#d9d1c1', floor: '#ddd6c6' } }] };   // right: travertine, seen 41° east of north (the hero angle): the arch, the bedrooms
// The picture (aspect frameAspect, the same height as the plate) is cover-fitted into a w × h box; the camera takes the same crop.
export function lotCamera(cam, w, h, frameAspect = LOT_ASPECT) {
  let fw, fh; if (w / h > frameAspect) { fw = w; fh = w / frameAspect; } else { fh = h; fw = h * frameAspect; }
  cam.fov = LOT.fov; cam.aspect = fw / fh; cam.position.set(0, LOT.eye, 0); cam.rotation.order = 'YXZ'; cam.rotation.set(LOT.pitch * Math.PI / 180, 0, 0);
  cam.setViewOffset(fw * LOT.S, fh * LOT.S, (fw * LOT.S - w) / 2, (fh * LOT.S - h) / 2 - LOT.DY * fh, w, h); cam.updateProjectionMatrix();
}
export function placeHouse(grp, s) { grp.rotation.y = s.rot * Math.PI / 180; grp.position.set(s.x, 0, -s.d); grp.updateMatrixWorld(true); }
