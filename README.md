# HOMABLE — build presentation site (repo: homes)

Live: https://www.mydwell.io (Vercel project `homes`, deploys on every push to `main`).

One guided scroll story, then the technical set:

1. **Story** (`src/story.js`): a sticky stage driven only by scroll position. It opens on the HOMABLE logo, large,
   beside the headline; the first scroll lays it down on the grid: the house outline becomes the staked footprint, the
   centre line becomes the line of the brick wall, and the name fades. Chapter 1 bare ground with the staked
   footprint, chapter 2 the 10 frame steps with running tube totals, chapter 3 the enclosure (deck, glass and interior
   walls with doors, roofs, the brick wall with its two walk-through arches), chapter 4 a crossfade into the photoreal
   rendering made from the exact same camera (`CAM_A` = `refs/v5_A_lake_ne.png`): Laguna Beach by day, then sunset, or
   the mountain lake by day, then blue hour.
2. **Spaces (right-scroll)** (`src/more.js`): eight finished views, each with a key plan of its camera: Laguna at sunset,
   the walk-through arch, living room, kitchen, bedroom, a suburban street, a backyard, the lake at blue hour.
3. **Finishes** (`src/finishes.js`): sixteen finish studies (four places × four corners), each a different brick, stone
   and tile palette, in a filterable grid with a lightbox.
4. **Price**, **3D model** (`src/viewer.js`: Frame / Finished, drag to turn, preset views including the arch),
   **Film** (21.4 s, rendered frame by frame from the model: `film.html` + `src/film.js`, recorded with `tools/rec.py`).
5. **Plan** (`tools/floorplan.py` → `src/data/floorplan.svg`: walls, glass, doors and swings, the brick wall with its
   doorway and arches, furniture to scale), **elevations**, **roofs**, **numbers**: all generated from the model.

## The design

- Living wing (left, behind the covered patio): one 24 × 16 ft room under a gable, ridge east–west 14 ft above the deck,
  24° pitch, walls 10 ft inside. Front door: 42 in. blackened-steel pivot door off the patio.
- The brick wall: 40 in. thick, 15 ft above the deck, wrapping the spine columns; 37 in. doorway to the hall; where it
  crosses the 4 ft perimeter deck at each end, a round-topped walk-through arch, 44 in. wide, 8 ft 6 in. to the crown.
- Bedroom wing (right): shed roof, 14 ft at the brick wall to 10 ft at the east edge; a 42 in. hall, two bedrooms
  (16 ft × just over 10 ft) each with its own door, bathroom at the end with frosted glass.
- Finishes: no wood. Porcelain-paver deck; stone and tile floors; brick walls; brick or stone feature wall.
- Key numbers: 720.8 sq ft indoors · 1,721.5 sq ft platform · 1,386.0 ft of 4 in. tube · 220.4 ft of 3 × 2 in. tube.

Data: `python3 tools/export_model.py` writes `src/data/model.json`, `buildout.json`, `elev_*.svg`, `plan.svg`;
then `python3 tools/floorplan.py`. Earlier roofs: `tools/export_model_shed.py`, `tools/export_model_gableNS.py`.

Renderings: massing references from the model (`refs.html` + `src/refs.js`, shot with `python3 tools/refshots.py OUTDIR`,
dev server on :4175), then nano_banana_pro locked to each reference. Prompts are in `prompts/`.

## Brand — HOMABLE

- **Logo** (the Heavy Outline): a house drawn as one heavy outline, short walls and a steep gable, a centre line
  dropping from the apex, and HOMABLE in Oswald 600 filling the box. One flat colour throughout: black on light
  surfaces, white on dark ones. Outlined to paths, so it never depends on a web font (Oswald: SIL Open Font License).
- **Colours**: Ink #141414 · Paper #F3F0E8 · Brick #9B3E2B.
- **Files**: `public/brand/` — homable-logo.svg (black), homable-logo-white.svg, homable-mark.svg (the house alone),
  favicon.svg / -32.png / `/favicon.ico`, apple-touch-icon, icon-192/512, homable-logo-512.png (structured-data logo),
  og-image-v6.jpg. Regenerate: `python3 tools/brand.py && python3 tools/brand_raster.py`, then
  `python3 tools/build_index.py` (writes `index.html` from `tools/index.template.html` with the logo and the hero
  morph overlay inlined). `tools/brand.py` also writes `src/data/logo.json`, the geometry the morph animates.

## Videos

Both carry a light white, semi-transparent HOMABLE logo in the lower right for their whole length.

- **Share video** (`og:video` → `public/media/homable-preview-v6.mp4`, 14 s seamless loop, 960x540): the logo as a
  dimensional white sign on a brick wall (`homable-brick.jpg`) → the letters press flat and the brick gives way to
  paper → the logo lies down on the grid as the footprint (the site's own scroll story, drawn frame by frame) → the steel
  frame → deck, glass, roofs, brick → the finished home above Laguna Beach by day, then at sunset, with the price →
  back to the brick. `preview.html` + `src/preview.js`.
- **Build film** (`public/media/homable-build-v6.mp4`, 21.4 s): `film.html` + `src/film.js`.
- Re-record (dev server on :4175):

```
python3 tools/recpreview.py 0 420
ffmpeg -y -framerate 30 -i /tmp/pv/f%04d.jpg -vf scale=960:540 -c:v libx264 -preset veryfast -crf 24 -profile:v high -pix_fmt yuv420p -movflags +faststart public/media/homable-preview-v7.mp4
python3 tools/rec.py 0 -1
ffmpeg -y -framerate 24 -i /tmp/frames/f%04d.jpg -c:v libx264 -preset veryfast -crf 22 -pix_fmt yuv420p -movflags +faststart public/media/homable-build-v7.mp4
```

- Media under `/media/` is served with a one-year immutable cache: bump the filename (`-v6`…) on every change.

## Search and link previews

- Title, description, canonical (`https://www.mydwell.io/`), robots, Open Graph (image 1200x630 + video) and Twitter
  cards in `tools/index.template.html`. Structured data is one JSON-LD `@graph`: Organization (with logo), WebSite,
  WebPage, Product (the house, $100,000 offer, bedrooms and areas) and VideoObject (the build film).
- `public/sitemap.xml` (with image and video entries), `public/robots.txt`, `public/404.html` (a real 404, no
  catch-all rewrite), and `vercel.json` sends `X-Robots-Tag: noindex` on any `*.vercel.app` host so only the real
  domain is indexed. `film.html`, `preview.html` and `refs.html` are recording pages, not in the build.
- None of it reaches Google or link previews while Vercel password protection is on: crawlers get a 401.

## Ship it

First time (Vercel project linked to this GitHub repo):

```
cd ~/claude/Projects/Renderer/Homes/repo
vercel link --yes --project homes
vercel git connect
```

Every time after (a push is a deploy once `vercel git connect` has run):

```
git add -A && git commit -m "update" && git push
```

Before pushing, check that every file is tracked: `git ls-files | wc -l` should match the real file count.
