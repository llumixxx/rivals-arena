# 배포된 Vercel 주소 확인 (공용 광장과 안 섞이게 접두어만 바꿈)
import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=2)
    await ctx.add_init_script("window.NET_PREFIX='livecheck-';")
    pg=await ctx.new_page(); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('https://rivals-arenaharang2.vercel.app/alchemy',wait_until='networkidle'); await pg.wait_for_timeout(800)
    print('url',pg.url,'title',await pg.title())
    await pg.tap('[data-g="f"]'); await pg.fill('#nameIn','테스트'); await pg.tap('#startBtn'); await pg.wait_for_timeout(300); await pg.tap('#mbox [data-close]')
    for _ in range(40):
      if await pg.evaluate('()=>A.Net.state==="on"'): break
      await pg.wait_for_timeout(250)
    print('net', await pg.evaluate('()=>[A.Net.state,A.Net.err]'), 'font', await pg.evaluate('()=>[A.MAPS.length,!!A.autoEquipAll,!!A.ART.metal,document.fonts.check("14px Gowun Dodum")]'))
    await pg.wait_for_timeout(800); await pg.screenshot(path='/home/claude/alchemy2/.test/live.png'); print('errors',errs); await b.close()
asyncio.run(main())
