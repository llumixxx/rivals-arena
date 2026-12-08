# v9: 능력치 분배, 스킬 스승(지식+골드), 스킬 칸 장착, 스킬 사용
import asyncio
from playwright.async_api import async_playwright
SHOT='/home/claude/alchemy2/.test/'
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--allow-file-access-from-files'])
    ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=2)
    await ctx.add_init_script("window.NET_PREFIX='v9-';window.NET_CFG={host:'127.0.0.1',port:9000,path:'/',secure:false}")
    pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
    await pg.goto('file:///home/claude/alchemy2/index.html'); await pg.wait_for_timeout(600)
    await pg.tap('[data-g="f"]'); await pg.fill('#nameIn','하랑'); await pg.tap('#startBtn'); await pg.wait_for_timeout(400); await pg.tap('#mbox [data-close]'); await pg.wait_for_timeout(1500)
    print('start', await pg.evaluate('()=>({sp:A.S.sp,st:A.S.st,bar:A.S.skbar,learn:A.S.sklearn})'))
    await pg.evaluate('()=>A.gainExp(A.needExp(1)+A.needExp(2)+A.needExp(3)+5)')
    print('after lvup', await pg.evaluate('()=>({lv:A.S.lv,sp:A.S.sp})'))
    await pg.wait_for_timeout(300); await pg.screenshot(path=SHOT+'x1_hud.png')
    a0=await pg.evaluate('()=>A.stat().atk')
    await pg.tap('#hStat'); await pg.wait_for_timeout(300)
    await pg.tap('[data-st="str"][data-n="5"]'); await pg.wait_for_timeout(100)
    await pg.tap('[data-st="int"][data-n="5"]'); await pg.wait_for_timeout(100)
    await pg.tap('[data-st="luk"][data-n="1"]'); await pg.wait_for_timeout(200)
    await pg.screenshot(path=SHOT+'x2_stats.png')
    print('stats', await pg.evaluate('()=>({sp:A.S.sp,st:A.S.st,atk:A.stat().atk,skp:A.stat().skp,crit:A.stat().sk.crit})'), 'atk before', a0)
    await pg.tap('#stClose')
    # 스킬 스승
    await pg.evaluate('()=>{A.S.gold=5000;A.S.st.int=30}'); await pg.evaluate('()=>A.invalidate()')
    await pg.evaluate("()=>A.openTown('skill',null,true)"); await pg.wait_for_timeout(500)
    await pg.screenshot(path=SHOT+'x3_skillshop.png', full_page=True)
    await pg.tap('#skCls [data-cls="int"]'); await pg.wait_for_timeout(200)
    await pg.tap('[data-learn="fire"]'); await pg.wait_for_timeout(200)
    print('learn fire', await pg.evaluate('()=>({g:A.S.gold,learn:A.S.sklearn,bar:A.S.skbar})'))
    print('meteor blocked', await pg.evaluate("()=>A.learnSkill('meteor')"))
    await pg.evaluate('()=>{A.S.st.con=30;A.S.st.str=20}')
    await pg.evaluate("()=>{A.S.gold=99999}"); await pg.evaluate("()=>A.learnSkill('whirl')"); await pg.evaluate("()=>A.learnSkill('heal')"); await pg.evaluate("()=>A.learnSkill('ice')")
    print('bar', await pg.evaluate('()=>A.S.skbar'))
    # 칸 바꾸기: ice를 1번 칸으로
    await pg.evaluate("()=>A.openStats()"); await pg.wait_for_timeout(200)
    await pg.tap('[data-pk="ice"]'); await pg.wait_for_timeout(150); await pg.tap('[data-slot="0"]'); await pg.wait_for_timeout(150)
    await pg.screenshot(path=SHOT+'x4_slots.png')
    print('bar2', await pg.evaluate('()=>A.S.skbar'))
    await pg.tap('#stClose'); await pg.tap('#tBack'); await pg.wait_for_timeout(500)
    # 사냥터에서 스킬 쓰기 (싸우지 않아도 가까운 몬스터에 붙음)
    r=await pg.evaluate('''()=>{const W=A.World;W.enter(1);const m=W.mons.find(m=>m.alive);m.st.hp=m.hp=1e6;W.hero.x=m.x-60;W.hero.y=m.y;W.hero.tx=W.hero.x;W.hero.ty=W.hero.y;W.cam.x=W.hero.x-180;W.cam.y=W.hero.y-260;return m.hp}''')
    await pg.wait_for_timeout(300)
    for i in range(4): await pg.tap(f'#hSk [data-sk="{i}"]'); await pg.wait_for_timeout(250)
    await pg.screenshot(path=SHOT+'x5_use.png')
    print('used', await pg.evaluate('()=>({fight:A.World.task&&A.World.task.type,monHp:Math.round(A.World.task&&A.World.task.mf.hp),cd:JSON.stringify(A.World.cd)})'))
    # 모든 스킬 직접 써 보기
    out=await pg.evaluate('''()=>{const W=A.World,S=A.S;S.sklearn=W.SKILLS.map(s=>s.id);const res=[];for(const sk of W.SKILLS){W.cd={};try{W.useSkill(sk.id);res.push(sk.id+':ok')}catch(e){res.push(sk.id+':ERR '+e.message)}}return res.join(' ')}''')
    print(out)
    await pg.wait_for_timeout(2000)
    # 옛 저장 옮기기
    m=await pg.evaluate('''()=>{const s=JSON.parse(localStorage.getItem('alchemy-world-save-v2'));delete s.st;delete s.sp;delete s.sklearn;delete s.skbar;s.lv=30;localStorage.setItem('alchemy-world-save-v2',JSON.stringify(s));A.load();return {sp:A.S.sp,learn:A.S.sklearn,bar:A.S.skbar}}''')
    print('migrate', m)
    # 마을 NPC
    await pg.evaluate('()=>{A.World.enter(0);const n=A.World.npcs.find(n=>n.key==="skill");const W=A.World;W.hero.x=n.x;W.hero.y=n.y+70;W.hero.tx=W.hero.x;W.hero.ty=W.hero.y;W.cam.x=W.hero.x-180;W.cam.y=W.hero.y-300}')
    await pg.wait_for_timeout(800); await pg.screenshot(path=SHOT+'x6_npc.png')
    print('errs', errs[:6]); await b.close()
asyncio.run(main())
