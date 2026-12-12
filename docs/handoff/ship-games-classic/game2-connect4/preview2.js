const { chromium } = require('/workspace/ship-trip/game4-checkers/node_modules/playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1000,height:520}});
await p.addInitScript(()=>{window.__noAutoStart=true;});
await p.goto('file://'+__dirname+'/connect4.html');
await p.evaluate((a)=>{const c=document.getElementById('game');c.style.width='1000px';c.style.height='520px';c.width=1000;c.height=520;const x=c.getContext('2d');x.fillStyle='#2b2766';x.fillRect(0,0,1000,520);
 const perf=performance.now.bind(performance);performance.now=()=>1000.5; // fixed time
 drawSquatch(x,150,480,440,a[0]);drawSquatch(x,420,480,300,a[1]);drawMops(x,700,480,440,a[2]);drawMops(x,930,480,240,a[3]);},[process.argv[2]||'idle',process.argv[3]||'fidget',process.argv[4]||'idle',process.argv[5]||'think']);
await p.screenshot({path:process.argv[6]||'shots/chars-big.png'});await b.close();})();
