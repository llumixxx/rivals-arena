# 호스트가 나가면 남은 사람끼리 다시 모이는지
import asyncio, random, time
from playwright.async_api import async_playwright
exec(open('/home/claude/alchemy2/.test/multi.py').read().split('async def main')[0])
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--allow-file-access-from-files','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pl=[]
    for n,g in [('하랑','m'),('민준','f'),('서연','f')]:
      c,P=await mk(b,n,g); pl.append((c,P)); await waitfor(P,'()=>A.Net.state==="on"')
    await waitfor(pl[2][1],'()=>A.Net.count()==3'); print('3 online',[await P.evaluate('()=>[A.Net.count(),A.Net.isHost]') for c,P in pl])
    t=time.time(); await pl[0][0].close()
    oks=[await waitfor(P,'()=>A.Net.state==="on" && A.Net.count()==2',30000) for c,P in pl[1:]]
    print('reconnected',oks,'in',round(time.time()-t,1),'s',[await P.evaluate('()=>A.Net.isHost') for c,P in pl[1:]])
    # 새로 들어온 사람도 합류?
    c,P=await mk(b,'도윤','m'); ok=await waitfor(P,'()=>A.Net.state==="on" && A.Net.count()==3',20000); print('newcomer joins',ok)
    for c,P in pl[1:]+[(c,P)]: print('err',P.errs[:3])
    await b.close()
asyncio.run(main())
