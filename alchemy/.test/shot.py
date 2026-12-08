import asyncio,sys
from playwright.async_api import async_playwright
async def main(url,out,w=420,h=900):
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--allow-file-access-from-files','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':w,'height':h}); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(url); await pg.wait_for_timeout(600); await pg.screenshot(path=out,full_page=True); print('errors',errs); await b.close()
asyncio.run(main(sys.argv[1],sys.argv[2]))
