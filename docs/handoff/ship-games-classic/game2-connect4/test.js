const { chromium } = require('/workspace/ship-trip/game4-checkers/node_modules/playwright');
const path='file://'+__dirname+'/connect4.html';
const draw=JSON.parse(require('fs').readFileSync(__dirname+'/drawseq.json','utf8'));
const results=[];const fails=[];
function ok(c,m){results.push((c?'PASS ':'FAIL ')+m);if(!c)fails.push(m);}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function setup(browser,vw,vh,touch){
  const ctx=await browser.newContext({viewport:{width:vw,height:vh},hasTouch:touch,isMobile:touch,deviceScaleFactor:2});
  const page=await ctx.newPage();const errs=[];
  page.on('console',m=>{if(m.type()==='error')errs.push(m.text())});page.on('pageerror',e=>errs.push(String(e)));
  await page.addInitScript(()=>{window.__minFont=999;const f=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(...a){const m=/(\d+(\.\d+)?)px/.exec(this.font);if(m)window.__minFont=Math.min(window.__minFont,+m[1]);return f.apply(this,a)}});
  await page.goto(path);await sleep(400);return {page,errs,ctx};
}
const st=p=>p.evaluate(()=>window.__game.getState());
async function tap(p,x,y,touch){ if(touch) await p.touchscreen.tap(x,y); else await p.mouse.click(x,y); }
async function press(p,id,touch){const s=await st(p);const b=s.buttons.find(b=>b.id===id);if(!b)throw new Error('no button '+id+' on '+s.screen);await tap(p,b.x+b.w/2,b.y+b.h/2,touch);await sleep(120);}
async function dropCol(p,c,touch){for(let i=0;i<60;i++){const q=await st(p);if(!q.busy)break;await sleep(50);}const s=await st(p);await tap(p,s.cols[c],s.boardTop+s.cell*3,touch);}
async function waitIdle(p,mode,turnWant){for(let i=0;i<200;i++){const s=await st(p);if(s.screen==='over')return s;if(!s.busy&&(mode==='two'||s.turn===1)&&(!turnWant||true))return s;await sleep(60);}return st(p);}
async function waitOver(p){for(let i=0;i<300;i++){const s=await st(p);if(s.screen==='over'){await sleep(750);return st(p);}await sleep(100);}return st(p);}
const yellowScan=(p)=>p.evaluate(()=>{ // find yellow pixels (outside arrows) in the canvas
  const c=document.getElementById('game');const t=document.createElement('canvas');t.width=c.width;t.height=c.height;const x=t.getContext('2d');x.drawImage(c,0,0);
  const d=x.getImageData(0,0,t.width,t.height).data;let n=0;const ys=[];
  for(let i=0;i<d.length;i+=4){const r=d[i],g=d[i+1],b=d[i+2];const mx=Math.max(r,g,b),mn=Math.min(r,g,b);if(mx<190||mx===0)continue;const s=(mx-mn)/mx;if(s<0.55)continue;let h;if(mx===r)h=60*(((g-b)/(mx-mn))%6);else if(mx===g)h=60*((b-r)/(mx-mn)+2);else h=60*((r-g)/(mx-mn)+4);if(h<0)h+=360;if(h>=42&&h<=68){n++;ys.push(Math.floor(i/4/t.width))}}
  return {n,minY:ys.length?Math.min(...ys)/ (t.height/innerHeight):null,maxY:ys.length?Math.max(...ys)/(t.height/innerHeight):null};});
async function playVsGame(page,touch,kidFn){ // returns result
  for(let guard=0;guard<900;guard++){
    const s=await st(page);if(s.screen==='over')return s;
    if(s.turn===1&&!s.busy){const c=await page.evaluate('('+kidFn+')()');await dropCol(page,c,touch);await sleep(80);}else await sleep(80);
  }
  return waitOver(page);
}
const kidBest='()=>{const g=window.__game.getState();const b=Uint8Array.from(g.board);return C4.chooseMops(b,1,{depth:5,seeWin:1,seeBlock:1,randomMove:0,noise:0.5})}';
const kidBad='()=>{const g=window.__game.getState();const b=Uint8Array.from(g.board);const l=C4.legal(b);return l[0]}';
const kidReal='()=>{const g=window.__game.getState();const b=Uint8Array.from(g.board);return C4.kidMove(b,1,{seeWin:0.97,seeBlock:0.85,avoidGive:0.7,noise:4})}';

(async()=>{
 const browser=await chromium.launch();
 for(const [vw,vh,touch,tag] of [[390,844,true,'phone'],[1024,768,false,'ipad']]){
  const {page,errs}=await setup(browser,vw,vh,touch);
  const T=touch;
  // ---- menu
  let s=await st(page);ok(s.screen==='menu',tag+': starts on menu');
  ok(s.buttons.length>=3,tag+': menu has 2 mode buttons + skip');
  s.buttons.forEach(b=>ok(b.w>=44&&b.h>=44,tag+': menu button '+b.id+' '+Math.round(b.w)+'x'+Math.round(b.h)));
  await page.screenshot({path:`shots/${tag}-1-menu.png`});
  ok((await yellowScan(page)).n===0,tag+': no yellow on menu');
  // ---- vs mops: full games
  await press(page,'vs',T);await sleep(200);s=await st(page);ok(s.screen==='play'&&s.mode==='vs',tag+': vs started');
  await page.screenshot({path:`shots/${tag}-2-start.png`});
  let yy=await yellowScan(page);ok(yy.n>0&&yy.maxY<=s.boardTop+4,tag+': yellow only on go-here arrows (n='+yy.n+', maxY='+(yy.maxY&&yy.maxY.toFixed(0))+' boardTop='+s.boardTop.toFixed(0)+')');
  // play a few moves, screenshot mid-game
  for(let i=0;i<5;i++){const c=await page.evaluate('('+kidReal+')()');await dropCol(page,c,T);await sleep(900);} 
  await page.screenshot({path:`shots/${tag}-3-mid.png`});
  yy=await yellowScan(page);s=await st(page);ok(yy.n===0||yy.maxY<=s.boardTop+4,tag+': mid-game yellow only arrows');
  // finish this game then collect outcomes
  let seen={};let first=true;
  for(let g=0;g<40&&(!seen.win||!seen.loss);g++){
    if(!first){await press(page,'again',T);await sleep(150);}first=false;
    const want=!seen.loss&&seen.win?'loss':(!seen.win?'win':'loss');
    const r=await playVsGame(page,T,want==='win'?kidBest:kidBad);
    const res=r.result;const k=res==='S'?'win':res==='M'?'loss':'tie';
    if(!seen[k]){seen[k]=true;await page.screenshot({path:`shots/${tag}-4-vs-${k}-card.png`});
      const sOver=await st(page);
      ok(sOver.screen==='over','vs '+k+': end card showing');
      ok(!sOver.buttons.some(b=>b.id==='skip'),'vs '+k+': no SKIP on the end card');const ids=sOver.buttons.map(b=>b.id).filter(i=>i!=='help').sort().join(',');ok(ids==='again,back,switch','vs '+k+': end card has 3 buttons ('+ids+')');
      sOver.buttons.forEach(b=>ok(b.w>=44&&b.h>=44,tag+': end btn '+b.id+' '+Math.round(b.w)+'x'+Math.round(b.h)));
      await sleep(3000);await page.keyboard.press('Space');await page.keyboard.press('Enter');await sleep(300);
      ok((await st(page)).screen==='over','vs '+k+': end card waits for a tap (3.8s, Space+Enter ignored)');
      const y2=await yellowScan(page);ok(y2.n===0,tag+': no yellow on end card (n='+y2.n+')');
    }
  }
  ok(seen.win,tag+': reached a vs-Mops WIN');ok(seen.loss,tag+': reached a vs-Mops LOSS');
  // switch to 2p
  await press(page,'switch',T);await sleep(300);s=await st(page);ok(s.mode==='two'&&s.screen==='play',tag+': switch -> two players');
  // two-player: whoever goes first stacks column 0 and wins
  s=await st(page);let f=s.first;
  for(const c of [0,1,0,1,0,1,0]){await dropCol(page,c,T);await sleep(650);}
  s=await waitOver(page);ok(s.result===(f===1?'S':'M'),'2p: first player ('+(f===1?'Squatch':'Mops')+') wins -> '+s.result);
  await page.screenshot({path:`shots/${tag}-5-2p-win-a.png`});
  await press(page,'again',T);await sleep(300);s=await st(page);ok(s.mode==='two','2p: PLAY AGAIN keeps two players');
  ok(s.first===(f===1?2:1),'2p: loser goes first (first='+s.first+')');
  f=s.first;
  for(const c of [0,1,0,1,0,1,0]){await dropCol(page,c,T);await sleep(650);}
  s=await waitOver(page);ok(s.result===(f===1?'S':'M'),'2p: second game first player ('+(f===1?'Squatch':'Mops')+') wins -> '+s.result);
  await page.screenshot({path:`shots/${tag}-6-2p-win-b.png`});
  await press(page,'again',T);await sleep(300);s=await st(page);
  // set up so Squatch goes first for the draw script: if Mops goes first, play a throwaway game
  if(s.first!==1){for(const c of [0,1,0,1,0,1,0]){await dropCol(page,c,T);await sleep(650);}await waitOver(page);await press(page,'again',T);await sleep(300);s=await st(page);}
  ok(s.first===1,'2p: Squatch first for the draw game');
  // draw
  for(const c of draw){await dropCol(page,c,T);await sleep(560);}
  s=await waitOver(page);ok(s.result==='tie','2p: DRAW reached');
  await page.screenshot({path:`shots/${tag}-7-2p-draw.png`});
  await press(page,'switch',T);await sleep(300);s=await st(page);ok(s.mode==='vs','switch back -> vs Mops');
  // text size
  const mf=await page.evaluate(()=>window.__minFont);ok(mf>=14,tag+': smallest text drawn = '+mf+'px');
  ok(errs.length===0,tag+': no console errors '+JSON.stringify(errs));
  // skip works: in play
  await press(page,'skip',T);await sleep(200);
  let e=await page.evaluate(()=>window.__lastEnd);ok(e&&e.won===false&&e.passed===true&&e.points===0,tag+': SKIP during play -> onEnd '+JSON.stringify(e));
  await page.screenshot({path:`shots/${tag}-8-standalone-end.png`});
  await page.close();
  // skip from menu and from end card
  for(const where of ['menu','card']){
    const p2=await setup(browser,vw,vh,touch);const pg=p2.page;
    if(where==='card'){await press(pg,'two',T);for(const c of [0,1,0,1,0,1,0]){await dropCol(pg,c,T);await sleep(650);}await waitOver(pg);await sleep(700);}
    if(where==='card'){const sc=await st(pg);ok(sc.screen==='over'&&!sc.buttons.some(b=>b.id==='skip'),tag+': no SKIP on the end card (Dec 10 decision)');await pg.close();continue;}
    await press(pg,'skip',T);await sleep(200);const e2=await pg.evaluate(()=>window.__lastEnd);
    ok(e2&&e2.won===false&&e2.points===0,tag+': SKIP from '+where+' -> '+JSON.stringify(e2));await pg.close();
  }
  // BACK TO SHIP reports win
  const p3=await setup(browser,vw,vh,touch);await press(p3.page,'two',T);for(const c of [0,1,0,1,0,1,0]){await dropCol(p3.page,c,T);await sleep(650);}
  await waitOver(p3.page);await sleep(700);await press(p3.page,'back',T);await sleep(200);
  const e3=await p3.page.evaluate(()=>window.__lastEnd);ok(e3&&e3.won===true&&e3.points>0,tag+': BACK TO SHIP -> '+JSON.stringify(e3));await p3.page.close();
 }
 await browser.close();
 console.log(results.join('\n'));console.log('\nFAILS:',fails.length);fails.forEach(f=>console.log(' -',f));
})().catch(e=>{console.error('TEST CRASH',e);process.exit(1)});
