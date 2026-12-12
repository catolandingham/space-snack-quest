const fs=require('fs');
const html=fs.readFileSync(__dirname+'/../dots.html','utf8');const js=html.slice(html.indexOf('<script>')+8,html.indexOf('function drawSquatch'));const src=js+';module.exports={TUNING,DotsLogic}';
const m={exports:{}};new Function('module',src)(m);
const {TUNING,DotsLogic:D}=m.exports;
function kidMove(st,k,rnd){
  const free=D.freeLines(st),pick=a=>a[Math.floor(rnd()*a.length)];
  const takers=free.filter(l=>D.closes(st,l)>0);
  if(takers.length&&rnd()<k.take) return pick(takers);
  const pool=takers.length?free.filter(l=>D.closes(st,l)===0):free; const p=pool.length?pool:free;
  const safe=p.filter(l=>!D.givesBox(st,l));
  if(safe.length) return rnd()<k.safe?pick(safe):pick(p);
  if(rnd()<k.cheap){let b=99,ps=[];for(const l of p){const c=D.sacrificeCost(st,l);if(c<b){b=c;ps=[l]}else if(c===b)ps.push(l)}return pick(ps)}
  return pick(p);
}
function game(cfg,k,first,rnd){
  const st=D.newState(TUNING.boxes);let turn=first;
  while(st.freeCount>0){
    const l=turn===1?kidMove(st,k,rnd):D.mopsChoose(st,cfg,rnd);
    const d=D.play(st,l,turn); if(!d.length) turn=3-turn;
  }
  return st.score;
}
function run(cfg,k,N){
  let w=0,t=0,ls=0,first=1,sum=0;
  for(let i=0;i<N;i++){const s=game(cfg,k,first,Math.random);sum+=s[1];
    if(s[1]>s[2]){w++;first=2}else if(s[1]<s[2]){ls++;first=1}else{t++;first=3-first}}
  return {win:(w/N*100).toFixed(1),tie:(t/N*100).toFixed(1),loss:(ls/N*100).toFixed(1),avg:(sum/N).toFixed(1)};
}
const kids={casual:{take:0.85,safe:0.6,cheap:0.3},average:{take:0.9,safe:0.8,cheap:0.4},sharp:{take:1,safe:1,cheap:0.8}};
const N=+process.argv[2]||4000;
const over=process.argv[3]?JSON.parse(process.argv[3]):{};
const easy=Object.assign({},TUNING.mops.easy,over);
for(const [n,k] of Object.entries(kids)) console.log('easy vs',n,JSON.stringify(run(easy,k,N)));
console.log('hard vs average',JSON.stringify(run(TUNING.mops.hard,kids.average,N/4)));
console.log('hard vs sharp',JSON.stringify(run(TUNING.mops.hard,kids.sharp,N/4)));
