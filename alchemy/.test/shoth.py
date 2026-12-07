import sys,asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--allow-file-access-from-files','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':int(sys.argv[3]) if len(sys.argv)>3 else 1200,'height':600}); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('file://'+sys.argv[1]); await pg.wait_for_timeout(800); await pg.screenshot(path=sys.argv[2],full_page=True); print('errs',errs); await b.close()
asyncio.run(main())
