const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch();
const cfg=[
 ['facebook-1080x1080.png',1080,1080,{pad:'60px',brand:'34px',h1:'76px',sub:'32px',gap:'22px',chip:'26px',bp:'26px 32px',price:'84px',wa:'26px'}],
 ['whatsapp-estado-1080x1920.png',1080,1920,{pad:'90px 70px 110px',brand:'44px',h1:'112px',sub:'44px',gap:'40px',chip:'34px',bp:'40px 44px',price:'120px',wa:'38px',waflex:'1 1 100%'}]];
for(const [f,w,h,v] of cfg){const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:1});
await p.goto('file://'+path.resolve('plantilla.html'));
await p.evaluate(([w,h,v])=>{const s=document.body.style;s.setProperty('--w',w+'px');s.setProperty('--h',h+'px');for(const k in v)s.setProperty('--'+k,v[k])},[w,h,v]);
await p.waitForTimeout(200);await p.screenshot({path:f});}
await b.close()})();
