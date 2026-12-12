const fs=require('fs');
const s=fs.readFileSync('connect4.html','utf8');
const ai=s.match(/\/\*AI-START\*\/([\s\S]*)\/\*AI-END\*\//)[1];
const C4=new Function(ai+';return C4;')();
const TUN=new Function(s.match(/const TUNING = \{[\s\S]*?\n\};/)[0]+";return TUNING.mops;")();
function game(cfg,kid,kidFirst){
  const b=new Uint8Array(42);let turn=kidFirst?1:2,n=0;
  while(true){
    const c= turn===1? C4.kidMove(b,1,kid):C4.chooseMops(b,2,cfg);
    const i=C4.colHeight(b,c)*7+c;b[i]=turn;n++;
    if(C4.lineThrough(b,i,turn))return turn===1?'W':'L';
    if(n===42)return 'T';turn=3-turn;
  }
}
const kids={
 normal:{seeWin:0.97,seeBlock:0.85,avoidGive:0.7,noise:4},
 careful:{seeWin:1,seeBlock:0.95,avoidGive:0.9,noise:2},
 beginner:{seeWin:0.85,seeBlock:0.55,avoidGive:0.3,noise:7},
};
const N=+process.argv[2]||2000;
for(const lvl of (process.argv[3]||'easy,hard').split(',')){
 for(const k of Object.keys(kids)){
  const cfg=TUN[lvl];let w=0,l=0,t=0;
  for(let i=0;i<N;i++){const r=game(cfg,kids[k],true);if(r=='W')w++;else if(r=='L')l++;else t++;}
  console.log(lvl,k,'win',(w/N*100).toFixed(1)+'%','loss',(l/N*100).toFixed(1)+'%','tie',(t/N*100).toFixed(1)+'%');
 }
}
