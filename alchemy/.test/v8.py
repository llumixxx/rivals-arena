# 마을 NPC, 스킬 버튼, 물약 버튼, 자동 물약, 맵별 몬스터 레벨, 죽으면 마을
import asyncio
from playwright.async_api import async_playwright
SHOT='/home/claude/alchemy2/.test/'
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--allow-file-access-from-files'])
    ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=2)
    await ctx.add_init_script("window.NET_PREFIX='v8-';window.NET_CFG={host:'127.0.0.1',port:9000,path:'/',secure:false}")
    pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
    await pg.goto('file:///home/claude/alchemy2/index.html'); await pg.wait_for_timeout(600)
    await pg.tap('[data-g="m"]'); await pg.fill('#nameIn','하랑'); await pg.tap('#startBtn'); await pg.wait_for_timeout(400); await pg.tap('#mbox [data-close]'); await pg.wait_for_timeout(1500)
    print('village', await pg.evaluate('()=>({map:A.World.mi,npcs:A.World.npcs.map(n=>n.key).join(","),hero:[A.World.hero.x|0,A.World.hero.y|0]})'))
    await pg.screenshot(path=SHOT+'g1_village.png')
    # 대장장이 누르기 → 걸어가서 대장간 열림
    pos=await pg.evaluate('()=>{const n=A.World.npcs.find(n=>n.key==="smith");const W=A.World;W.hero.x=n.x+40;W.hero.y=n.y+60;W.hero.tx=W.hero.x;W.hero.ty=W.hero.y;W.cam.x=W.hero.x-180;W.cam.y=W.hero.y-260;return 1}')
    await pg.wait_for_timeout(600)
    pos=await pg.evaluate('()=>{const n=A.World.npcs.find(n=>n.key==="smith");return A.World.toClient(n.x,n.y,20)}')
    await pg.mouse.click(pos[0],pos[1])
    for _ in range(30):
      await pg.wait_for_timeout(300)
      if await pg.evaluate('()=>!document.querySelector("#scr-town").hidden'): break
    print('smith opened', await pg.evaluate('()=>!document.querySelector("#scr-town").hidden'), (await pg.inner_text('#scr-town'))[:30].replace('\n',' '))
    await pg.screenshot(path=SHOT+'g2_smith.png')
    await pg.tap('#tBack'); await pg.wait_for_timeout(500); print('back to map', await pg.evaluate('()=>!document.querySelector("#scr-explore").hidden'))
    # 맵별 레벨
    print('levels', await pg.evaluate('()=>[0,5,14].map(i=>{A.World.enter(i);const l=A.World.mons.map(m=>m.lv);return [i,Math.min(...l),Math.max(...l)]})'))
    await pg.evaluate('()=>A.World.enter(1)')
    # 스킬·물약
    r=await pg.evaluate('''()=>{const W=A.World,S=A.S;S.lv=25;A.invalidate();const m=W.mons.find(m=>m.alive);m.st.hp=m.hp=1e6;W.hero.x=m.x-34;W.hero.y=m.y;W.hero.tx=W.hero.x;W.hero.ty=W.hero.y;W.cam.x=W.hero.x-180;W.cam.y=W.hero.y-260;W.startFight(m);return m.hp}''')
    await pg.wait_for_timeout(300)
    for i in range(4): await pg.tap(f'#hSk [data-sk="{i}"]'); await pg.wait_for_timeout(250)
    await pg.screenshot(path=SHOT+'g3_skills.png')
    print('after skills', await pg.evaluate('()=>({monHp:Math.round(A.World.task&&A.World.task.mf.hp),cd:JSON.stringify(A.World.cd),rage:A.World.rage>0})'))
    await pg.evaluate('()=>{A.S.cons.pot1=5;A.S.hp=10;A.World.task.pf.hp=10}'); n0=await pg.evaluate('()=>A.S.cons.pot1')
    await pg.tap('#hPot1'); await pg.wait_for_timeout(200)
    print('potion', n0, '->', await pg.evaluate('()=>[A.S.cons.pot1, Math.round(A.S.hp)]'))
    await pg.tap('#hAuto'); await pg.evaluate('()=>{A.World.task.pf.hp=A.World.task.pf.maxHp*.2}'); await pg.wait_for_timeout(800)
    print('auto pot', await pg.evaluate('()=>[A.S.autoPot,A.S.cons.pot1,Math.round(A.World.task.pf.hp/A.World.task.pf.maxHp*100)]'))
    # 죽으면 마을
    await pg.evaluate('()=>{A.S.autoPot=false;A.World.task.pf.hp=0}'); await pg.wait_for_timeout(500)
    print('dead->village', await pg.evaluate('()=>[A.World.mi,Math.round(A.World.hero.y)]'))
    await pg.screenshot(path=SHOT+'g4_respawn.png')
    print('errs',errs[:5]); await b.close()
asyncio.run(main())
