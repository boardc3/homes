# Records a clock-driven page frame by frame (dev server on :4175), 1920x1080 at 24 fps.
#   usage: recpage.py PAGE FN OUTDIR FIRST LAST     e.g.  recpage.py reel.html __rf /tmp/reel 0 -1   (LAST = -1 → to the end)
# The page exposes window.__ready, window.__total (seconds) and an async window[FN](t) that draws the frame for time t.
import asyncio, sys, os, time
from playwright.async_api import async_playwright
PAGE, FN, OUT = sys.argv[1], sys.argv[2], sys.argv[3]; a, b = int(sys.argv[4]), int(sys.argv[5]); FPS = 24; W, H = 1920, 1080
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        pg = await br.new_page(viewport={'width': W, 'height': H}); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://127.0.0.1:4175/' + PAGE); await pg.wait_for_function('window.__ready===true', timeout=180000)
        total = await pg.evaluate('window.__total'); n = round(total * FPS); e = n if b < 0 else min(b, n)
        print('total', total, 'frames', n, flush=True); os.makedirs(OUT, exist_ok=True); t0 = time.time()
        for i in range(a, e):
            await pg.evaluate(f'window.{FN}({i / FPS})')
            await pg.screenshot(path=f'{OUT}/f{i:04d}.jpg', type='jpeg', quality=95)
        print('done', a, e, round(time.time() - t0, 1), 's', errs or '', flush=True)
        await br.close()
asyncio.run(main())
