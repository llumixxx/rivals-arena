# v10: 큰 맵·마을 4곳·필드 보스·직업 스킬·이펙트·합성·연성 확률·가로 모드
import asyncio, sys
from playwright.async_api import async_playwright
SHOT='/home/claude/alchemy2/.test/'
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--allow-file-access-from-files'])
    ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=2)
    await ctx.add_init_script("window.NET_PREFIX='v10-';window.NET_CFG={host:'127.0.0.1',port:9000,path:'/',secure:false}")
    pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append('PE '+str(e))); pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
    await pg.goto('file:///home/claude/alchemy2/index.html'); await pg.wait_for_timeout(600)
    await pg.tap('[data-g="m"]'); await pg.fill('#nameIn','하랑'); await pg.tap('#startBtn'); await pg.wait_for_timeout(400); await pg.tap('#mbox [data-close]'); await pg.wait_for_timeout(1800)
    print('village0', await pg.evaluate('()=>({vill:A.World.vill&&A.World.vill.name,npcs:A.World.npcs.map(n=>n.key).join(","),W:A.World.W,H:A.World.H,VW:A.World.VW,VH:A.World.VH,nodes:A.World.nodes.length,mons:A.World.mons.length})'))
    await pg.screenshot(path=SHOT+'y01_village.png')
    # 사냥터로 가서 채집 표시
    await pg.evaluate('()=>{const W=A.World;W.enter(1);const n=W.nodes[0];W.hero.x=n.x+40;W.hero.y=n.y+30;W.hero.tx=W.hero.x;W.hero.ty=W.hero.y;W.cam.x=W.hero.x-W.VW/2;W.cam.y=W.hero.y-W.VH/2}')
    await pg.wait_for_timeout(800); await pg.screenshot(path=SHOT+'y02_gather.png')
    # 힘 키워서 전사 스킬 배우기 + 보스 소환
    r=await pg.evaluate('''()=>{const S=A.S;S.lv=80;S.gold=1e7;S.st.str=200;S.st.int=200;S.st.luk=60;A.invalidate();const out=[];for(const id of ['whirl','w_quake','w_execute','fire','meteor','l_dice','l_jackpot','a_double']){out.push(id+':'+(A.learnSkill(id)||'ok'))}S.skbar=['w_quake','meteor','fire','l_jackpot'];A.emit('skbar');return out.join(' ')}''')
    print('learn', r)
    print('need agi', await pg.evaluate("()=>A.learnSkill('a_snipe')"))
    await pg.evaluate('()=>{const W=A.World;W.enter(1);const b=W.spawnBoss();b.st.hp=b.hp=1e8;W.hero.x=b.x-50;W.hero.y=b.y;W.hero.tx=W.hero.x;W.hero.ty=W.hero.y;W.cam.x=W.hero.x-W.VW/2;W.cam.y=W.hero.y-W.VH/2;W.startFight(b);W.task.pf.hp=W.task.pf.maxHp=1e9}')
    await pg.wait_for_timeout(600)
    for i in range(4):
      await pg.tap(f'#hSk [data-sk="{i}"]'); await pg.wait_for_timeout(180)
    await pg.screenshot(path=SHOT+'y03_bossfx.png')
    print('boss', await pg.evaluate('()=>{const t=A.World.task;return {fight:t&&t.type,boss:t&&t.mon.boss,hp:t&&Math.round(t.mf.hp),fx:A.World.fx.filter(f=>f.type==="spr").map(f=>f.key).join(","),bar:!document.querySelector("#bossBar").hidden}}'))
    await pg.wait_for_timeout(1500)
    # 보스 잡기
    r=await pg.evaluate('()=>{const t=A.World.task;t.mf.hp=1;return 1}')
    await pg.wait_for_timeout(2500)
    print('boss kill', await pg.evaluate('()=>({kills:A.S.fbKills,boss:A.World.mons.some(m=>m.boss),items:A.S.items.length})'))
    # 마을 1 (안개늪) 발견 + 낚시 + 촌장
    await pg.evaluate('()=>A.World.enter(4)'); await pg.wait_for_timeout(800)
    print('village1', await pg.evaluate('()=>({v:A.World.vill&&A.World.vill.name,visited:A.S.visited,npcs:A.World.npcs.map(n=>n.key).join(",")})'))
    await pg.screenshot(path=SHOT+'y04_village1.png')
    await pg.evaluate("()=>A.openTown('spec',null,true)"); await pg.wait_for_timeout(300)
    await pg.tap('[data-bait="5"]'); await pg.wait_for_timeout(200); await pg.tap('[data-fb="1"]'); await pg.wait_for_timeout(200); await pg.tap('#fEat'); await pg.wait_for_timeout(200)
    print('spec', await pg.evaluate('()=>({bait:A.S.cons.bait,buffs:A.buffList().map(b=>b.f.name),def:A.stat().def})'))
    await pg.screenshot(path=SHOT+'y05_spec.png')
    await pg.evaluate("()=>A.openTown('event',null,true)"); await pg.wait_for_timeout(300)
    await pg.tap('#cast'); 
    for _ in range(30):
      await pg.wait_for_timeout(150)
      st=await pg.evaluate("()=>document.querySelector('#cast')&&document.querySelector('#cast').dataset.state")
      if st=='pull': break
    # 바늘이 초록 칸에 들어올 때 누르기
    for _ in range(200):
      ok=await pg.evaluate("()=>{const z=document.querySelector('#fzone'),n=document.querySelector('#fneedle');if(!z||!n)return -1;const p=parseFloat(n.style.left),a=parseFloat(z.style.left),w=parseFloat(z.style.width);return p>=a+1&&p<=a+w-1?1:0}")
      if ok==1: await pg.evaluate("()=>document.querySelector('#cast').click()"); break
      if ok==-1: break
      await pg.wait_for_timeout(16)
    await pg.wait_for_timeout(300); await pg.screenshot(path=SHOT+'y06_fish.png')
    print('fish', await pg.evaluate('()=>({fished:A.S.fished,bait:A.S.cons.bait})'))
    await pg.evaluate("()=>A.closeModal()")
    await pg.evaluate("()=>A.openTown('chief',null,true)"); await pg.wait_for_timeout(300); await pg.screenshot(path=SHOT+'y07_chief.png')
    await pg.evaluate("()=>A.openTown('wagon',null,true)"); await pg.wait_for_timeout(300)
    await pg.tap('[data-go="0"]'); await pg.wait_for_timeout(600)
    print('wagon', await pg.evaluate('()=>({mi:A.World.mi,v:A.World.vill&&A.World.vill.name})'))
    # 룰렛
    await pg.evaluate("()=>A.openTown('event',null,true)"); await pg.wait_for_timeout(300); await pg.tap('#spin'); await pg.wait_for_timeout(3000)
    await pg.screenshot(path=SHOT+'y08_roulette.png'); print('roul', await pg.evaluate('()=>A.S.roul'))
    await pg.evaluate("()=>A.closeModal()")
    # 스킬 스승
    await pg.evaluate("()=>A.openTown('skill',null,true)"); await pg.wait_for_timeout(300); await pg.screenshot(path=SHOT+'y09_skills.png', full_page=True)
    # 연성 확률표
    await pg.evaluate('''()=>{const S=A.S;A.MAPS[0].matIds.forEach(id=>S.mats[id]=20);A.MAPS[9].matIds.forEach(id=>S.mats[id]=20);A.addMat(A.BOSSES[0].mat||Object.keys(A.MAT).find(k=>A.MAT[k].boss),3)}''')
    await pg.tap('#nav [data-s="alch"]'); await pg.wait_for_timeout(300)
    o0=await pg.evaluate("()=>document.querySelector('.ogrid').innerText.replace(/\\n/g,' ')")
    for id in ['a00','a01']:
      pass
    await pg.evaluate("()=>{const ids=[...document.querySelectorAll('#minv [data-id]')].map(b=>b.dataset.id);return ids}")
    btns=await pg.query_selector_all('#minv [data-id]')
    for i in range(min(10,len(btns))):
      bs=await pg.query_selector_all('#minv [data-id]'); await bs[-1-i].tap(); await pg.wait_for_timeout(60)
    o1=await pg.evaluate("()=>document.querySelector('.ogrid').innerText.replace(/\\n/g,' ')")
    print('odds empty:', o0); print('odds rich :', o1)
    await pg.screenshot(path=SHOT+'y10_alch.png')
    # 장비 합성 (갑옷)
    r=await pg.evaluate('''()=>{const S=A.S;const ar=Object.keys(A.ITEM).filter(id=>A.ITEM[id].slot==='armor'&&A.ITEM[id].grade===6);const mk=id=>{const i={u:S.uid++,id,p:100,up:0,el:'',s:[],by:'t'};S.items.push(i);return i.u};const a=mk(ar[0]),b=mk(ar[1]);const c1=A.fuseChance(A.findItem(a),A.findItem(b));const r=A.fuse(a,b);const ss=Object.keys(A.ITEM).filter(id=>A.ITEM[id].slot==='ring'&&A.ITEM[id].grade===7);const x=mk(ss[0]),y=mk(ss[1]);return {c1,grade:A.ITEM[r.inst.id].grade,slot:A.ITEM[r.inst.id].slot,ssChance:A.fuseChance(A.findItem(x),A.findItem(y))}}''')
    print('fuse', r)
    await pg.tap('#amode [data-m="fuse"]'); await pg.wait_for_timeout(300); await pg.tap('#fzslot [data-sl="ring"]'); await pg.wait_for_timeout(200); await pg.screenshot(path=SHOT+'y11_fuse.png')
    # 가로 모드
    await pg.set_viewport_size({'width':900,'height':420}); await pg.tap('#nav [data-s="explore"]'); await pg.wait_for_timeout(900)
    await pg.screenshot(path=SHOT+'y12_land.png')
    print('land VW', await pg.evaluate('()=>[A.World.VW,A.World.VH]'))
    await pg.evaluate("()=>A.openTown('chief',null,false)"); await pg.wait_for_timeout(300); await pg.screenshot(path=SHOT+'y13_land_town.png')
    print('errs', errs[:8]); await b.close()
asyncio.run(main())
