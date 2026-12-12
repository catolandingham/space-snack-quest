const { chromium } = require('playwright-core'); const path=require('path');
(async()=>{
 const b=await chromium.launch(); const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2}); const p=await c.newPage();
 const errs=[]; p.on('console',m=>{if(m.type()==='error')errs.push(m.text())}); p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+path.resolve(__dirname,'../dots.html')); await p.waitForTimeout(400);
 const bt=await p.evaluate(()=>dotsHandle.debug.buttons().find(x=>x.id==='ai'));
 await p.touchscreen.tap(bt.x+bt.w/2,bt.y+bt.h/2); await p.waitForTimeout(500);
 // tap 20px off a line (inside hit area) 
 const m=await p.evaluate(()=>dotsHandle.debug.lineMid(0)); const sp=await p.evaluate(()=>dotsHandle.debug.layout().sp);
 await p.touchscreen.tap(m.x, m.y+ sp*0.3); await p.waitForTimeout(100);
 let s=await p.evaluate(()=>dotsHandle.debug.state()); console.log('touch tap off-line by',(sp*0.3).toFixed(0),'px ->drawn',s.drawn.filter(x=>x).length, 'turn',s.turn);
 console.log('dot spacing',sp.toFixed(1),'hit band width',(sp*0.92).toFixed(0)); console.log('errors',errs);
 await b.close();})();
