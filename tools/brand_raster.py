# GHC · Good House Co: rasterise brand assets with headless Chrome: favicons/app icons from favicon.svg, and the 1200x630 social preview.
import asyncio, base64, os, sys
from playwright.async_api import async_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
B=R+'/public/brand/'
fav=open(B+'favicon.svg').read()
logo_l=open(B+'ghc-logo-light.svg').read()
hero=base64.b64encode(open(R+'/public/media/ghc-laguna-dusk.jpg','rb').read()).decode()
OG=f'''<html><head><style>
@font-face{{font-family:F;src:url(data:font/woff2;base64,{base64.b64encode(open(R+"/node_modules/@fontsource/fraunces/files/fraunces-latin-600-normal.woff2","rb").read()).decode()})}}
html,body{{margin:0;width:1200px;height:630px;overflow:hidden;background:#14171A}}
.bg{{position:absolute;inset:0;background:url(data:image/jpeg;base64,{hero}) center 40%/cover}}
.sh{{position:absolute;inset:0;background:linear-gradient(0deg,rgba(10,12,13,.88) 0%,rgba(10,12,13,.6) 24%,rgba(10,12,13,0) 46%),linear-gradient(180deg,rgba(10,12,13,.55) 0%,rgba(10,12,13,0) 28%)}}
.lg{{position:absolute;left:56px;top:40px}}.lg svg{{height:76px;width:auto}}
.c{{position:absolute;left:56px;right:56px;bottom:46px;color:#F3F0E8;display:flex;flex-direction:column;gap:14px}}
h1{{margin:0;font:600 46px/1.04 F,Georgia,serif;letter-spacing:-.02em;max-width:900px}}
p{{margin:0;font:600 17px ui-monospace,Menlo,monospace;letter-spacing:.14em;text-transform:uppercase;color:#E3A08A}}
</style></head><body><div class="bg"></div><div class="sh"></div><div class="lg">{logo_l}</div><div class="c"><h1>The home you were told you couldn’t afford.</h1><p>$100,000 · Two bedrooms · Glass and brick</p></div></body></html>'''
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        for n,sz in [('favicon-32',32),('apple-touch-icon',180),('icon-192',192),('icon-512',512)]:
            pg=await b.new_page(viewport={'width':sz,'height':sz})
            await pg.set_content(f'<html><body style="margin:0;background:transparent">{fav.replace("width=\"64\" height=\"64\"",f"width=\"{sz}\" height=\"{sz}\"")}</body></html>')
            await pg.screenshot(path=B+n+'.png',omit_background=True); await pg.close()
        pg=await b.new_page(viewport={'width':1200,'height':630}); await pg.set_content(OG); await pg.wait_for_timeout(600)
        await pg.screenshot(path=B+'og-image-v5.jpg',type='jpeg',quality=88); await b.close()
asyncio.run(main())
