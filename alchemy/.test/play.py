# 혼자 처음부터 끝까지: 채집·전투·연성·장착·강화·마법부여·상점·레이드·연습결투·도감·저장
import asyncio, random
from playwright.async_api import async_playwright
URL='file:///home/claude/alchemy2/index.html'; SHOT='/home/claude/alchemy2/.test/'
INIT="window.NET_CFG={host:'127.0.0.1',port:9000,path:'/',secure:false};window.NET_PREFIX='solo%d-';"%random.randint(1,9999)
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--allow-file-access-from-files','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    ctx=await b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=2)
    await ctx.add_init_script(INIT); pg=await ctx.new_page(); errs=[]
    pg.on('pageerror',lambda e:errs.append('PAGEERR '+str(e))); pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
    await pg.goto(URL); await pg.wait_for_timeout(500)
    await pg.tap('[data-g="m"]'); await pg.fill('#nameIn','하랑'); await pg.tap('#startBtn'); await pg.wait_for_timeout(300); await pg.tap('#mbox [data-close]')
    # 채집 (화면 터치)
    for k in range(6):
      pos=await pg.evaluate('''()=>{const W=A.World;const r=document.querySelector('#mapCv').getBoundingClientRect();const vis=n=>{const p=W.toClient(n.x,n.y,8);return p[0]>r.left+10&&p[0]<r.right-10&&p[1]>r.top+10&&p[1]<r.bottom-10?p:null};for(const n of W.nodes.filter(n=>n.ready)){const p=vis(n);if(p)return p}const n=W.nodes.find(n=>n.ready);W.hero.x=n.x+40;W.hero.y=n.y+40;W.hero.tx=W.hero.x;W.hero.ty=W.hero.y;W.cam.x=Math.max(0,n.x-180);W.cam.y=Math.max(0,n.y-260);return vis(n)}''')
      if not pos: break
      await pg.mouse.click(pos[0],pos[1])
      for _ in range(40):
        await pg.wait_for_timeout(500)
        if await pg.evaluate('()=>!A.World.task'): break
    print('gathered', await pg.evaluate('()=>Object.entries(A.S.mats).map(([k,v])=>A.MAT[k].name+"="+v).join(", ")'))
    await pg.screenshot(path=SHOT+'p01_gather.png')
    # 맨손 전투
    pos=await pg.evaluate('''()=>{const W=A.World;const r=document.querySelector('#mapCv').getBoundingClientRect();for(const m of W.mons.filter(m=>m.alive)){const p=W.toClient(m.x,m.y,12);if(p[0]>r.left+10&&p[0]<r.right-10&&p[1]>r.top+10&&p[1]<r.bottom-10)return p}const m=W.mons.find(m=>m.alive);W.hero.x=m.x-30;W.hero.y=m.y;W.hero.tx=W.hero.x;W.hero.ty=W.hero.y;W.cam.x=Math.max(0,W.hero.x-180);W.cam.y=Math.max(0,W.hero.y-280);return null}''')
    if not pos:
      await pg.wait_for_timeout(1200)
      pos=await pg.evaluate('''()=>{const W=A.World;const m=W.mons.find(m=>m.alive);return W.toClient(m.x,m.y,12)}''')
    await pg.mouse.click(pos[0],pos[1]); await pg.wait_for_timeout(4000); await pg.screenshot(path=SHOT+'p02_fight.png')
    for _ in range(80):
      await pg.wait_for_timeout(500)
      if await pg.evaluate('()=>!A.World.task'): break
    print('after fight', await pg.evaluate('()=>({lv:A.S.lv,gold:A.S.gold,hp:Math.round(A.S.hp)})'))
    # 연성 (화면)
    await pg.tap('#nav [data-s="alch"]'); await pg.wait_for_timeout(200)
    for i in range(3): await pg.tap('#minv [data-id]:not([style])'); await pg.wait_for_timeout(80)
    await pg.screenshot(path=SHOT+'p03_alch.png'); await pg.tap('#brew'); await pg.wait_for_timeout(1700); await pg.screenshot(path=SHOT+'p04_result.png')
    if await pg.is_visible('#eqNow'): await pg.tap('#eqNow')
    else: await pg.tap('#mbox [data-close]')
    # 대량 연성: SSS 나올 때까지 (레벨 그대로)
    r=await pg.evaluate('''()=>{for(const m of A.MATS) A.addMat(m.id,500); const c={}; let k=0, sss=null; while(k<6000){k++; const ids=A.MAPS[k%15].matIds; const l=[ids[k%7],ids[(k*3)%10],ids[(k*7)%10]]; const r=A.craft(l); const g=r.fail?'실패':A.GRADES[r.grade]; c[g]=(c[g]||0)+1; if(!r.fail&&r.grade===8&&!sss) sss=k;} return {lv:A.S.lv, c, firstSSS:sss}}''')
    print('6000 crafts', r)
    await pg.evaluate('''()=>{const best={};A.S.items.forEach(i=>{const s=A.ITEM[i.id].slot; if(!best[s]||A.itemScore(i)>A.itemScore(best[s])) best[s]=i}); for(const s in best) A.equip(best[s].u)}''')
    await pg.tap('#nav [data-s="bag"]'); await pg.wait_for_timeout(300); await pg.screenshot(path=SHOT+'p05_bag.png')
    n0=await pg.evaluate('()=>A.S.items.length'); await pg.tap('#bulkSell'); await pg.tap('#cfYes'); await pg.wait_for_timeout(300); print('bulk sell', n0, '->', await pg.evaluate('()=>A.S.items.length'))
    await pg.tap('#blist [data-u]'); await pg.wait_for_timeout(200); await pg.screenshot(path=SHOT+'p06_item.png'); await pg.tap('#iUp'); await pg.wait_for_timeout(300)
    await pg.evaluate('()=>{A.S.gold+=1e8;A.S.cons.rune=99}')
    await pg.screenshot(path=SHOT+'p07_smith.png')
    for i in range(8): await pg.tap('#doUp'); await pg.wait_for_timeout(120)
    print('enhanced to', await pg.evaluate('()=>A.findItem(+document.querySelector("#pick [style*=outline]").dataset.u).up'))
    await pg.tap('#tBack'); await pg.tap('[data-k="enchant"]'); await pg.tap('#pick [data-u]'); await pg.tap('[data-slot="0"]'); await pg.wait_for_timeout(1800); await pg.screenshot(path=SHOT+'p08_enchant.png'); await pg.tap('#mbox [data-close]')
    await pg.tap('#tBack'); await pg.tap('[data-k="shop"]'); await pg.tap('#slist [data-m="5"]'); await pg.tap('#slist [data-b][data-n="10"]'); await pg.screenshot(path=SHOT+'p09_shop.png')
    await pg.tap('#stab [data-t="cons"]'); await pg.tap('#slist [data-c="pot2"][data-n="5"]')
    await pg.tap('#tBack'); await pg.tap('[data-k="arena"]'); await pg.tap('[data-o="1"]'); await pg.wait_for_timeout(2000); await pg.screenshot(path=SHOT+'p10_practice.png')
    for _ in range(80):
      if await pg.is_visible('#bRes button'): break
      await pg.wait_for_timeout(500)
    print('practice', (await pg.inner_text('#bRes')).split('\n')[0]); await pg.tap('#bRes button')
    await pg.evaluate('()=>{A.S.lv=40;A.invalidate()}')
    await pg.tap('#tBack'); await pg.tap('[data-k="raid"]'); await pg.wait_for_timeout(200); await pg.screenshot(path=SHOT+'p11_raidlist.png')
    await pg.tap('[data-r="0"]'); await pg.wait_for_timeout(4200); await pg.screenshot(path=SHOT+'p12_raid.png')
    for _ in range(30):
      if await pg.is_visible('#mbox [data-close]'): break
      await pg.wait_for_timeout(2000)
    print('raid', (await pg.inner_text('#mbox'))[:90].replace('\n',' ')); await pg.screenshot(path=SHOT+'p13_raidres.png'); await pg.tap('#mbox [data-close]')
    await pg.tap('#nav [data-s="book"]'); await pg.tap('#bkg [data-g="8"]'); await pg.wait_for_timeout(300); await pg.screenshot(path=SHOT+'p14_book.png')
    await pg.tap('#nav [data-s="explore"]')
    for i in range(15):
      await pg.tap('#mapNext'); await pg.wait_for_timeout(350)
      if i in (1,5,8,9,10,11,12,13): await pg.screenshot(path=SHOT+f'p15_map{(i+1)%15}.png')
    before=await pg.evaluate('()=>({n:A.S.items.length,g:A.S.gold,map:A.S.map,lv:A.S.lv})'); await pg.wait_for_timeout(500); await pg.reload(); await pg.wait_for_timeout(800)
    after=await pg.evaluate('()=>({n:A.S.items.length,g:A.S.gold,map:A.S.map,lv:A.S.lv})'); print('persist', before==after, after)
    print('ERRORS', errs[:12]); await b.close()
asyncio.run(main())
