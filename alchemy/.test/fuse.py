# 무기 합성 확인: 같은 등급 합성 → 등급 상승 확률, 재료 무기 사라짐, 강화·스킬 이어받기, 화면
import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--allow-file-access-from-files','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=2)
    await ctx.add_init_script("window.NET_PREFIX='fz-';window.NET_CFG={host:'127.0.0.1',port:9000,path:'/',secure:false}")
    pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('file:///home/claude/alchemy2/index.html'); await pg.wait_for_timeout(400)
    await pg.tap('[data-g="m"]'); await pg.fill('#nameIn','하랑'); await pg.tap('#startBtn'); await pg.wait_for_timeout(300); await pg.tap('#mbox [data-close]')
    r=await pg.evaluate('''()=>{const S=A.S;S.gold=1e9;const mk=(c,g,up,s)=>{const i={u:S.uid++,id:A.BYCAT[c][g][0],p:30*A.GMULT[g],up,el:'',s,boss:0,by:'t'};S.items.push(i);return i};
      const a=mk('sword',4,5,[['crit',2]]),b=mk('axe',4,2,[['double',1],['crit',3]]);const r=A.fuse(a.u,b.u);
      const ok1=!A.findItem(a.u)&&!A.findItem(b.u)&&A.findItem(r.inst.u)&&r.inst.up===5&&r.grade>=4;
      // 확률 검사: S급끼리 2000번
      let up=0;for(let k=0;k<2000;k++){const x=mk('sword',6,0,[]),y=mk('spear',6,0,[]);const q=A.fuse(x.u,y.u);if(q.up)up++;S.items=S.items.filter(i=>i.u!==q.inst.u)}
      const bad=A.fuse(mk('sword',1,0,[]).u, mk('helm',1,0,[]).u);
      return {ok1, g:r.grade, skills:r.inst.s, upRateS:up/2000, err:bad.err}}''')
    print('fuse', r)
    await pg.evaluate('()=>{const S=A.S;for(const [c,g] of [["sword",5],["spear",5],["bow",2]]){S.items.push({u:S.uid++,id:A.BYCAT[c][g][0],p:30*A.GMULT[g],up:0,el:"",s:[],boss:0,by:"t"})}A.save()}')
    await pg.tap('#nav [data-s="alch"]'); await pg.tap('#amode [data-m="fuse"]'); await pg.wait_for_timeout(200)
    await pg.tap('#fzinv [data-u] >> nth=0'); await pg.tap('#fzinv [data-u] >> nth=0'); await pg.wait_for_timeout(200)
    await pg.screenshot(path='/home/claude/alchemy2/.test/f1_fuse.png')
    n0=await pg.evaluate('()=>A.S.items.length'); await pg.tap('#doFuse'); await pg.wait_for_timeout(2000)
    await pg.screenshot(path='/home/claude/alchemy2/.test/f2_result.png')
    print('ui fuse items', n0, '->', await pg.evaluate('()=>A.S.items.length'), (await pg.inner_text('#mbox'))[:40].replace('\n',' '))
    await pg.tap('#mbox [data-close]'); await pg.tap('#nav [data-s="bag"]'); await pg.tap('#pickFace'); await pg.wait_for_timeout(200); await pg.tap('[data-hs="4"]'); await pg.wait_for_timeout(200); await pg.tap('[data-hc="pink"]'); await pg.wait_for_timeout(300)
    await pg.screenshot(path='/home/claude/alchemy2/.test/f3_look.png'); print('look', await pg.evaluate('()=>[A.S.hs,A.S.hair,A.myLook().hs,A.myLook().hair]'))
    print('errs',errs); await b.close()
asyncio.run(main())
