const L = require('./lib');
(async()=>{
 const { browser, page, errors } = await L.open(390, 844, { manual: true });
 await page.evaluate(()=>{TUNING.timeScale=0.08});
 await L.clickBtn(page,'VS MOPS'); await L.waitPhase(page,'await'); await page.evaluate(()=>{TUNING.timeScale=1});
 await page.waitForTimeout(500);
 const r = await page.evaluate(()=>{
  const c=document.getElementById('game'); const x=c.getContext('2d'); const d=x.getImageData(0,0,c.width,c.height).data; let pts=[];
  for(let i=0;i<d.length;i+=4){const r=d[i]/255,g=d[i+1]/255,b=d[i+2]/255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b),df=mx-mn;if(!df)continue;let h;if(mx===r)h=((g-b)/df)%6;else if(mx===g)h=(b-r)/df+2;else h=(r-g)/df+4;h*=60;if(h<0)h+=360;const s=df/mx;if(h>=44&&h<=70&&s>0.45&&mx>0.55){const p=i/4;pts.push([p%c.width,Math.floor(p/c.width)])}}
  const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);return {n:pts.length,cw:c.width,minx:Math.min(...xs),maxx:Math.max(...xs),miny:Math.min(...ys),maxy:Math.max(...ys),sample:pts.filter((p,i)=>i%1500==0)};});
 console.log(JSON.stringify(r)); console.log(errors);
 const l=await L.lay(page); console.log(JSON.stringify(l.buttons));
 await browser.close();})();
