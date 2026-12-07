# 자동 착용 확인: 연성하면 슬롯마다 가장 센 장비를 끼고 있어야 함
import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--allow-file-access-from-files','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    await ctx.add_init_script("window.NET_PREFIX='aeq-';window.NET_CFG={host:'127.0.0.1',port:9000,path:'/',secure:false}")
    pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('file:///home/claude/alchemy2/index.html'); await pg.wait_for_timeout(400)
    await pg.tap('[data-g="f"]'); await pg.fill('#nameIn','민준'); await pg.tap('#startBtn'); await pg.wait_for_timeout(300); await pg.tap('#mbox [data-close]')
    r=await pg.evaluate('''()=>{for(const m of A.MATS)A.addMat(m.id,50);for(let k=0;k<800;k++){const ids=A.MAPS[k%15].matIds;A.craft([ids[k%7],ids[(k*3)%10],ids[(k*5)%10]])}
      const bad=[];const best={};A.S.items.forEach(i=>{const s=A.ITEM[i.id].slot;if(!best[s]||A.itemScore(i)>A.itemScore(best[s]))best[s]=i});
      for(const s in best){const e=A.findItem(A.S.equip[s]);if(!e||A.itemScore(e)<A.itemScore(best[s]))bad.push(s)} return {slots:Object.keys(best).length,bad}}''')
    print('auto equip after crafts', r)
    await pg.evaluate('()=>{A.S.autoEq=false;const id=A.BYCAT.sword[8][0];const i={u:A.S.uid++,id,p:9999,up:0,el:"",s:[],boss:0,by:"t"};A.S.items.push(i);A.autoEquipNew(i);window._u=i.u}')
    print('off respected', await pg.evaluate('()=>A.S.equip.weapon!==window._u'))
    await pg.tap('#nav [data-s="bag"]'); await pg.tap('#autoEq'); await pg.wait_for_timeout(300)
    print('button equips best', await pg.evaluate('()=>A.S.equip.weapon===window._u'), (await pg.inner_text('#toast'))[:40])
    await pg.screenshot(path='/home/claude/alchemy2/.test/v10_autoeq.png')
    print('errs',errs); await b.close()
asyncio.run(main())
