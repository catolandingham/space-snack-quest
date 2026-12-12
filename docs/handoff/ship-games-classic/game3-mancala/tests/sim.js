const fs=require('fs');
const html=fs.readFileSync(__dirname+'/../mancala.html','utf8');
const tuning=html.match(/const TUNING = \{[\s\S]*?\n\};/)[0];
const core=html.match(/\/\*CORE-START\*\/([\s\S]*?)\/\*CORE-END\*\//)[1];
const mk=new Function(tuning+core+';return {TUNING,playMove,legalMoves,mopsChoose,sideEmpty,storeOf,pitList,newBoard}');
const C=mk();
function rndf(seed){let s=seed>>>0;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};}
function kidMove(b,skill,rnd){
  const mv=C.legalMoves(b,0);
  if(rnd()>skill) return mv[Math.floor(rnd()*mv.length)];
  // greedy: extra turn > biggest capture > pit closest to store > random
  let best=null,bs=-1;
  for(const m of mv){const r=C.playMove(b,0,m);let sc=0;if(r.extra)sc=100;else if(r.capture)sc=50+r.capture.n;else sc=(m)*0.5+rnd();if(sc>bs){bs=sc;best=m;}}
  return best;
}
function game(skill,level,rnd,kidFirst=true){
  C.TUNING.mopsLevel=level;
  let b=C.newBoard(4),p=kidFirst?0:1,guard=0;
  while(guard++<500){
    if(C.sideEmpty(b,0)||C.sideEmpty(b,1))break;
    const m=p===0?kidMove(b,skill,rnd):C.mopsChoose(b,1,level,rnd);
    const r=C.playMove(b,p,m);b=r.board;
    if(r.ended){b=r.final;break;}
    if(!r.extra)p=1-p;
  }
  if(!(C.sideEmpty(b,0)&&C.sideEmpty(b,1))){for(let q=0;q<2;q++)for(const i of C.pitList(q)){b[C.storeOf(q)]+=b[i];b[i]=0;}}
  return b[6]-b[13];
}
const N=+process.argv[2]||1000;
const levels=process.argv[3]?JSON.parse(process.argv[3]):null;
if(levels){Object.assign(C.TUNING.levels.easy,levels);}
const rnd=rndf(12345);
for(const skill of [0,0.4,0.6,0.8,1]){
  for(const level of ['easy','hard']){
    let w=0,l=0,t=0;const n=level==='hard'?Math.min(N,100):N;
    for(let i=0;i<n;i++){const d=game(skill,level,rnd);if(d>0)w++;else if(d<0)l++;else t++;}
    console.log('kid skill',skill,level.padEnd(5),'kid wins',(100*w/n).toFixed(0)+'%','ties',(100*t/n).toFixed(0)+'%','losses',(100*l/n).toFixed(0)+'%');
  }
}
