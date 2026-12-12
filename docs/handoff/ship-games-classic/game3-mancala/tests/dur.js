const L=require('./lib');const C=L.loadCore();const T=C.TUNING;
const rnd=Math.random;
function kid(b){const mv=C.legalMoves(b,0);if(rnd()>0.65)return mv[Math.floor(rnd()*mv.length)];let best=mv[0],bs=-1;for(const m of mv){const r=C.playMove(b,0,m);const sc=r.extra?100:r.capture?50+r.capture.n:m*0.5+rnd();if(sc>bs){bs=sc;best=m;}}return best;}
let tot=0,N=2000;let moves=0,seeds=0,extras=0,caps=0,sweepN=0;
for(let i=0;i<N;i++){let b=C.newBoard(4),p=0,g=0;while(g++<400){if(C.sideEmpty(b,0)||C.sideEmpty(b,1))break;const m=p===0?kid(b):C.mopsChoose(b,1,'easy',rnd);const r=C.playMove(b,p,m);moves++;seeds+=r.path.length;if(r.extra)extras++;if(r.capture)caps++;b=r.board;if(r.ended){sweepN+=r.final.slice(0,6).reduce((a,x)=>a+x,0)*0;b=r.final;break;}if(!r.extra)p=1-p;}}
const mv=moves/N, sd=seeds/N;
console.log('moves/game',mv.toFixed(1),'cakes sown/game',sd.toFixed(1),'extras',(extras/N).toFixed(1),'captures',(caps/N).toFixed(1));
const T0=(T.pickupMs+160)*mv + T.sowStepMs*sd + 0.5*mv*T.flightMs*0 + (mv/2)*T.mopsThinkMs + (extras/N)*900 + (caps/N)*(750+250+ 3*T.captureStepMs) + 24*48+800+ 1500;
console.log('animation+Mops think seconds per game (before the kid thinks):',(T0/1000).toFixed(0));
