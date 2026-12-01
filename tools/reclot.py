# Records the lot film frame by frame from lotfilm.html (dev server on :4175).  usage: reclot.py FIRST LAST  (LAST = -1 → to the end)
import asyncio, sys, os, time
from playwright.async_api import async_playwright
FPS = 24; W, H = 1920, 1080; OUT = '/tmp/lotfilm'
a, b = int(sys.argv[1]), int(sys.argv[2])
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        pg = await br.new_page(viewport={'width': W, 'height': H}); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://127.0.0.1:4175/lotfilm.html'); await pg.wait_for_function('window.__ready===true', timeout=120000)
        total = await pg.evaluate('window.__total'); n = round(total * FPS); e = n if b < 0 else min(b, n)
        print('total', total, 'frames', n, flush=True); os.makedirs(OUT, exist_ok=True); t0 = time.time()
        for i in range(a, e):
            await pg.evaluate(f'window.__lf({i / FPS})')
            await pg.screenshot(path=f'{OUT}/f{i:04d}.jpg', type='jpeg', quality=95)
        print('done', a, e, round(time.time() - t0, 1), 's', errs or '', flush=True)
        await br.close()
asyncio.run(main())
