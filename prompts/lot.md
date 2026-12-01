# Lot film: generation log (1 Dec 2026)

All stills: `nano_banana_pro`, 16:9, 4k. All clips: `kling3_0`, 5 s, 16:9, sound off, start and end frame given.
The prompts are stored with each job on Higgsfield; the references are on the `lot` branch under `refs/lot/`.

## Stills

| What | Job | References |
| --- | --- | --- |
| Empty golden-hour plate (houses removed from the first wide study) | `3a8ada50-e2c7-45b5-850a-4039be984ad2` | first wide study `671762d8-fdda-49a4-9484-4ceac494fc0c` |
| Wide, two houses, locked to `massing_plate_v4.png` (the right, travertine house is used) | `49e68907-aaf8-43d2-aea3-7186f7042e5d` | massing v4 + `design_brick_ne.jpg` |
| Close-up of the brick house, locked to `closeL_massing.png` | `d8d53144-08fb-469f-ac78-920722f17845` | close massing + `design_brick_ne.jpg` |

Local finishing: a stray bathtub at the bedroom's glass corner was replaced with white wall (the bath wall runs to the
corner in the model); the close-up was then pasted into the wide frame at its own crop (x 250, y 566, 2880 × 1608 of
5504 × 3072) with a feathered edge, so the wide and the close-up show the identical house.

## Clips (name in `lotwork/`, job, check against its stills)

| Clip | Job | Start edge | End edge | Notes |
| --- | --- | --- | --- | --- |
| A1b photo 1 → photo 2 (push in, whip right) | `cfd302b3-c70f-4834-8869-2fb81cff4dd6` | 1.000 | 0.994 | used |
| A1a photo 1 → photo 2 (fly through) | `f275ca45-0f9d-4fe5-806e-933c8d5b5c51` | 1.000 | 0.998 | spare |
| A2b photo 2 → golden plate (time-lapse, brush cleared) | `58f62b49-6675-4481-ab58-15ce8944884f` | 1.000 | 0.992 | used |
| A2a same | `0f36f61c-4c9e-4517-a451-4c3b026cd9d7` | | | spare, not checked |
| Bb living plate (start = end) | `c3245824-af5f-4a77-8a51-bab2d03edad0` | 1.000 | 0.999 | used; camera drift 0.19 px max |
| Ba living plate | `2be38652-1967-4981-b189-680c17c2dacd` | 1.000 | 0.999 | spare; drift 0.18 px |
| C4k two homes → one (push in), 4k mode | `7e44410b-131b-4e4f-9703-938e5dd5c445` | 1.000 | 0.977 | used |
| Cpro same, pro mode | `b7796739-acc5-4a78-9e1e-15d96a9c9a97` | 1.000 | 0.974 | spare |
| D4k living close-up (start = end), 4k mode | `39a18ca3-6460-4c27-9d63-24abc2c941a5` | 1.000 | 1.000 | used; drift 0.02 px |
| Dpro same, pro mode | `426b7650-614f-415d-9b9f-0886d1253810` | | | spare, not checked |

Edge = cosine of the two gradient-magnitude maps (first or last frame against its still); 0.94 to 1.00 is clean.
The five clips the film and the site use, as `tools/lotclip_qc.py` wants them (stills are on the `lot` branch, `refs/lot/`):

```
U=https://d8j0ntlcm91z4.cloudfront.net/user_30NKBQ4uWUNRJf5wiWDTDHQwpL6
python3 tools/lotclip_qc.py A1b $U/hf_20261201_214836_cfd302b3-c70f-4834-8869-2fb81cff4dd6.mp4 refs/lot/photo1_16.jpg refs/lot/photo2_16.jpg
python3 tools/lotclip_qc.py A2b $U/hf_20261201_214837_58f62b49-6675-4481-ab58-15ce8944884f.mp4 refs/lot/photo2_16.jpg refs/lot/plate16.jpg
python3 tools/lotclip_qc.py Bb $U/hf_20261201_214836_c3245824-af5f-4a77-8a51-bab2d03edad0.mp4 refs/lot/plate16.jpg refs/lot/plate16.jpg 0.1,0.02,0.9,0.42
python3 tools/lotclip_qc.py C4k $U/hf_20261201_214838_7e44410b-131b-4e4f-9703-938e5dd5c445.mp4 refs/lot/film/wide16.jpg refs/lot/film/close16.jpg
python3 tools/lotclip_qc.py D4k $U/hf_20261201_214838_39a18ca3-6460-4c27-9d63-24abc2c941a5.mp4 refs/lot/film/close16.jpg refs/lot/film/close16.jpg 0.12,0.27,0.88,0.72
```

## Overview film (reel.html): Laguna, day into sunset

`kling3_0`, pro, 5 s, start = `refs/reel/laguna-day_16.jpg`, end = `refs/reel/laguna-dusk_16.jpg` (branch `reel-refs`):
a locked-off time-lapse. Both takes start and land on their stills (edge 1.000 and 0.999); the house holds its shape.
The two stills sit about 9 px apart at 1080p, so the clip drifts by that much over its length.

| Clip | Job | Notes |
| --- | --- | --- |
| TLa | `a25ef913-e6da-4b59-84bf-20e3b5543f44` | used |
| TLb | `158cb552-b633-4e27-a5c7-404c466a2f77` | spare |

```
U=https://d8j0ntlcm91z4.cloudfront.net/user_30NKBQ4uWUNRJf5wiWDTDHQwpL6
python3 tools/lotclip_qc.py TLa $U/hf_20261201_224757_a25ef913-e6da-4b59-84bf-20e3b5543f44.mp4 refs/reel/laguna-day_16.jpg refs/reel/laguna-dusk_16.jpg
```

## The overview film's sound (1 Dec 2026)

Score: `elevenlabs_music_v2_5`, 31 s, instrumental, job `98d68034-8589-4a65-b6f8-ddeb3f911f61` (used; kept as
`lotwork/audio/music_a.mp3`). Brief: 100 BPM, 4/4, D major; felt piano, warm pad, muted plucks, soft kick, upright
bass; a quiet build to 0:12, the full arrangement from 0:13, a final chord at 0:27. Measured: 100.006 BPM, every
downbeat within 3 ms of a straight line, thirteen bars: intro chord (1), quiet pulse (2 to 4), accent (5), quiet (6),
lift (7), turnaround with a riser (8), full band (9 to 12), final hit (13). The film uses bars 1, 5 to 10, 9 to 13.

A second take with the structure spelled out bar by bar (job `f4e8e107-0d4f-4b52-a758-9087eb37ed87`) came back flat
(loudness range 1.9 LU, a chord every 3 s against a 2.4 s bar): not used.

Sound effects, Epidemic Sound through Higgsfield (`search_sound_effects`, `download_sound_effect`; one download per
track per delivered version of the film):

| File in `lotwork/audio/sfx/` | Id | Title | Used for |
| --- | --- | --- | --- |
| `whoosh_soft_airy` | `073cf199-3d1b-4a67-9128-a5abd13870ff` | Designed, Whoosh, Soft Airy | the sign lies down |
| `whoosh_airy_clean` | `89724499-5922-4782-883c-918c941346fb` | Swooshes, Whoosh, Airy, Clean, Short, Light, Crisp | into the photograph |

The ticks, the reversed swell and the reverb tail are made in `tools/reelmix.py`.
