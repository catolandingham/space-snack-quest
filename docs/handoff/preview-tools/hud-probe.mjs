import { chromium } from "/workspace/ch2-previews/230/node_modules/playwright/index.mjs";
const b = await chromium.launch({ executablePath: "/home/box/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome" });
for (const u of ["https://squatch-ch2-previews.netlify.app/pr225/?piece=cast-check","https://squatch-pieces-c42t2zm.netlify.app/dishrush.html"]) {
const p = await (await b.newContext({ viewport:{width:390,height:844}, isMobile:true, hasTouch:true })).newPage();
await p.goto(u); await p.waitForTimeout(5000);
console.log(u, await p.evaluate(() => [...document.querySelectorAll("body > *, html > *")].filter(e => !["SCRIPT","STYLE","HEAD","BODY"].includes(e.tagName)).map(e => { const r = e.getBoundingClientRect(); const cs=getComputedStyle(e); return [e.tagName, e.id, String(e.className).slice(0,40), Math.round(r.top), Math.round(r.bottom), cs.position, cs.bottom, cs.zIndex]; })));
}
await b.close();
