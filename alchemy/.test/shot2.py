import sys,asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--allow-file-access-from-files'])
    pg=await b.new_page(viewport={'width':int(sys.argv[3]),'height':int(sys.argv[4])}); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
    await pg.goto('file://'+sys.argv[1]); 
    for _ in range(50):
      await pg.wait_for_timeout(200)
      if await pg.title()=='done': break
    await pg.screenshot(path=sys.argv[2]); print('errs',errs[:5]); await b.close()
asyncio.run(main())
