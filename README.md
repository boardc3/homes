# GHC · Good House Co — build presentation site (repo: homes)

Live: https://www.mydwell.io (Vercel project `homes`, deploys on every push to `main`).

One guided scroll story, then the technical set:

1. **Story** (`src/story.js`): a sticky stage driven only by scroll position. Chapter 1 bare ground with the staked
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

## Brand — GHC · Good House Co

- **Mark**: the house end-on as one line: the gable of the living wing on the left, the brick wall (brick-red bar, with
  the walk-through arch at its foot) rising above both roofs, the shed roof of the bedroom wing on the right, all on one
  deck line.
- **Wordmark**: "GHC" in Fraunces 600, with "GOOD HOUSE CO" beneath, letter-spaced to the same width; outlined to
  paths, so the logo never depends on a web font (Fraunces: SIL Open Font License).
- **Colours**: Ink #14171A · Paper #F3F0E8 · Brick #9B3E2B · Mute #5D6166.
- **Files**: `public/brand/` — ghc-logo(.svg / -light), ghc-mark(-light), favicon.svg / -32.png, apple-touch-icon,
  icon-192/512, og-image-v5.jpg. Regenerate: `python3 tools/brand.py && python3 tools/brand_raster.py`, then
  `python3 tools/build_index.py` (writes `index.html` from `tools/index.template.html` with the logo inlined).

## Link previews (iMessage, Slack, social)

- `og:video` → `public/media/ghc-preview-v5.mp4` (12.5 s seamless loop, 960x540, ~1 MB): Laguna at sunset, the house
  lifts away to the empty hillside (`ghc-laguna-empty-dusk.jpg`), the steel frame draws itself on the site from the
  photograph's own camera, the finished house resolves in place, then the suburban street, the living room and the lake.
- `og:image` → `public/brand/og-image-v5.jpg` (1200x630). All preview URLs are absolute to `https://www.mydwell.io`.
- Re-record: dev server on :4175, `python3 tools/recpreview.py`, then
  `ffmpeg -framerate 30 -i /tmp/pv/f%04d.jpg -vf scale=960:540 -c:v libx264 -crf 24 -pix_fmt yuv420p -movflags +faststart`.
- Media under `/media/` is served with a one-year immutable cache: bump the filename (`-v5`…) on every change.
- Previews need the site to be public (no Vercel Authentication).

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
