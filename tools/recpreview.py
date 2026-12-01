import asyncio,os,sys,time
from playwright.async_api import async_playwright
FPS=30; W,H=1280,720
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        pg=await b.new_page(viewport={'width':W,'height':H})
        await pg.goto('http://127.0.0.1:4175/preview.html'); await pg.wait_for_function('window.__ready===true && !!window.__pv')
        await pg.evaluate(f'window.__size({W},{H})')
        await pg.wait_for_function("[...document.images].every(i=>i.complete && i.naturalWidth>0)")
        T=await pg.evaluate('window.__ptotal'); n=int(T*FPS); os.makedirs('/tmp/pv',exist_ok=True)
        a,e=(int(sys.argv[1]),min(int(sys.argv[2]),n)) if len(sys.argv)>2 else (0,n)
        for i in range(a,e):
            await pg.evaluate(f'window.__pv({i/FPS})')
            await pg.screenshot(path=f'/tmp/pv/f{i:04d}.jpg',type='jpeg',quality=92)
        print('frames',n,'total',T); await b.close()
asyncio.run(main())
