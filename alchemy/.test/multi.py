# 여러 명 접속 시험: 로컬 PeerJS 서버(127.0.0.1:9000)로 4명이 접속해서 위치·채팅·1:1·거래·2:2·호스트 교체 확인
import asyncio, random
from playwright.async_api import async_playwright
URL='file:///home/claude/alchemy2/index.html'; SHOT='/home/claude/alchemy2/.test/'
PRE='t'+str(random.randint(1000,9999))+'-'
INIT="window.NET_CFG={host:'127.0.0.1',port:9000,path:'/',secure:false,config:{iceServers:[]}};window.NET_PREFIX='%s';"%PRE
async def mk(b, name, g):
  ctx=await b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
  await ctx.add_init_script(INIT); pg=await ctx.new_page(); pg.errs=[]
  pg.on('pageerror',lambda e:pg.errs.append('PAGEERR '+str(e)))
  await pg.goto(URL); await pg.wait_for_timeout(400)
  await pg.tap(f'[data-g="{g}"]'); await pg.fill('#nameIn',name); await pg.tap('#startBtn'); await pg.wait_for_timeout(300); await pg.tap('#mbox [data-close]')
  return ctx,pg
async def waitfor(pg, js, t=15000):
  for _ in range(t//200):
    if await pg.evaluate(js): return True
    await pg.wait_for_timeout(200)
  return False
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--allow-file-access-from-files','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    ca,A=await mk(b,'하랑','m'); ok=await waitfor(A,'()=>A.Net.state==="on"'); print('A on',ok, await A.evaluate('()=>A.Net.isHost'))
    cb,B=await mk(b,'민준','f'); ok=await waitfor(B,'()=>A.Net.state==="on" && A.Net.count()==2'); print('B on',ok,'host?',await B.evaluate('()=>A.Net.isHost'),'A sees',await A.evaluate('()=>A.Net.count()'))
    # 위치 동기화
    await A.evaluate('()=>{A.World.hero.tx=40;A.World.hero.ty=120}'); await A.wait_for_timeout(2500)
    pos=await B.evaluate('()=>{const p=A.Net.others()[0];return [p.name,p.map,Math.round(p.x),Math.round(p.y),Math.round(p.rx||-1)]}'); print('B sees A at',pos)
    await B.screenshot(path=SHOT+'m01_B_sees_A.png')
    # 채팅
    await A.tap('#nav [data-s="online"]'); await A.fill('#chatIn','안녕 민준아!'); await A.tap('#chatF button'); await B.wait_for_timeout(800)
    await B.tap('#nav [data-s="online"]'); await B.wait_for_timeout(300); print('B chat:', (await B.inner_text('#chat'))[-40:].replace('\n',' | '))
    await B.screenshot(path=SHOT+'m02_plaza.png')
    # 1:1 결투
    await A.tap('[data-duel]'); ok=await waitfor(B,'()=>!!document.querySelector("#dYes")'); print('B got duel req',ok)
    await B.tap('#dYes'); ok1=await waitfor(A,'()=>!!document.querySelector("#ar")'); print('A battle view',ok1)
    await A.wait_for_timeout(1500); await A.screenshot(path=SHOT+'m03_duel.png')
    await waitfor(A,'()=>!!document.querySelector("#bRes button")',60000); await waitfor(B,'()=>!!document.querySelector("#bRes button")',60000)
    ra=await A.inner_text('#bRes'); rb=await B.inner_text('#bRes'); print('duel A:',ra.split('\n')[0],'| B:',rb.split('\n')[0])
    await A.tap('#bRes button'); await B.tap('#bRes button')
    # 거래: A가 장비 1개 + 골드, B는 재료
    await A.evaluate('()=>{const id=A.BYCAT.sword[8][0];const inst={u:A.S.uid++,id,p:999,up:0,el:"",s:[],boss:0,by:A.S.name};A.S.items.push(inst);A.emit("bigcraft",inst)}')
    ok=await waitfor(B,'()=>A.fameList().some(e=>e.g===8&&e.name==="하랑") && document.querySelector("#notice").className.includes("show")'); print('B got SSS notice+fame',ok, (await B.inner_text('#notice'))[:50].replace('\n',' '))
    await B.screenshot(path='/home/claude/alchemy2/.test/m06_notice_B.png')
    await A.evaluate('()=>{for(let i=0;i<3;i++)A.craft(["m0_0","m0_1","m0_2"].filter(id=>A.S.mats[id]>0).length==3?["m0_0","m0_1"]:["m0_0","m0_1"]);}')
    nA=await A.evaluate('()=>A.S.items.length'); itemA=await A.evaluate('()=>A.S.items[0].id'); print('A items before',nA, itemA)
    await A.tap('#nav [data-s="online"]'); await A.wait_for_timeout(200); await A.tap('[data-trade]'); ok=await waitfor(B,'()=>!!document.querySelector("#trYes")'); await B.tap('#trYes')
    ok=await waitfor(A,'()=>!!document.querySelector("#tradeBox")'); print('A trade window',ok)
    await A.tap('#tAddI'); await A.tap('#tPick [data-pu]'); await A.wait_for_timeout(300)
    await A.fill('#tGold','100'); await A.press('#tGold','Tab'); await A.wait_for_timeout(300)
    await B.tap('#tAddM'); await B.tap('#tPick [data-pm]'); await B.wait_for_timeout(500)
    await A.screenshot(path=SHOT+'m04_trade.png')
    await A.tap('#tLock'); await B.tap('#tLock'); await A.wait_for_timeout(500)
    await A.tap('#tOk'); await B.wait_for_timeout(300); await B.tap('#tOk'); await A.wait_for_timeout(800)
    print('trade A:', (await A.inner_text('#mbox'))[:60].replace('\n',' '), '| B:', (await B.inner_text('#mbox'))[:60].replace('\n',' '))
    print('A items after',await A.evaluate('()=>A.S.items.length'),'B has A item', await B.evaluate(f'()=>A.S.items.some(i=>i.id=="{itemA}")'), 'B gold', await B.evaluate('()=>A.S.gold'))
    await A.tap('#mbox [data-close]'); await B.tap('#mbox [data-close]')
    # 2:2 : A+B 팀, C, D 혼자
    cc,C=await mk(b,'서연','f'); cd,D=await mk(b,'도윤','m')
    await waitfor(C,'()=>A.Net.state==="on" && A.Net.count()==4'); await waitfor(D,'()=>A.Net.state==="on" && A.Net.count()==4'); print('4 online', await A.evaluate('()=>A.Net.count()'))
    await A.evaluate('()=>{const b=A.Net.others().find(p=>p.name=="민준"); A.Net.dm(b.sid,{k:"teamReq",snap:A.snapshot()})}')
    await waitfor(B,'()=>!!document.querySelector("#tYes")'); await B.tap('#tYes'); await waitfor(A,'()=>true',800)
    await A.wait_for_timeout(800); await A.tap('#nav [data-s="online"]'); await A.wait_for_timeout(300); await A.tap('#q22on')
    for P in (C,D): await P.tap('#nav [data-s="online"]'); await P.wait_for_timeout(200); await P.tap('#q22on')
    oks=[await waitfor(P,'()=>!!document.querySelector("#ar")',15000) for P in (A,B,C,D)]; print('2v2 battle views',oks)
    await C.wait_for_timeout(1500); await C.screenshot(path=SHOT+'m05_2v2.png')
    res=[]
    for P in (A,B,C,D): await waitfor(P,'()=>!!document.querySelector("#bRes button")',60000); res.append((await P.inner_text('#bRes')).split('\n')[0])
    print('2v2 results',res)
    # 호스트 나감
    hosts=[await P.evaluate('()=>A.Net.isHost') for P in (A,B,C,D)]; print('hosts',hosts)
    hi=hosts.index(True); ctxs=[ca,cb,cc,cd]; pages=[A,B,C,D]
    await ctxs[hi].close(); rest=[P for i,P in enumerate(pages) if i!=hi]
    oks=[await waitfor(P,'()=>A.Net.state==="on" && A.Net.count()==3',25000) for P in rest]; print('after host left reconnect',oks,[await P.evaluate('()=>A.Net.isHost') for P in rest])
    for P in rest: print('errors', P.errs[:5])
    await b.close()
asyncio.run(main())
