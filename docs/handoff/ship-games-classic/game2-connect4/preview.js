const { chromium } = require('/workspace/ship-trip/game4-checkers/node_modules/playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1400,height:700}});
await p.addInitScript(()=>{window.__noAutoStart=true});
await p.goto('file://'+__dirname+'/connect4.html');
await p.evaluate(()=>{const c=document.getElementById('game');c.width=1400;c.height=700;const x=c.getContext('2d');x.fillStyle='#2b2766';x.fillRect(0,0,1400,700);
 ['idle','fidget','cheer','facepalm','sad'].forEach((m,i)=>drawSquatch(x,100+i*130,300,230,m));
 ['idle','think','gloat','groan','win','lose','talk'].forEach((m,i)=>drawMops(x,100+i*130,640,230,m));});
await p.screenshot({path:'shots/chars-preview.png'});await b.close();})();
