# Massing references for photoreal renders: render the built-out model from exact cameras.
# usage: python3 tools/refshots.py OUTDIR name ...   (dev server on :4175)
import asyncio, json, os, sys
from playwright.async_api import async_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
d=json.load(open(R+'/src/data/model.json'))['dims']; CX=(d['xmin']+d['xmax'])/2; CY=(d['ymin']+d['ymax'])/2
def rel(e,t,fov): return (e[0]-CX,e[1]-CY,e[2],t[0]-CX,t[1]-CY,t[2],fov)
# model inches: x east, y north, z up (deck top = 15)
SHOTS={
 'A_lake_ne':  (760,880,120,-10,0,95,40),                        # story hero camera (already relative)
 'W_walk':     rel((95,318,81),(331,268,92),64),                  # on the patio, looking east along the walkway through the north arch
 'S_sw':       rel((-430,-560,80),(270,150,105),40),               # south-west approach
 'S_nw':       rel((-380,760,82),(290,150,110),40),                # north-west: patio, front door, arch
 'I1_living':  rel((262,152,72),(2,99,62),60),                     # from the kitchen end looking west to the glass gable
 'I2_kitchen': rel((40,150,72),(291,90,64),60),                    # from the living zone looking east to the kitchen on the brick wall
 'I3_bedroom': rel((508,262,68),(331,226,52),62),                  # bedroom 2: bed on the brick wall, north glass right
}
names=sys.argv[2:] or list(SHOTS)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        pg=await b.new_page(viewport={'width':1920,'height':1080})
        await pg.goto('http://127.0.0.1:4175/refs.html'); await pg.wait_for_function('window.__ready===true')
        for n in names:
            s=SHOTS[n]; s=s if isinstance(s,tuple) and len(s)==7 else s
            await pg.evaluate(f'window.__shot(1920,1080,{",".join(map(str,s))})'); await pg.wait_for_timeout(200)
            await pg.screenshot(path=f'{sys.argv[1]}/{n}.png')
        await b.close()
asyncio.run(main())
