const fs=require('fs');
const html=fs.readFileSync(__dirname+'/../mancala.html','utf8');
const tuning=html.match(/const TUNING = \{[\s\S]*?\n\};/)[0];
const core=html.match(/\/\*CORE-START\*\/([\s\S]*?)\/\*CORE-END\*\//)[1];
const C=new Function(tuning+core+';return {TUNING,playMove,legalMoves,mopsChoose,sideEmpty,storeOf,pitList,newBoard}')();
function rndf(seed){let s=seed>>>0;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};}
function kidMove(b,skill,rnd){
  const mv=C.legalMoves(b,0);
  if(rnd()>skill) return mv[Math.floor(rnd()*mv.length)];
  let best=null,bs=-1;
  for(const m of mv){const r=C.playMove(b,0,m);let sc=0;if(r.extra)sc=100;else if(r.capture)sc=50+r.capture.n;else sc=(m)*0.5+rnd();if(sc>bs){bs=sc;best=m;}}
  return best;
}
function game(skill,rnd){
  let b=C.newBoard(4),p=0,g=0;
  while(g++<500){
    if(C.sideEmpty(b,0)||C.sideEmpty(b,1))break;
    const m=p===0?kidMove(b,skill,rnd):C.mopsChoose(b,1,'easy',rnd);
    const r=C.playMove(b,p,m);b=r.board;
    if(r.ended){b=r.final;break;}
    if(!r.extra)p=1-p;
  }
  return b[6]-b[13];
}
const N=+process.argv[2]||300;
for(const depth of [2]) for(const miss of [0.62]){
  C.TUNING.levels.easy.depth=depth;C.TUNING.levels.easy.missChance=miss;
  const out=[];
  for(const skill of [0,0.5,0.65,0.8,1]){const rnd=rndf(777+depth);let w=0,t=0;for(let i=0;i<N;i++){const d=game(skill,rnd);if(d>0)w++;else if(d==0)t++;}out.push('skill'+skill+': '+Math.round(100*w/N)+'%');}
  console.log('depth',depth,'miss',miss,out.join('  '));
}
