# Writes the overview film's cue sheet (lotwork/reel_cues.json) from the page itself: section times, every card, every cut. tools/reelmix.py reads it.
#   needs the dev server on :4175
import os
import asyncio, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        pg=await b.new_page(viewport={'width':1920,'height':1080})
        await pg.goto('http://127.0.0.1:4175/reel.html'); await pg.wait_for_function('window.__ready===true',timeout=180000)
        c=await pg.evaluate('window.__cues'); json.dump(c,open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'lotwork','reel_cues.json'),'w'),indent=1); print(json.dumps(c)[:1500]); await b.close()
asyncio.run(main())
