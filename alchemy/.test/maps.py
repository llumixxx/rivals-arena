# 맵 여러 곳 분위기 확인 (조명·파티클·전투)
import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--allow-file-access-from-files','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    ctx=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True)
    await ctx.add_init_script("window.NET_PREFIX='mapt-';window.NET_CFG={host:'127.0.0.1',port:9000,path:'/',secure:false}")
    pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('file:///home/claude/alchemy2/index.html'); await pg.wait_for_timeout(400)
    await pg.tap('[data-g="m"]'); await pg.fill('#nameIn','하랑'); await pg.tap('#startBtn'); await pg.wait_for_timeout(300); await pg.tap('#mbox [data-close]')
    await pg.evaluate('''()=>{A.S.lv=60;for(const [c,g] of [['greatsword',8],['armor',7],['helm',6],['cape',7],['boots',6],['shield',6]]){const id=A.BYCAT[c][g][0];const i={u:A.S.uid++,id,p:500,up:0,el:'',s:[],boss:0,by:'t'};A.S.items.push(i);A.autoEquipNew(i);}A.invalidate();A.S.hp=null;A.S.hair='blonde';A.S.hs=3}''')
    for mi in [0,1,6,7,9,12,13,14]:
      await pg.evaluate(f'()=>{{A.World.enter({mi});const W=A.World,m=W.mons[0];m.st.hp=m.hp=1e7;W.hero.x=m.x-34;W.hero.y=m.y;W.hero.tx=W.hero.x;W.hero.ty=W.hero.y;W.cam.x=W.hero.x-180;W.cam.y=W.hero.y-250;W.startFight(m);W.task.pf.hp=1e9}}')
      await pg.wait_for_timeout(1400)
      await pg.locator('#mapWrap').screenshot(path=f'/home/claude/alchemy2/.test/w{mi:02d}.png')
    print('errs',errs); await b.close()
asyncio.run(main())
