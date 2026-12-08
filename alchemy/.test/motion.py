# 무기별 공격 동작 확인 (동작 중 무기가 사라지지 않는지, 닿는 순간 숫자)
import asyncio
from playwright.async_api import async_playwright
from PIL import Image
SHOT='/home/claude/alchemy2/.test/'
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--allow-file-access-from-files'])
    ctx=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=1)
    await ctx.add_init_script("window.NET_PREFIX='mo-';window.NET_CFG={host:'127.0.0.1',port:9000,path:'/',secure:false}")
    pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('file:///home/claude/alchemy2/index.html'); await pg.wait_for_timeout(600)
    await pg.click('[data-g="f"]'); await pg.fill('#nameIn','모션'); await pg.click('#startBtn'); await pg.wait_for_timeout(400); await pg.click('#mbox [data-close]'); await pg.wait_for_timeout(1500)
    rows=[]
    for cat in ['sword','greatsword','spear','dagger','axe','bow','crossbow','staff','tome','hammer']:
      await pg.evaluate(f'''()=>{{const S=A.S;const id=Object.keys(A.ITEM).find(k=>A.ITEM[k].cat==='{cat}'&&A.ITEM[k].grade===5);const i={{u:S.uid++,id,p:50,up:0,el:'',s:[],by:'t'}};S.items.push(i);S.equip.weapon=i.u;A.invalidate();
        const W=A.World;W.enter(1);const m=W.mons.find(m=>m.alive);m.st.hp=m.hp=1e7;m.x=W.hero.x+40;m.y=W.hero.y;W.hero.tx=W.hero.x;W.hero.ty=W.hero.y;W.cam.x=W.hero.x-W.VW/2;W.cam.y=W.hero.y-W.VH/2;W.startFight(m);W.task.pf.hp=W.task.pf.maxHp=1e9;W.task.pf.cd=0.05}}''')
      fr=[]
      for k in range(7):
        await pg.wait_for_timeout(85)
        pos=await pg.evaluate('()=>A.World.toClient(A.World.hero.x,A.World.hero.y,40)')
        el=await pg.query_selector('#mapCv'); await pg.screenshot(path='/tmp/m.png', clip={'x':pos[0]-50,'y':pos[1]-55,'width':130,'height':95})
        fr.append(Image.open('/tmp/m.png').copy())
      rows.append((cat,fr))
    W=130*7; H=95*len(rows); s=Image.new('RGB',(W,H))
    for r,(cat,fr) in enumerate(rows):
      for k,im in enumerate(fr): s.paste(im,(k*130,r*95))
    s.save(SHOT+'motion.png'); print('errs',errs)
    await b.close()
asyncio.run(main())
