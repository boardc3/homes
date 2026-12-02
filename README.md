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
2. **On a real lot** (`src/lotstory.js`, just below the hero): four beats. The owner's lot (a quick push from the path
   photograph into the clearing), both houses going up in one continuous move at golden hour, the two finished homes
   (one red brick, one travertine), then in to one home and the price. Stills and transforms only, with the build live
   in three.js and two short living loops (wind in the grass) under the build and under the last picture. On a phone
   the picture is cropped to a tall band and pans from house to house. A button opens the 27 s film.
3. **Spaces (right-scroll)** (`src/more.js`): eight finished views, each with a key plan of its camera: Laguna at sunset,
   the walk-through arch, living room, kitchen, bedroom, a suburban street, a backyard, the lake at blue hour.
4. **Finishes** (`src/finishes.js`): sixteen finish studies (four places × four corners), each a different brick, stone
   and tile palette, in a filterable grid with a lightbox.
5. **Price**, **3D model** (`src/viewer.js`: Frame / Finished, drag to turn, preset views including the arch),
   **Film** (21.4 s, rendered frame by frame from the model: `film.html` + `src/film.js`, recorded with `tools/rec.py`).
6. **Plan** (`tools/floorplan.py` → `src/data/floorplan.svg`: walls, glass, doors and swings, the brick wall with its
   doorway and arches, furniture to scale), **elevations**, **roofs**, **numbers**: all generated from the model.

## How the scroll is kept quick and smooth

- **Length.** The three pinned sections are 400vh (story), 340vh (lot) and 338vh (spaces): about half what they were.
  Heights are in `src/style.css` (`#story`, `#lot`, `#more`); the timelines are fractions of them, so changing a height
  only changes the pace.
- **One draw call a colour, not two a part.** A part is its own mesh and edge lines only while it is being placed. Once
  a stage or layer is in, `bake()` in `src/scene.js` has one merged mesh and one merged set of lines for it, so the
  finished house is about 70 draw calls instead of about 740 (the two houses on the lot: about 135 instead of about
  1,500). Draw order is pinned so the merged picture is the one sorting gives.
- **Nothing to scrub.** The lot section's camera moves are transforms of stills, composited on the GPU; the frame
  sequences are only in the film.
- **A layout that holds still.** Sizes come from the pinned box (100svh), not `innerHeight`, so a phone's toolbar
  sliding away mid-scroll does not re-lay-out the stage. The caption card keeps a steady height and arrives once a
  chapter; inside a chapter only its words change.
- **Scroll is the only driver.** Position is a pure function of scroll, with a 70 ms glide that is the same at any
  refresh rate. Nothing scrolls the page on its own: the spaces gallery holds each picture for part of its stretch of
  scroll instead of snapping to it afterwards.
- Check after changes: `tools/scrollcheck.py` (dev server on :4175) screenshots both build sections at a run of scroll
  positions on desktop and phone sizes and reports draw calls and frame rate through each build.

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

## The lot film and the lot section

Everything is locked to one camera, `src/lotcam.js` (a phone at eye height in the clearing), and one site plate.

- **Stills.** `lot.html` + `src/lot.js` draw the 3D massing of both houses over the empty golden-hour plate
  (`refs/lot/plate_full.jpg`); nano_banana_pro at 4K is locked to that massing plus an approved photo of the design, so
  the rooms land where the plan puts them (bedrooms in the wide wing, living room behind the patio). The close-up of the
  brick house is rendered the same way from a crop of the massing, then pasted back into the wide frame, so the wide
  and the close-up show the identical house. References are on the `lot` branch under `refs/lot/`.
- **Clips** (Kling 3.0, start and end frame given, so each lands exactly on its still): photo 1 → photo 2, photo 2 →
  golden hour, the living plate, the push in from two homes to one (4K), the living close-up (4K).
  `python3 tools/lotclip_qc.py NAME URL START END [lock region]` downloads a clip into `lotwork/` (git-ignored),
  extracts its frames and scores how exactly it starts and lands (edge agreement) and whether a locked shot drifted.
- **Build.** `src/lotbuild.js` is the hero build drawn twice with the lot camera: stake-out, the ten frame steps,
  deck, glass, roofs, feature wall. The site plays it as one move under one caption; the film captions every step.
- **Film** (`public/media/homable-lot-film-v2.mp4`, 27 s, white HOMABLE logo throughout; 1080p master in `masters/`): `lotfilm.html` is the site's
  lot section on one screen, driven by the clock. Re-record (dev server on :4175, clips already in `lotwork/`):

```
python3 tools/build_index.py
python3 tools/reclot.py 0 -1
ffmpeg -y -framerate 24 -i /tmp/lotfilm/f%04d.jpg -vf scale=1600:900:flags=lanczos -c:v libx264 -preset slow -crf 25 -maxrate 4.5M -bufsize 9M -pix_fmt yuv420p -profile:v high -movflags +faststart public/media/homable-lot-film-v3.mp4
```

- **Site assets.** `python3 tools/lotweb.py` writes the two seamless living loops. Restart the dev server after adding
  files to `public/`: Vite lists that folder once, at start.

## The overview film

`masters/HOMABLE-overview-30s.mp4` (30.0 s, 1080p, with sound): everything in one cut, with a pop-up card on every beat.
The logo as a sign on brick → it lies down as the staked footprint → the ten frame steps and the four enclosure layers
(the hero build, driven by the clock, with the running tube and floor-area counters) → Laguna, day into sunset (a
Kling time-lapse between the two approved stills) → the plan → inside → eight of the sixteen finishes → lake, street,
backyard → two homes on the real lot → the price. It never mentions a website: no address, no "scroll", no "above".

- `reel.html` + `src/reel.js`: the timeline (`S`), the pop-up schedule (`EV`) and the copy are at the top of `reel.js`.
  `initStory({ preview, center, shift })` draws the build; `shift` slides it aside to make room for the cards.
- The film runs on a bar grid: 100 BPM in four, a downbeat every 2.4 s from 0.8 s. The frame (3.2 s), the photograph
  (12.8), the plan (15.2), the finishes (20.0), the other settings (22.4), the lot (24.8) and the price (27.2) each open
  a bar; every build step takes one beat.
- Sound, `tools/reelmix.py`: the score (a 31 s instrumental at the same tempo) is laid on the film in whole bars, so its
  accent opens the frame, its drop is the photograph and its final hit is the price. On top, all quiet: a reversed swell
  into the first chord, a whoosh as the sign lies down, one soft tick per build step, a rising whoosh into the
  photograph, a reverb tail under the price. Mastered to -14 LUFS, true peak under -1 dBFS. The script prints its own
  checks: every film beat against the score's onsets, the level bar by bar, each splice, each effect against the music.
- The raw sounds are in `lotwork/audio/` and not in the repo (licensed for use in the film, not for redistribution);
  `prompts/lot.md` lists where each came from.
- Needs the frame sequences `TLa`, `C4k` and `D4k` in `lotwork/frames/` (see `prompts/lot.md`). `reel.html?lapse=none`
  falls back to a plain cross-fade from day to sunset.
- Re-record and re-mix (dev server on :4175):

```
python3 tools/recpage.py reel.html __rf /tmp/reelf 0 -1
python3 tools/reelcues.py
python3 tools/reelmix.py /tmp/reelf masters/HOMABLE-overview-30s.mp4
```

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
