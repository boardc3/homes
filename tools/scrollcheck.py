# Checks the site's two build sections after a change (dev server on :4175):
#   screenshots at a run of scroll positions, desktop and phone, as contact sheets in /tmp/scroll_*.jpg
#   draw calls at each position, and the frame rate while each build is driven through at a steady pace
# The browser here draws in software, so the frame rates only mean something compared with a run before the change.
#   usage: python3 tools/scrollcheck.py [PORT]
import asyncio, io, sys
from playwright.async_api import async_playwright
from PIL import Image, ImageDraw
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 4175
POS = {'story': [0, .03, .08, .3, .58, .72, .8, .9, .97, 1], 'lot': [0, .07, .11, .15, .22, .38, .5, .59, .66, .72, .82, .89, .94, 1]}
RUN = {'story': (.08, .84), 'lot': (.16, .60)}
GO = "(a) => { const s = document.getElementById(a[0]), st = s.querySelector('.sticky,.lot-sticky'); window.scrollTo(0, s.offsetTop + a[1] * (s.offsetHeight - st.offsetHeight)); }"
PACE = """async (a) => { const [id, p0, p1, secs] = a, s = document.getElementById(id), st = s.querySelector('.sticky,.lot-sticky'), len = s.offsetHeight - st.offsetHeight;
  window.scrollTo(0, s.offsetTop + p0 * len); await new Promise((r) => setTimeout(r, 1500));
  return await new Promise((res) => { const t0 = performance.now(); let n = 0, worst = 0, last = t0;
    const step = (now) => { const k = (now - t0) / (secs * 1000), d = now - last; last = now; if (n) worst = Math.max(worst, d); n++;
      if (k >= 1) return res({ fps: +(n / secs).toFixed(1), worst_ms: Math.round(worst) });
      window.scrollTo(0, s.offsetTop + (p0 + (p1 - p0) * k) * len); requestAnimationFrame(step); };
    requestAnimationFrame(step); }); }"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        for name, w, h, mob in (('desktop', 1440, 900, False), ('phone', 390, 844, True)):
            ctx = await b.new_context(viewport={'width': w, 'height': h}, is_mobile=mob, has_touch=mob); pg = await ctx.new_page(); errs = []
            await pg.add_init_script('window.__dbg = true'); pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.goto(f'http://127.0.0.1:{PORT}/'); await pg.wait_for_load_state('load'); await pg.wait_for_timeout(2500)
            for sec, ps in POS.items():
                tw = 480 if not mob else 274; th = round(tw * h / w); cols = 5 if not mob else 7; sheet = Image.new('RGB', (cols * tw, ((len(ps) + cols - 1) // cols) * th), (30, 30, 30)); calls = []
                for i, q in enumerate(ps):
                    await pg.evaluate(GO, [sec, q]); await pg.wait_for_timeout(1200)
                    calls.append(await pg.evaluate(f'(window.__gl || [])[{0 if sec == "story" else 1}]?.info.render.calls ?? 0'))
                    t = Image.open(io.BytesIO(await pg.screenshot(type='jpeg', quality=80))).convert('RGB').resize((tw, th), Image.LANCZOS); d = ImageDraw.Draw(t)
                    d.rectangle([0, 0, 110, 14], fill=(0, 0, 0)); d.text((4, 2), f'{sec} {q}', fill=(255, 255, 0)); sheet.paste(t, ((i % cols) * tw, (i // cols) * th))
                sheet.save(f'/tmp/scroll_{name}_{sec}.jpg', quality=85)
                pace = await pg.evaluate(PACE, [sec, *RUN[sec], 6])
                print(f'{name:8s}{sec:6s} draw calls at each stop {calls}   through the build: {pace}')
            if errs: print('page errors:', errs[:5])
            await ctx.close()
        await b.close()
asyncio.run(main())
