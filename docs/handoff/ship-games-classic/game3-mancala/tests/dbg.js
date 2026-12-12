const { chromium } = require('/workspace/ref/rec/node_modules/playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage();p.on('console',m=>console.log('C',m.text()));p.on('pageerror',e=>console.log('E',e.message));await p.goto('file://'+__dirname+'/../mancala.html');await p.waitForTimeout(1000);await b.close();})();
