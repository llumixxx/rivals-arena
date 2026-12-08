# v11: 밸런스(실시간 전투 그대로), 던전(실시간 층·계단·보스), 펫 동행·공격, 스킨, 유니크
import asyncio
from playwright.async_api import async_playwright
SHOT='/home/claude/alchemy2/.test/'
FIGHT='''async(mi)=>{const W=A.World;if(mi!=null)W.enter(mi);const m=W.mons.filter(m=>m.alive&&!m.boss).sort((a,b)=>Math.hypot(a.x-W.hero.x,a.y-W.hero.y)-Math.hypot(b.x-W.hero.x,b.y-W.hero.y))[0];if(!m)return null;
  W.hero.x=m.x-40;W.hero.y=m.y;W.hero.tx=W.hero.x;W.hero.ty=W.hero.y;W.task={type:'goFight',mon:m};const t0=performance.now();let hits=0;
  while(performance.now()-t0<25000){await new Promise(r=>setTimeout(r,100));if(!m.alive||!W.task)break}
  return {lv:m.lv,elite:!!m.elite,won:!m.alive,secs:+((performance.now()-t0)/1000).toFixed(1),hp:Math.round(A.S.hp),max:A.stat().hp}}'''
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--allow-file-access-from-files'])
    ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=2)
    await ctx.add_init_script("window.NET_PREFIX='v11-';window.NET_CFG={host:'127.0.0.1',port:9000,path:'/',secure:false}")
    pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append('PE '+str(e))); pg.on('console',lambda m:errs.append(m.text) if m.type=='error' and 'WebSocket' not in m.text else None)
    await pg.goto('file:///home/claude/alchemy2/index.html'); await pg.wait_for_timeout(600)
    await pg.tap('[data-g="f"]'); await pg.fill('#nameIn','하랑'); await pg.tap('#startBtn'); await pg.wait_for_timeout(400); await pg.tap('#mbox [data-close]'); await pg.wait_for_timeout(1500)
    print('balance', await pg.evaluate('''()=>[1,5,10,30,80,200,500,900].map(L=>{const T=A.typStat(L),m=A.bMon(L,'n');const hit=Math.max(T.atk*.15,T.atk-m.def*.6),md=Math.max(m.atk*.15,m.atk-T.def*.6);return `L${L} 나 공${T.atk}/방${T.def}/체${T.hp} · 몹 체${m.hp}/공${m.atk} → ${(m.hp/hit).toFixed(1)}대 · 몹 한방 ${(md/T.hp*100).toFixed(1)}%`}).join('\\n')'''))
    print('새 캐릭터 Lv1 맨손 vs 햇살초원:', [await pg.evaluate(FIGHT, 0) for _ in range(3)])
    await pg.evaluate('''()=>{const S=A.S;S.lv=40;S.sp=0;const pts=39*5;S.st={str:pts*.4,agi:pts*.1,int:pts*.2,vit:pts*.1,con:pts*.1,luk:pts*.1};S.gold=9e6;
      A.EQUIP_SLOTS.forEach(([slot])=>{const cat=A.CATS.find(c=>c.slot===slot);const id=A.BYCAT[cat.key][3][1];const it={u:S.uid++,id,p:30*A.GMULT[3],up:2,el:'',s:[]};S.items.push(it);S.equip[slot]=it.u});A.invalidate();S.hp=A.stat().hp;S.cons.pot1=20;S.cons.pot2=10;S.autoPot=true}''')
    r=[]
    for mi in [3,3,4,4,5]:
      await pg.evaluate('()=>{A.S.hp=A.stat().hp}'); r.append((mi, await pg.evaluate(FIGHT, mi)))
    print('Lv40 보통 장비 vs 맵4(Lv?)~맵6:', r, await pg.evaluate('()=>[3,4,5].map(i=>A.mapLv(i).join("~"))'))
    # 펫
    await pg.evaluate("()=>{A.S.cons.egg2=1;A.S.cons.egg1=1}"); await pg.evaluate("()=>A.openBag('pet')"); await pg.wait_for_timeout(300)
    await pg.tap('[data-hatch="egg2"]'); await pg.wait_for_timeout(300); await pg.evaluate("()=>A.closeModal()"); await pg.wait_for_timeout(200)
    await pg.screenshot(path=SHOT+'z04_pets.png')
    # 스킨
    await pg.evaluate("()=>{A.World.enter(0);A.openTown('costume',null,false)}"); await pg.wait_for_timeout(400)
    await pg.tap('[data-buy="knight"]'); await pg.wait_for_timeout(300); await pg.screenshot(path=SHOT+'z05_costume.png')
    # 던전 (고블린 동굴): 실시간
    await pg.evaluate("()=>{A.S.lv=45;A.invalidate();A.S.hp=A.stat().hp;A.openTown('dungeon',null,false)}"); await pg.wait_for_timeout(300); await pg.screenshot(path=SHOT+'z06_dgate.png')
    await pg.tap('[data-dg="d0"]'); await pg.wait_for_timeout(1000); await pg.screenshot(path=SHOT+'z07_dungeon.png')
    log=[]
    for step in range(260):
      st=await pg.evaluate('()=>{const W=A.World;return W.dg?{f:W.dg.floor,k:W.dg.kills,n:W.dg.need,portal:W.portal&&W.portal.kind,boss:W.mons.some(m=>m.boss&&m.alive),hp:Math.round(A.S.hp)}:null}')
      if not st: log.append('나옴'); break
      if st['portal']:
        log.append(f"{st['f']}층 {st['portal']}")
        if st['f']==3 and st['portal']=='down': await pg.screenshot(path=SHOT+'z08_portal.png')
        await pg.evaluate('()=>{const W=A.World,P=W.portal;W.hero.x=P.x-20;W.hero.y=P.y;W.task={type:"goPortal"};W.hero.tx=P.x;W.hero.ty=P.y}')
        await pg.wait_for_timeout(800); continue
      if st['boss']:
        await pg.evaluate('()=>{const W=A.World,m=W.mons.find(m=>m.boss&&m.alive);W.hero.x=m.x-40;W.hero.y=m.y;W.task={type:"goFight",mon:m}}')
        await pg.wait_for_timeout(1500); await pg.screenshot(path=SHOT+'z09_dgboss.png')
        for _ in range(80):
          await pg.wait_for_timeout(400)
          if not await pg.evaluate('()=>A.World.mons.some(m=>m.boss&&m.alive)'): break
          await pg.evaluate('()=>{const t=A.World.task;if(t&&t.type==="fight"&&t.pf.hp<t.pf.maxHp*.5)A.World.potion("pot2");const sb=A.S.skbar;for(let i=0;i<4;i++)if(sb[i])A.World.useSkill(i)}')
        log.append('보스전 끝')
        continue
      await pg.evaluate('()=>{A.S.hp=Math.max(A.S.hp,A.stat().hp*.6)}')
      r=await pg.evaluate(FIGHT, None)
      if r and not r['won']: log.append(f"패 {r}")
    print('던전 진행:', log)
    print('던전 후:', await pg.evaluate('()=>({dg:!!A.World.dg,mi:A.World.mi,clear:A.S.dclear,uniq:A.S.items.filter(i=>A.ITEM[i.id].unique).map(i=>A.ITEM[i.id].name),lv:A.S.lv})'))
    await pg.wait_for_timeout(600); await pg.screenshot(path=SHOT+'z10_field_pet.png')
    print('errs', errs[:8]); await b.close()
asyncio.run(main())
