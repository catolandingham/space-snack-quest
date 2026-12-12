const fs=require('fs');const L=require('./lib');const C=L.loadCore();
function rndf(seed){let s=seed>>>0;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};}
const rnd=rndf(5);
function kid(b){const mv=C.legalMoves(b,0);if(rnd()>0.65)return mv[Math.floor(rnd()*mv.length)];let best=mv[0],bs=-1;for(const m of mv){const r=C.playMove(b,0,m);const sc=r.extra?100:r.capture?50+r.capture.n:m*0.5+rnd();if(sc>bs){bs=sc;best=m;}}return best;}
let w=0,t=0,N=60,maxMs=0;
for(let i=0;i<N;i++){let b=C.newBoard(4),p=0,g=0;while(g++<400){if(C.sideEmpty(b,0)||C.sideEmpty(b,1))break;let m;if(p===0)m=kid(b);else{const t0=Date.now();m=C.mopsChoose(b,1,'hard',rnd);maxMs=Math.max(maxMs,Date.now()-t0);}const r=C.playMove(b,p,m);b=r.board;if(r.ended){b=r.final;break;}if(!r.extra)p=1-p;}
const d=b[6]-b[13];if(d>0)w++;else if(d==0)t++;}
console.log('hard: kid wins',w,'/',N,'ties',t,'slowest Mops move ms',maxMs);
