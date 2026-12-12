const L = require('./lib');
(async () => {
  const { browser, page, errors } = await L.open(1200, 800, { dpr: 1 });
  await page.evaluate(() => { window.__game.stop(); });
  await page.evaluate(() => {
    const c = document.getElementById('game'); c.style.width='1200px'; c.style.height='800px'; c.width=1200; c.height=800;
    const x = c.getContext('2d'); x.setTransform(1,0,0,1,0,0); x.fillStyle='#8892b8'; x.fillRect(0,0,1200,800);
    const sq=['idle','cheer','facepalm','fidget','think','sad']; const mo=['idle','talk','think','gloat','groan','win','bow','shrug'];
    sq.forEach((m,i)=>{ drawSquatch(x, 100+i*195, 300, 230, m); x.fillStyle='#000'; x.font='16px sans-serif'; x.fillText(m,60+i*195,330);});
    mo.forEach((m,i)=>{ const yy=(i<4?560:770); drawMops(x, 130+(i%4)*290, yy, 150, m); x.fillStyle='#000'; x.fillText(m,70+(i%4)*290,yy+20);});
  });
  await page.screenshot({ path: 'shots/_sheet3.png' });
  console.log(errors);
  await browser.close();
})();
