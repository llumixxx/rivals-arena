# v3 기능: 무기별 액션, 보물상자, 표정 상점, 칭호, 퀘스트, S급 공지·명예의 전당, 반짝 효과
import asyncio, random
from playwright.async_api import async_playwright
URL='file:///home/claude/alchemy2/index.html'; SHOT='/home/claude/alchemy2/.test/'
INIT="window.NET_CFG={host:'127.0.0.1',port:9000,path:'/',secure:false};window.NET_PREFIX='v3t%d-';"%random.randint(1,9999)
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--allow-file-access-from-files','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    ctx=await b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=2)
    await ctx.add_init_script(INIT); pg=await ctx.new_page(); errs=[]
    pg.on('pageerror',lambda e:errs.append('PAGEERR '+str(e))); pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
    await pg.goto(URL); await pg.wait_for_timeout(500)
    await pg.tap('[data-g="f"]'); await pg.fill('#nameIn','하랑'); await pg.tap('#startBtn'); await pg.wait_for_timeout(300); await pg.tap('#mbox [data-close]')
    # 무기 14종 각각 장착하고 사냥 → 액션 종류 수집
    r=await pg.evaluate('''async()=>{A.S.lv=30;A.invalidate();const W=A.World;const seen={};
      for(const c of A.CATS.slice(0,14)){const id=A.BYCAT[c.key][6][0];const inst={u:A.S.uid++,id,p:200,up:0,el:'',s:[],boss:0,by:'t'};A.S.items.push(inst);A.equip(inst.u);
        A.S.hp=1e9; W.fxTypes={}; const m=W.mons.find(m=>m.alive)||W.mons[0]; m.alive=true; m.st.hp=1e7; m.hp=1e7; W.startFight(m); W.task.pf.hp=1e9; W.hero.x=m.x-20;W.hero.y=m.y;
        for(let i=0;i<200;i++) W.step(1/30); seen[c.key]=Object.keys(W.fxTypes).join('/'); W.task=null; m.st.hp=100; m.hp=100;}
      return seen}''')
    print('weapon fx', r)
    await pg.evaluate('''()=>{const m=A.World.mons.find(m=>m.alive);A.World.hero.x=m.x-24;A.World.hero.y=m.y;A.World.startFight(m)}'''); await pg.wait_for_timeout(900)
    await pg.screenshot(path=SHOT+'v01_fx_sparkle.png')
    # 보물상자
    r=await pg.evaluate('''()=>{const W=A.World;W.chest={x:180,y:300,life:30,open:0};const g=A.S.gold,c=A.S.chests;W.openChest();return {gold:A.S.gold-g,chests:A.S.chests-c}}''')
    print('chest', r); await pg.wait_for_timeout(500); await pg.screenshot(path=SHOT+'v02_chest.png')
    # 표정 상점
    await pg.evaluate('()=>{A.S.gold=1e6;A.refreshTop()}')
    await pg.tap('#nav [data-s="town"]'); await pg.tap('[data-k="shop"]'); await pg.tap('#stab [data-t="face"]'); await pg.wait_for_timeout(200)
    await pg.tap('[data-face]'); await pg.wait_for_timeout(200); await pg.screenshot(path=SHOT+'v03_faceshop.png')
    print('faces', await pg.evaluate('()=>[A.S.face,A.S.faces.join(",")]'))
    # 퀘스트
    await pg.tap('#tBack'); await pg.evaluate('()=>{const d=A.daily();d.q.forEach(q=>q.p=q.n);A.save()}')
    await pg.tap('[data-k="guild"]'); await pg.wait_for_timeout(200); await pg.screenshot(path=SHOT+'v04_guild.png')
    await pg.tap('[data-q="0"]'); await pg.wait_for_timeout(200); print('quest0 done', await pg.evaluate('()=>A.daily().q[0].done'))
    # S급 이상 연성 → 공지 + 명예의 전당
    r=await pg.evaluate('''()=>{for(const m of A.MATS) A.addMat(m.id,300); let k=0,hit=null; while(k<20000&&!hit){k++; const ids=A.MAPS[k%15].matIds; const r=A.craft([ids[k%7],ids[(k*3)%10],ids[(k*7)%10]]); if(!r.fail&&r.grade>=7) hit=r.grade} return {k,hit,fame:A.fameList().length,title:A.titleOf()}}''')
    print('big craft', r); await pg.wait_for_timeout(900); await pg.screenshot(path=SHOT+'v05_notice.png')
    await pg.tap('#tBack'); await pg.tap('[data-k="fame"]'); await pg.wait_for_timeout(300); await pg.screenshot(path=SHOT+'v06_fame.png'); await pg.tap('#mbox [data-close]')
    # 칭호 + 가방 반짝
    await pg.evaluate('''()=>{const best={};A.S.items.forEach(i=>{const s=A.ITEM[i.id].slot; if(!best[s]||A.ITEM[i.id].grade>A.ITEM[best[s].id].grade) best[s]=i}); for(const s in best) A.equip(best[s].u)}''')
    await pg.tap('#nav [data-s="bag"]'); await pg.wait_for_timeout(200); await pg.tap('#pickTitle'); await pg.wait_for_timeout(200); await pg.screenshot(path=SHOT+'v07_titles.png')
    await pg.tap('.tpick:not([disabled]) >> nth=3'); await pg.wait_for_timeout(200); await pg.screenshot(path=SHOT+'v08_bag.png')
    print('title', await pg.evaluate('()=>[A.S.title,A.titleOf(),document.querySelector("#topTitle").textContent]'))
    await pg.tap('#nav [data-s="explore"]'); await pg.wait_for_timeout(1200); await pg.screenshot(path=SHOT+'v09_explore.png')
    await pg.reload(); await pg.wait_for_timeout(800); print('persist', await pg.evaluate('()=>[A.S.face,A.S.title,A.fameList().length]'))
    print('ERRORS', errs[:12]); await b.close()
asyncio.run(main())
