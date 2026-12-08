# 빠른 확인: 시작 → 탐험 화면 스크린샷, 오류 수집
import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--allow-file-access-from-files','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    ctx=await b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=2)
    pg=await ctx.new_page(); errs=[]
    pg.on('pageerror',lambda e:errs.append('PAGEERR '+str(e)))
    pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
    await pg.goto('file:///home/claude/alchemy2/index.html'); await pg.wait_for_timeout(700)
    await pg.screenshot(path='/home/claude/alchemy2/.test/s01_start.png')
    await pg.tap('[data-g="f"]'); await pg.fill('#nameIn','하랑'); await pg.tap('#startBtn'); await pg.wait_for_timeout(400)
    await pg.tap('#mbox [data-close]'); await pg.wait_for_timeout(1500)
    await pg.screenshot(path='/home/claude/alchemy2/.test/s02_explore.png')
    for s in ['alch','bag','town','online','book']:
      await pg.tap(f'#nav [data-s="{s}"]'); await pg.wait_for_timeout(300); await pg.screenshot(path=f'/home/claude/alchemy2/.test/s03_{s}.png')
    print('net', await pg.evaluate('()=>[A.Net.state,A.Net.err]'))
    print('\n'.join(errs[:20]))
    await b.close()
asyncio.run(main())
