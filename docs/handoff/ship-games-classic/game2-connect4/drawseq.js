const fs=require('fs');const s=fs.readFileSync('connect4.html','utf8');
const C4=new Function(s.match(/\/\*AI-START\*\/([\s\S]*)\/\*AI-END\*\//)[1]+';return C4;')();
for(let t=0;t<2000000;t++){
 const b=new Uint8Array(42),seq=[];let turn=1,n=0,res='';
 while(true){const lg=C4.legal(b);
  // avoid wins: prefer non-winning moves
  let ok=lg.filter(c=>!C4.wouldWin(b,c,turn));const c=(ok.length?ok:lg)[Math.floor(Math.random()*(ok.length||lg.length))];
  const i=C4.colHeight(b,c)*7+c;b[i]=turn;seq.push(c);n++;
  if(C4.lineThrough(b,i,turn)){res='win';break}
  if(n===42){res='tie';break}turn=3-turn;}
 if(res==='tie'){console.log(JSON.stringify(seq));break}
}
