# 3D 캐릭터 가까이 보기
import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--allow-file-access-from-files','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    ctx=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=2)
    await ctx.add_init_script("window.NET_PREFIX='h3-';window.NET_CFG={host:'127.0.0.1',port:9000,path:'/',secure:false}")
    pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('file:///home/claude/alchemy2/index.html'); await pg.wait_for_timeout(400)
    await pg.click('[data-g="f"]'); await pg.fill('#nameIn','하랑'); await pg.click('#startBtn'); await pg.wait_for_timeout(300); await pg.click('#mbox [data-close]')
    await pg.evaluate('''()=>{A.S.lv=60;for(const [c,g] of [['sword',8],['armor',7],['helm',6],['cape',7],['boots',6],['shield',6],['gloves',5]]){const id=A.BYCAT[c][g][0];const i={u:A.S.uid++,id,p:500,up:0,el:'',s:[],boss:0,by:'t'};A.S.items.push(i);A.autoEquipNew(i);}A.invalidate();A.S.face='smile'}''')
    await pg.evaluate('()=>{A.World.enter(0);A.World.hero.x=180;A.World.hero.y=330;A.World.hero.tx=180;A.World.hero.ty=330}'); await pg.wait_for_timeout(1500)
    await pg.locator('#mapWrap').screenshot(path='/home/claude/alchemy2/.test/h1.png')
    await pg.evaluate('()=>{A.World.hero.tx=60;A.World.hero.ty=330}'); await pg.wait_for_timeout(500)
    await pg.locator('#mapWrap').screenshot(path='/home/claude/alchemy2/.test/h2.png')
    print('errs',errs); await b.close()
asyncio.run(main())
