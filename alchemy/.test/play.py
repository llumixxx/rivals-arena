# 처음부터 끝까지 플레이 테스트 (file:// 로 열기, 세로 모바일)
import asyncio, json, sys
from playwright.async_api import async_playwright
ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--allow-file-access-from-files']
URL='file:///home/claude/alchemy/index.html'
SHOT='/home/claude/alchemy/.test/'
async def main():
  async with async_playwright() as p:
    b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
    ctx = await b.new_context(viewport={'width':390,'height':844}, has_touch=True, is_mobile=True, device_scale_factor=2)
    pg = await ctx.new_page()
    errs=[]
    pg.on('console', lambda m: errs.append(m.text) if m.type=='error' and 'fonts.g' not in m.text and 'ERR_' not in m.text else None)
    pg.on('pageerror', lambda e: errs.append('PAGEERR: '+str(e)))
    await pg.goto(URL); await pg.wait_for_timeout(800)
    await pg.screenshot(path=SHOT+'01_start.png')
    await pg.tap('[data-g="f"]'); await pg.fill('#nameIn','하랑'); await pg.tap('#startBtn'); await pg.wait_for_timeout(500)
    await pg.screenshot(path=SHOT+'02_welcome.png')
    await pg.tap('#mbox [data-close]'); await pg.wait_for_timeout(300)
    # 채집: 노드 위치를 눌러 이동·채집
    for k in range(8):
      pos = await pg.evaluate('''(k)=>{const W=window.A.World;const n=W.nodes.filter(n=>n.ready)[0]; if(!n) return null; const r=document.querySelector('#mapCv').getBoundingClientRect(); return [r.left+n.x/360*r.width, r.top+(n.y-10)/440*r.height]}''', k)
      if not pos: break
      await pg.mouse.click(pos[0], pos[1]); await pg.wait_for_timeout(3500)
    mats = await pg.evaluate('()=>Object.entries(window.A.S.mats).map(([k,v])=>window.A.MAT[k].name+"="+v).join(", ")')
    print('mats after gather:', mats)
    await pg.screenshot(path=SHOT+'03_explore.png')
    # 맨손 전투
    pos = await pg.evaluate('''()=>{const W=window.A.World;const m=W.mons.find(m=>m.alive); const r=document.querySelector('#mapCv').getBoundingClientRect(); return [r.left+m.x/360*r.width, r.top+(m.y-8)/440*r.height]}''')
    await pg.mouse.click(pos[0], pos[1]); await pg.wait_for_timeout(1500)
    await pg.screenshot(path=SHOT+'04_fight.png')
    await pg.wait_for_timeout(9000)
    print('after fight', await pg.evaluate('()=>({lv:A.S.lv,exp:A.S.exp,gold:A.S.gold,hp:Math.round(A.S.hp),task:A.World.task&&A.World.task.type})'))
    # 연금술
    await pg.tap('#nav [data-s="alch"]'); await pg.wait_for_timeout(300)
    await pg.screenshot(path=SHOT+'05_alch.png')
    for i in range(4):
      await pg.tap('#minv [data-id]:not([style])'); await pg.wait_for_timeout(100)
    await pg.screenshot(path=SHOT+'06_alch_pot.png')
    await pg.tap('#brew'); await pg.wait_for_timeout(700); await pg.screenshot(path=SHOT+'07_brewing.png'); await pg.wait_for_timeout(1200)
    await pg.screenshot(path=SHOT+'08_result.png')
    r = await pg.evaluate('()=>({items:A.S.items.map(i=>A.ITEM[i.id].name+"/"+A.GRADES[A.ITEM[i.id].grade]), fail:!!A.S.mats.x0})'); print('craft', r)
    if await pg.is_visible('#eqNow'): await pg.tap('#eqNow')
    else: await pg.tap('#mbox [data-close]')
    await pg.wait_for_timeout(300)
    # 많이 연성 (재료 지급해서 여러 등급 확인)
    res = await pg.evaluate('''()=>{const out={};for(const id of A.MATS.map(m=>m.id)) A.addMat(id,30); for(let k=0;k<300;k++){const ids=A.MAPS[Math.floor(Math.random()*10)].matIds;const N=2+Math.floor(Math.random()*14);const l=[];for(let i=0;i<N;i++)l.push(ids[Math.floor(Math.random()*10)]); if(k%10==0){l.push('b4');l.push('b3')} for(const id of new Set(l)){ if((A.S.mats[id]||0)<l.filter(x=>x==id).length) A.addMat(id,20)} const r=A.craft(l); const g=r.fail?'fail':A.GRADES[r.grade]; out[g]=(out[g]||0)+1;} return out}''')
    print('300 crafts', res)
    await pg.tap('#nav [data-s="bag"]'); await pg.wait_for_timeout(400)
    await pg.screenshot(path=SHOT+'09_bag.png', full_page=False)
    # 가장 좋은 장비 슬롯별 장착
    await pg.evaluate('''()=>{const best={};A.S.items.forEach(i=>{const s=A.ITEM[i.id].slot; if(!best[s]||A.itemScore(i)>A.itemScore(best[s])) best[s]=i}); for(const s in best) A.equip(best[s].u)}''')
    await pg.wait_for_timeout(300); await pg.screenshot(path=SHOT+'10_bag_eq.png')
    await pg.tap('#blist [data-u]'); await pg.wait_for_timeout(300); await pg.screenshot(path=SHOT+'11_item.png'); await pg.tap('#iEn'); await pg.wait_for_timeout(300)
    # 마법부여
    await pg.evaluate('()=>{A.S.gold+=1e9;A.S.cons.rune=50}')
    await pg.screenshot(path=SHOT+'12_enchant.png')
    await pg.tap('[data-slot="0"]'); await pg.wait_for_timeout(1800); await pg.screenshot(path=SHOT+'13_enchant_res.png'); await pg.tap('#mbox [data-close]'); await pg.wait_for_timeout(200)
    # 상점
    await pg.tap('#tBack'); await pg.tap('[data-k="shop"]'); await pg.wait_for_timeout(200)
    await pg.tap('#slist [data-b]'); await pg.tap('#stab [data-t="cons"]'); await pg.tap('#slist [data-c="pot1"][data-n="5"]'); await pg.screenshot(path=SHOT+'14_shop.png')
    await pg.tap('#stab [data-t="sell"]'); await pg.tap('#slist [data-s][data-n="1"]')
    # 거래소
    await pg.tap('#tBack'); await pg.tap('[data-k="trade"]'); await pg.wait_for_timeout(200); await pg.screenshot(path=SHOT+'15_trade.png')
    await pg.tap('#tbody [data-buy]'); await pg.tap('#ttab [data-t="sell"]'); await pg.tap('#sellPick [data-u]'); await pg.wait_for_timeout(200); await pg.tap('#pOk')
    print('listings', await pg.evaluate('()=>A.S.listings.length'))
    await pg.tap('#ttab [data-t="code"]'); await pg.select_option('#gPick', index=1); await pg.tap('#gMake'); await pg.wait_for_timeout(200)
    code = await pg.input_value('#gOut'); print('gift code len', len(code))
    await pg.fill('#gIn', code); await pg.tap('#gGet'); await pg.wait_for_timeout(300); await pg.screenshot(path=SHOT+'16_gift.png'); await pg.tap('#mbox [data-close]')
    await pg.fill('#gIn', code); await pg.tap('#gGet'); print('dup toast', await pg.inner_text('#toast'))
    # 결투
    await pg.tap('#tBack'); await pg.tap('[data-k="arena"]'); await pg.wait_for_timeout(200)
    await pg.tap('[data-o="0"]'); await pg.wait_for_timeout(1500); await pg.screenshot(path=SHOT+'17_duel.png'); await pg.wait_for_timeout(30000)
    print('duel', await pg.inner_text('#bres')); await pg.tap('#mbox [data-close]')
    await pg.tap('#dMake'); dc = await pg.input_value('#dOut'); await pg.fill('#dIn', dc); await pg.tap('#dGo'); await pg.wait_for_timeout(31000); print('friend duel', await pg.inner_text('#bres')); await pg.tap('#mbox [data-close]')
    # 레이드
    await pg.evaluate('()=>{A.S.lv=30;A.invalidate()}')
    await pg.tap('#tBack'); await pg.tap('[data-k="raid"]'); await pg.wait_for_timeout(200); await pg.screenshot(path=SHOT+'18_raidlist.png')
    await pg.tap('[data-r="0"]'); await pg.wait_for_timeout(4500); await pg.screenshot(path=SHOT+'19_raid.png')
    await pg.evaluate('()=>{const b=document.querySelector("#rUlt"); b&&b.click()}'); await pg.wait_for_timeout(2000); await pg.screenshot(path=SHOT+'20_raid2.png')
    for i in range(14):
      await pg.wait_for_timeout(5000)
      if await pg.is_visible('#modal') and not await pg.is_visible('#rb'): break
    await pg.screenshot(path=SHOT+'21_raidres.png'); print('raid result', (await pg.inner_text('#mbox'))[:200].replace('\n',' '))
    await pg.tap('#mbox [data-close]')
    # 도감
    await pg.tap('#nav [data-s="book"]'); await pg.wait_for_timeout(300); await pg.tap('#bkg [data-g="8"]'); await pg.wait_for_timeout(300); await pg.screenshot(path=SHOT+'22_book.png')
    # 맵 이동
    await pg.evaluate('()=>{A.S.lv=999;A.invalidate()}')
    await pg.tap('#nav [data-s="explore"]')
    for i in range(9):
      await pg.tap('#mapNext'); await pg.wait_for_timeout(250)
      if i in (2,5,8): await pg.screenshot(path=SHOT+f'23_map{i+1}.png')
    print('map now', await pg.evaluate('()=>A.World.mi'))
    # 새로고침 저장 확인
    before = await pg.evaluate('()=>({n:A.S.items.length,g:A.S.gold,map:A.S.map})')
    await pg.wait_for_timeout(500); await pg.reload(); await pg.wait_for_timeout(800)
    after = await pg.evaluate('()=>({n:A.S.items.length,g:A.S.gold,map:A.S.map})'); print('persist', before, after)
    await pg.screenshot(path=SHOT+'24_reload.png')
    print('ERRORS', errs[:15])
    await b.close()
asyncio.run(main())
