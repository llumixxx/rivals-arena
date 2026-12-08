import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--allow-file-access-from-files','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    ctx=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=2)
    await ctx.add_init_script("window.NET_PREFIX='dbg-';window.NET_CFG={host:'127.0.0.1',port:9000,path:'/',secure:false}")
    pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:errs.append(m.text) if m.type in('error','warning') else None)
    await pg.goto('file:///home/claude/alchemy2/index.html'); await pg.wait_for_timeout(400)
    await pg.click('[data-g="m"]'); await pg.fill('#nameIn','하랑'); await pg.click('#startBtn'); await pg.wait_for_timeout(300); await pg.click('#mbox [data-close]'); await pg.wait_for_timeout(800)
    print(await pg.evaluate('()=>({is3D:A.World.is3D, s:A.R3.toScreen(180,300,0), s2:A.R3.toScreen(0,480,0), cv:[document.getElementById("map3d").width,document.getElementById("map3d").height]})'))
    print(errs[:8]); await b.close()
asyncio.run(main())
