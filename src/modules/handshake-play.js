/**
 * The secret handshake's moves, played back (handshake-goodbye.js starts one at a goodbye). PORTED, NOT REDRAWN: everything inside
 * makeHandshakePlayer below is copied line for line from the prototype Brian approved (branch side/handshake-proto,
 * side-games/handshake.html, last commit e71f2de2 "handshake loop 17b"; Brian 2026-12-11: the moves "are ready to go"): its timing
 * (MOTION, MOVES, beatPlay, runMoveBeats at the copy speed SLOWK), and its drawing (drawSprite, drawRig, drawChar, drawRoom) with its
 * own pictures, which load from docs/approved-art/handshake/handshake-sprites.json (the prototype's SPR table, copied as is).
 * Changes from the prototype, all small: no menu, no player input, no hearts, no pick-the-line; the words are left out (no new
 * on-screen words without Brian's yes: `say` does nothing); it draws on the cutaway's 960 x 640 picture; the drum tap plays through
 * the game's own sound; move 12 plays as both striking together (the prototype's demo strike and Forever's Squatch strike).
 */
export const HANDSHAKE_ART = "docs/approved-art/handshake/handshake-sprites.json";
/** The handshakes, by the prototype's move numbers, each named by its line in the prototype. */
export const HANDSHAKES = Object.freeze({
  1: "Uh-huh, totally okay (nod)",
  2: "Ooh-la-la-koala (nose pinch)",
  3: "No thanks, I'm not hungry (chin scratch)",
  4: "Attack the Kakamora (ear)",
  5: "NAR-WHALE (ocean wave)",
  6: "Apple juice cheers (left arm)",
  7: "Bring spoons (right arm)",
  8: "Moonstone, mango, mammoth bone, moose (the M)",
  9: "Alien pizza planet oh-oh (antennas)",
  10: "Buh-buh-burrito (knees)",
  11: "Nuh-uh, nope, no way (head shake)",
  12: "Look at me, I'm on YouTube (karate strike)",
});
export const HANDSHAKE_IDS = Object.freeze(Object.keys(HANDSHAKES).map(Number));

let SPR = null,
  IMG = null,
  loading = null,
  failed = false;
/** Starts loading the pictures once. A failed load leaves the handshake off (handshakeArtReady stays false). */
export function loadHandshakeArt() {
  if (loading || typeof fetch === "undefined" || typeof Image === "undefined") return loading;
  loading = fetch(HANDSHAKE_ART)
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error("no art"))))
    .then((spr) => {
      const img = {};
      const waits = [];
      for (const k in spr) {
        const im = new Image();
        im.src = spr[k].src;
        img[k] = im;
        waits.push(im.decode ? im.decode().catch(() => {}) : Promise.resolve());
      }
      return Promise.all(waits).then(() => ((SPR = spr), (IMG = img)));
    })
    .catch(() => {
      failed = true;
    });
  return loading;
}
/** True when the pictures could not be loaded (the handshake stays off). */
export function handshakeArtFailed() {
  return failed;
}
/** True once the pictures have loaded and the two standing poses decoded. */
export function handshakeArtReady() {
  return !failed && !!SPR && !!IMG && ["mo0", "sq0"].every((k) => IMG[k] && IMG[k].complete && IMG[k].naturalWidth > 0);
}

let player = null;
/** Plays handshake `n` from its start (the clock is the page's own, as in the prototype). `sound()` gives { ctx, out } or null. */
export function startHandshakePlay(n, sound) {
  if (!handshakeArtReady()) return null;
  player = player || makeHandshakePlayer(SPR, IMG);
  return player.start(n, sound);
}
/** Draws the handshake now playing on `ctx` (960 x 640). */
export function drawHandshakePlay(ctx) {
  player && player.draw(ctx);
}
/** Ends any playing handshake (its promises stop). */
export function stopHandshakePlay() {
  player && player.stop();
}

function makeHandshakePlayer(SPR, IMG) {
  let ctx = null;
  const W = 960,
    H = 640;
  let sound = null;
  const READY = (k) => {
    const im = IMG[k];
    return !!(im && im.complete && im.naturalWidth > 0);
  };
  const isBaked = (k) => !!(SPR[k] && SPR[k].baked);
  const INK = "#1b212d";
  function drumTap() {
    const s = sound && sound();
    if (!s || !s.ctx) return;
    const actx = s.ctx;
    const t = actx.currentTime;
    const o = actx.createOscillator(),
      g = actx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(140, t);
    o.frequency.exponentialRampToValueAtTime(50, t + 0.09);
    g.gain.setValueAtTime(0.2, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    o.connect(g);
    g.connect(s.out || actx.destination);
    o.start(t);
    o.stop(t + 0.15);
  }
  const say = () => {}; // (the words are left out: no new on-screen words without Brian's yes)
  // ---- copied from the prototype ----
  const clearSticky=()=>{}, sideOf=()=>"L"; // (no player input here)
let runId=0;
class Cancel extends Error{}
function chk(id){if(id!==runId) throw new Cancel();}
let ACTIVE=null;
function wait(ms){const id=runId;return new Promise((res,rej)=>setTimeout(()=>{id===runId?res():rej(new Cancel());},ms));}
const ease={io:t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2, out:t=>1-Math.pow(1-t,3), back:t=>{const c=1.7;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2);}};
// ---------- scene state ----------
// World = the handshake panel coordinates (1152 x 864, floor at y~744).
const FOCUS={x:600,y:744};
const cam={s:1,fy:0.80,gather:0,fx:0};       // s = zoom factor relative to "fit width"; fy = feet line as fraction of screen height
// Both characters stay fully in view for demo, copy, line and pick. No zoom-in or close-up.
const CAM_PLAY={s:1,fy:0.80,gather:0,fx:0};
const CAM_OUT=CAM_PLAY, CAM_IN=CAM_PLAY;
function camPad(){return CAM_PLAY;}
function sBase(){return W/1150;}
function toScreen(x,y){const s=sBase()*cam.s;return [(x-FOCUS.x-cam.fx)*s+W/2,(y-FOCUS.y)*s+H*cam.fy];}
const state={busy:false,move:0,phase:'idle',bubble:null,heart:null,inp:null,jump:null,result:null};
function mkChar(base,shadow){return {base,rest:base,anim:null,last:base,prev:null,swapT:0,shadow,hidden:false,talk:false};}
const mo=mkChar('mo0',{x:352,w:330}), sq=mkChar('sq0',{x:870,w:270});
function resetScene(){
  cam.s=CAM_PLAY.s;cam.fy=CAM_PLAY.fy;cam.gather=0;cam.fx=0;
  for(const c of [mo,sq]){c.rest=c.base;c.anim=null;c.hidden=false;c.talk=false;}
  state.bubble=null;state.heart=null;state.inp=null;sq.live=null;state.jump=null;state.phase='idle';state.earSide=null;state.granted=false;state.pinchSide=null;state.waveSide=null;state.chinSide=null;
  clearSticky();
}

// Character animation: anim = {t0,dur,fn(t)->{spr,dx,dy,rot,sc,flip}}
function play(c,dur,fn,rest){
  const id=runId;
  return new Promise((res,rej)=>{c.anim={t0:performance.now(),dur,fn,done:()=>{c.anim=null;if(rest!==undefined)c.rest=rest;id===runId?res():rej(new Cancel());}};});
}
function frameOf(c,now){
  if(c.anim){const t=Math.min(1,(now-c.anim.t0)/c.anim.dur);const f=Object.assign({spr:c.rest,dx:0,dy:0,rot:0,sc:1,flip:false},c.anim.fn(t));
    if(t>=1){const d=c.anim.done;setTimeout(d,0);c.anim.done=()=>{};}
    return f;}
  const f={spr:c.rest,dx:0,dy:0,rot:0,sc:1,sy:1,flip:false};
  if(c===sq&&state.inp&&state.inp.arrived&&state.move===2){
    const side=state.pinchSide||(state.inp.g&&(state.inp.g.side||sideOf(state.inp.g.piece)))||'L';
    f.spr=side==='R'?'sq2r':'sq2';
    return f;
  }
  // loop 10 (R35, rec10): move 3 uses move 2's method. Once the hand reaches the chin zone, Squatch shows his real
  // chin-scratch picture (sq3; mirrored for his other arm) instead of the cut-out arm, which stops at the chest.
  if(c===sq&&state.move===3&&state.inp&&!state.inp.done&&state.inp.arrived&&state.phase==='input'){
    const g=state.inp.g; if(g) state.chinSide=sideOf(g.piece||g.part);
    f.spr=state.chinSide==='R'?'sq3~':'sq3'; return f;
  }
  // Move 4: the cut-out arm cannot reach the ear (no-salute arm cap), so once the finger brings the hand
  // to the ear, Squatch shows his real hand-at-ear picture (sq4), mirrored when it is his right arm.
  if(c===sq&&state.move===4&&state.inp&&!state.inp.done&&state.inp.arrived&&state.phase==='input'){
    const g=state.inp.g; if(g) state.earSide=sideOf(g.piece||g.part);
    f.spr='sq4'; return f;
  }
  if(c===sq&&(state.move===6||state.move===7||state.move===9)&&state.inp&&!state.inp.done&&state.inp.arrived&&state.phase==='input'){
    f.spr=state.move===6?'sq6m1':state.move===7?'sq6m1~':'sq9o'; return f;   // loop 10 (R27): sq9o = real fingers-up-on-top-of-head (antennas)
  }
  if(c===sq&&sq.live){f.rig=JSON.parse(JSON.stringify(sq.live));
    if(bodyWig){const k=(now-bodyWig.t0)/260; if(k<1) f.dx=3*S(k*PI*4)*(1-k); else bodyWig=null;}}
  if(c.talk){f.dy=-Math.abs(Math.sin(now/170))*5;}
  return f;
}

// ---------- the 12 moves ----------
const S=Math.sin, PI=Math.PI;
// motion recipes (world px, degrees). t in 0..1
const MOTION={
  nod:(t,p)=>({spr:t<.06||t>.97?null:p,dy:10*Math.max(0,S(t*PI*4)),rot:2.5*S(t*PI*4)}),
  pinch:(t,p)=>{const w=t<.12?-4*S(t/.12*PI):0;return {spr:t<.08?null:p,dx:w+2.8*S(t*PI*14),dy:(t<.18?-8*S(t/.18*PI):0)+1.6*S(t*PI*6)};},
  scratch:(t,p)=>({spr:t<.08?null:p,dy:4*S(t*PI*12),rot:1.6*S(t*PI*6),dx:1.2*S(t*PI*8)}),
  ear:(t,p,side)=>({spr:t<.08?null:p,rot:side*5*Math.max(0,S(t*PI*3)),dy:-3*S(t*PI*3)}),
  wave:(t,a,b,c)=>{
    // ocean wave: hoof/hand travels sideways, rising and falling. not a hello wave, no body-bob lead.
    const u=(t*2)%1, seg=Math.floor((t*2)%3);
    const spr=seg===0?a:seg===1?b:c;
    const crest=S(u*PI);
    return {spr, dy:-2*crest};
  },
  ocean:(t,a,b,c)=>MOTION.wave(t,a,b,c),
  swing:(t,p,side)=>{const k=Math.min(1,Math.max(0,(t-.05)/.45));return {spr:t<.05?null:p,rot:side*-10*(1-ease.back(k)),dy:-8*S(k*PI)};},
  cheers:(t,a,b,c,dir)=>{
    // THE mug cheers: wind-up, bent-elbow swing toward the other character,
    // sharp clink impact + recoil, drum on the impact, then tip back to drink.
    // dir +1 = Mops (faces right, swing toward Squatch); dir -1 = Squatch (swing left toward Mops).
    const d=dir||1;
    if(t<.14){const u=t/.14;return {spr:a,dx:d*(-16)*S(u*PI*.5),rot:d*(-3)*u};}
    if(t<.50){const u=(t-.14)/.36,e=1-Math.pow(1-u,3);return {spr:u<.42?a:b,dx:d*(-16+(16+26)*e),dy:-7*S(e*PI),rot:d*(-3+5*e)};}
    if(t<.64){const u=(t-.50)/.14;return {spr:b,dx:d*26+d*(-7)*Math.exp(-u*7)*Math.cos(u*PI*5),dy:-3};}
    return {spr:c,dx:d*10,dy:-2};
  },
  sweep:(t,a,b,dir)=>{
    // Similar bent-elbow swing energy as the cheers, but this is NOT a cheers:
    // no clink-impact jolt and no drink tip. Ends on its own key pose. Never a straight raised arm.
    const d=dir||1;
    if(t<.14){const u=t/.14;return {spr:null,dx:d*(-14)*S(u*PI*.5)};}
    if(t<.55){const u=(t-.14)/.41,e=1-Math.pow(1-u,3);return {spr:u<.40?a:b,dx:d*(-14+(14+18)*e),dy:-8*S(e*PI),rot:d*2*e};}
    const u=(t-.55)/.45;return {spr:b,dx:d*18*(1-.15*u),dy:-3*(1-u)};
  },
  m:(t,pW,pM)=>t<.45?{spr:t<.05?null:pW,dy:-12*S(Math.min(1,t/.18)*PI/2)}:{spr:pM,dy:t<.62?16*S((t-.45)/.17*PI):0},
  ears:(t,a,b,c,d)=>{
    // Alien / pizza / planet / oh / oh  (d = finger-gun pop). Cycle may run twice via beat driver.
    const poses=d?[a,b,c,d,d]:[a,b,c];
    const cycles=d?2:1;
    const u=(t*cycles)%1;
    const i=Math.min(poses.length-1, Math.floor(u*poses.length));
    const lt=(u*poses.length)-i;
    return {spr:poses[i], dy:poses[i]===d?-10*S(Math.min(1,lt)*PI):-2*S(lt*PI)};
  },
  knee:(t,p)=>{
    // two distinct lifts to chest height; down between them. t in 0..1 covers both.
    const half=t<.5?t/.5:(t-.5)/.5;
    const up=S(half*PI);
    return {spr:up>.08?p:null, dy:-6*up};
  },
  pant:(t)=>({dy:-6*Math.abs(S(t*PI*6))}),
  no:(t,p)=>({spr:t<.06||t>.97?null:p,dx:14*S(t*PI*5)}),
  nodRig:(t,who)=>RIGMOTION.nod(t,who),
  shakeRig:(t,who)=>RIGMOTION.shake(t,who),
  // loop 9 cheers: arm from the side, up across the body (a), then the clink across the chest (b) with a small jolt; no swing away
  across:(t,a,b)=>{ if(t<.08) return {spr:null}; if(t<.42) return {spr:a, dy:-3*S((t-.08)/.34*PI)}; const u=(t-.42)/.58; return {spr:b, dy:(u>.14&&u<.34)?-5*S((u-.14)/.2*PI):0}; },
  strike:(t,p)=>{const k=Math.min(1,t/.22);return {spr:t<.05?null:p,dx:k<1?12*S(k*PI):0,dy:-6*S(k*PI)};},
};
// side: +1 tilts toward the right of the screen
const MOVES={
 1:{draw:'nodyes', mo:['nodRig','mo'], sq:['nodRig','sq'], dur:1100, hold:['mo0','sq0'], line:'Uh-huh, totally okay'},
 2:{draw:'tapnose', mo:['pinch','mo2'], sq:['pinch','sq2'], hold:['mo2','sq2'], line:'Ooh-la-la-koala!'},
 3:{draw:'chin', mo:['scratch','mo3'], sq:['scratch','sq3'], hold:['mo3','sq3'], call:"I'm a little bit worried about BOB.", answer:"No thanks, I'm not hungry."},
 4:{draw:'tapear', mo:['ear','mo4',1], sq:['ear','sq4',-1], hold:['mo4','sq4'], line:'Attack the Kakamora!'},
 5:{draw:'wave', mo:['ocean','mo5a','mo5b','mo5c'], sq:['ocean','sq5a','sq5b','sq5c'], hold:['mo5b','sq5b'], line:'Awkward turtles make weird babies. Tom-ah-to, to-may-to. Tom-ah-to, to-may-to. NAR-WHALE!', dur:2000},
 6:{draw:'arcR', mo:['across','mo6n','mo6n'], sq:['across','sq5b','sq6m1'], hold:['mo6n','sq6m1'], line:'Indeed, apple juice cheers!', dur:1200},
 7:{draw:'arcL', mo:['across','mo6m1','mo6m1'], sq:['across','sq5b~','sq6m1~'], hold:['mo6m1','sq6m1~'], line:'And remember, bring spoons.', dur:1100},
 8:{draw:'M', mo:['m','mo8w','mo8'], sq:['m','sq8w','sq8'], hold:['mo8','sq8'], line:'Moonstone, mango, mammoth bone, moose.'},
 9:{draw:'tricircle', mo:['ears','mo9_1','mo9_2','mo9_3','mo9o'], sq:['ears','sq9_1','sq9_2','sq9_3','sq9o'], hold:['mo9o','sq9o'], line:'Alien pizza planet oh-oh! Alien pizza planet oh-oh!', dur:3200},
 10:{draw:'up', mo:['knee','mo10c'], sq:['knee','sq10'], hold:['mo10c','sq10'], burrito:true, dur:1100},
 11:{draw:'side', mo:['shakeRig','mo'], sq:['shakeRig','sq'], dur:1100, hold:['mo0','sq0'], line:'Nuh-uh, nope, no way!'},
 12:{draw:'zigzag'},
};
function doAction(c,spec,dur){
  const [name,...args]=spec; const fn=MOTION[name];
  return play(c,dur||1000,t=>{const f=fn(t,...args);if(f.spr===null)f.spr=c.base;return f;},c.base);
}
const KEY_HOLD=650;
function poseAt(c,n,t){
  if(n===12) return Object.assign({spr:c.base},MOTION.strike(t,c===mo?'mo12':'sqd2'));
  const spec=c===mo?MOVES[n].mo:MOVES[n].sq;
  const [name,...args]=spec; const f=MOTION[name](t,...args);
  if(f.spr===null) f.spr=c.base;
  return f;
}
function tapSoon(ms){const id=runId; wait(ms).then(()=>{if(runId===id) drumTap();}).catch(()=>{});}
const TAP_AT={6:0.52,7:0.55};
function tapFor(n,dur){tapSoon((TAP_AT[n]!=null?TAP_AT[n]:0.50)*dur);}
function beatPlay(c,kind,dur,rest){
  const who=c===mo?'mo':'sq';
  const keep=rest!==undefined?rest:c.base;
  if(kind==='nod') return play(c,dur,t=>RIGMOTION.nodOnce(t,who),keep);
  if(kind==='shake') return play(c,dur,t=>RIGMOTION.shakeOnce(t,who),keep);
  if(kind==='ocean'){
    if(c===sq){
      // loop 17 (from Grok Bot's 4689cace, Brian yes Dec 8): one rise and fall per pulse,
      // sq6c2 -> sq6c1 -> crest on sq6, same open hand out to the side. Right arm mirrored.
      const waveSpr=t=>{
        const crest=Math.sin(Math.min(1,Math.max(0,t))*Math.PI);
        const name=crest<0.42?'sq6c2':crest<0.80?'sq6c1':'sq6';
        return state.waveSide==='R'?name+'~':name;
      };
      return play(c,dur,t=>({spr:waveSpr(t)}), rest||waveSpr(0));
    }
    const args=['mo5a','mo5b','mo5c'];
    return play(c,dur,t=>{const f=MOTION.ocean(t,...args); if(!f.spr)f.spr=c.base; return f;}, rest||'mo5b');
  }
  if(kind==='pinch'){const p=c===mo?'mo2':(state.pinchSide==='R'?'sq2r':'sq2'); return play(c,dur,t=>{const f=MOTION.pinch(t,p); if(!f.spr)f.spr=p; return f;}, p);}
  if(kind==='scratch'){const p=c===mo?'mo3':'sq3'; return play(c,dur,t=>{const f=MOTION.scratch(t,p); if(!f.spr)f.spr=p; return f;}, p);}
  if(kind==='ear'){const p=c===mo?'mo4':'sq4'; const side=c===mo?1:-1; return play(c,dur,t=>{const f=MOTION.ear(t,p,side); if(!f.spr)f.spr=p; return f;}, p);}
  if(kind==='kneeOnce'){const p=c===mo?'mo10c':'sq10'; return play(c,dur,t=>{const up=S(Math.min(1,t)*PI); return {spr:up>.08?p:null, dy:-10*up};}, c.base);}
  if(kind==='point'){const p=c===mo?'mo10h':'sq10h'; return play(c,dur,()=>({spr:p, dy:-8}), p);}
  if(kind==='pant') return play(c,dur,t=>Object.assign({spr:c.base},MOTION.pant(t)),c.base);
  if(kind==='pose') return play(c,dur,t=>({spr:rest, dy:-6*S(Math.min(1,t*2)*PI)}), rest);
  if(kind==='full') return doAction(c,c===mo?MOVES[state.move].mo:MOVES[state.move].sq,dur);
  return wait(dur);
}
async function bothBeats(kind,dur,mode,restMo,restSq){
  const jobs=[];
  if(mode==='demo'||mode==='call'||mode==='line') jobs.push(beatPlay(mo,kind,dur,restMo));
  if(mode==='line'||mode==='answer') jobs.push(beatPlay(sq,kind,dur,restSq));
  if(!jobs.length) return wait(dur);
  return Promise.all(jobs);
}
async function holdPose(n,mode){
  if(mode!=='demo') return;
  const hold=poseAt(mo,n,0.85);
  if(n!==1 && n!==11 && n!==12 && MOVES[n]&&MOVES[n].hold) hold.spr=MOVES[n].hold[0];
  if(n===12) hold.spr='mo12';
  if(n===11){ for(const k in hold) delete hold[k]; hold.spr='mo_f0'; }   // Q3: Mops faces front for the whole shake, hold included
  await play(mo,KEY_HOLD,()=>hold,mo.base);
}
const SLOWK=2.5;   // Brian (loop 9): clips after a successful action play 2.5x slower; Mops's demo is unchanged
async function runMoveBeats(n,mode){
  const reveal=mode!=='demo';
  const K=mode==='demo'?1:SLOWK;
  let shown='';
  const speak=(word,who,opts,nl)=>{
    if(!reveal||word==null) return;
    if(opts&&opts.reset) shown=word;
    else shown=shown?(nl?shown+'\n'+word:shown+' '+word):word;
    say(shown, who||(mode==='call'?'mo':mode==='answer'?'sq':'both'), opts||{});
  };
  const pulse=async (mot,dur,word,opts)=>{
    speak(word, opts&&opts.who, opts, opts&&opts.nl);
    if(opts&&opts.tap!==false) drumTap();
    await bothBeats(mot,(dur||300)*K,mode,opts&&opts.restMo,opts&&opts.restSq);
  };
  if(n===1){
    await pulse('nod',280,'Uh-huh'); await pulse('nod',280,'totally'); await pulse('nod',280); await pulse('nod',280,'okay'); await pulse('nod',280);
    return holdPose(n,mode);
  }
  if(n===11){
    const F={restMo:'mo_f0'}; await pulse('shake',300,null,F); await pulse('shake',300,'Nuh-uh',F); await pulse('shake',300,'nope',F); await pulse('shake',300,'no way!',F);
    return holdPose(n,mode);
  }
  if(n===2){
    await pulse('pinch',300,'Ooh'); await pulse('pinch',300,'la-la'); await pulse('pinch',320,'koala!');
    return holdPose(n,mode);
  }
  if(n===3){
    if(mode==='demo'){ await pulse('scratch',280); await pulse('scratch',280); await pulse('scratch',280); return holdPose(n,mode); }
    if(mode==='call'){
      speak("I'm"); await bothBeats('scratch',260*K,mode);
      speak('a little bit'); drumTap(); await bothBeats('scratch',320*K,mode);
      speak('worried about'); drumTap(); await bothBeats('scratch',320*K,mode);
      speak('BOB.'); drumTap(); await bothBeats('scratch',400*K,mode);
      return;
    }
    // answer
    speak('No thanks,'); drumTap(); await bothBeats('scratch',360*K,mode);
    speak("I'm not hungry."); drumTap(); await bothBeats('scratch',500*K,mode);
    return;
  }
  if(n===4){
    await pulse('ear',280); await pulse('ear',280,'Attack'); await pulse('ear',260,'the'); await pulse('ear',360,'Kakamora!');
    return holdPose(n,mode);
  }
  if(n===5){
    await pulse('ocean',700,'Awkward turtles make weird babies.');
    await pulse('ocean',520,'Tom-ah-to, to-may-to.');
    await pulse('ocean',520,'Tom-ah-to, to-may-to.');
    await pulse('ocean',600,'NAR-WHALE!');
    return holdPose(n,mode);
  }
  if(n===9){
    const moP=['mo9_1','mo9_2','mo9_3','mo9o','mo9o'], sqP=['sq9o','sq9_2','sq9_3','sq9o','sq9o'];
    const words=['Alien','pizza','planet','oh','oh'];
    for(let cyc=0;cyc<2;cyc++){
      for(let i=0;i<5;i++){
        const opts={tap:true, restMo:moP[i], restSq:sqP[i], nl:cyc===1&&i===0};
        await pulse('pose',300, words[i], opts);
      }
    }
    return holdPose(n,mode);
  }
  if(n===10){
    if(mode==='demo'){
      await pulse('kneeOnce',700); await pulse('kneeOnce',700);
      return holdPose(n,mode);
    }
    // loop 9 (R31): the knee sequence (two slow lifts) plays twice, once per 'Buh-buh-burrito!', then BURRITO and the point
    speak('Buh-buh-burrito!'); drumTap(); await bothBeats('kneeOnce',900,mode); drumTap(); await bothBeats('kneeOnce',900,mode);
    speak('Buh-buh-burrito!',null,null,true); drumTap(); await bothBeats('kneeOnce',900,mode); drumTap(); await bothBeats('kneeOnce',900,mode);
    speak('BURRITO!',null,{reset:true, big:true, lift:80}); drumTap();
    await bothBeats('point',4500,mode);
    mo.talk=sq.talk=false; state.bubble=null;
    await bothBeats('pant',2000,mode);
    return;
  }
  if(n===8){
    if(mode==='demo'){
      const dur=MOVES[n].dur||1000; tapFor(n,dur); await doAction(mo,MOVES[n].mo,dur); return holdPose(n,mode);
    }
    const words=['Moonstone,','mango,','mammoth bone,','moose.'];
    for(const w of words){ speak(w); drumTap(); await bothBeats('full',320*K,mode); }
    return;
  }
  // 6, 7, 12 (and fallback): full motion, words timed to the motion
  const dur=(n===12?900:(MOVES[n].dur||1000))*K;
  if(mode==='demo'){
    tapFor(n,dur);
    if(n===12) await play(mo,dur,t=>MOTION.strike(t,'mo12'),mo.base);
    else await doAction(mo,MOVES[n].mo,dur);
    return holdPose(n,mode);
  }
  const cues={
    6:[{at:0,word:'Indeed,'},{at:0.25,word:'apple'},{at:0.52,word:'juice',tap:true},{at:0.72,word:'cheers!'}],
    7:[{at:0,word:'And'},{at:0.32,word:'remember,'},{at:0.55,word:'bring spoons.',tap:true}],
  }[n]||[];
  for(const c of cues){
    wait(c.at*dur).then(()=>{ speak(c.word); if(c.tap) drumTap(); }).catch(()=>{});
  }
  if(!cues.length) tapFor(n,dur);
  await Promise.all([doAction(mo,MOVES[n].mo,dur), doAction(sq,MOVES[n].sq,dur)]);
}
const RIG={
  sq:{base:'sq0',body:'sq_body',parts:{head:{img:'sq_head',piv:[178,250]},earL:{img:'sq_earL',piv:[40,155]},earR:{img:'sq_earR',piv:[316,155]},
     armL:{img:'sq_armL',img2:'sq_armLc',u:'sq_armL_u',f:'sq_armL_f',u2:'sq_armLc_u',f2:'sq_armLc_f',piv:[62,266],elbow:[48,334]},
     armR:{img:'sq_armR',img2:'sq_armRc',u:'sq_armR_u',f:'sq_armR_f',u2:'sq_armRc_u',f2:'sq_armRc_f',piv:[294,266],elbow:[307,334]},
     legL:{img:'sq_legL',piv:[143,398]},legR:{img:'sq_legR',piv:[213,398]}}},
  mo:{base:'mo0',body:'mo_body',parts:{head:{img:'mo_head',piv:[250,250]}}},
};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const RIGMOTION={
  // One vigorous nod: chin down then up, pivoting at the neck. NO head dy (that pulled the head off the body).
  nodOnce:(t,who)=>{
    // One nod: chin down, then a small chin up, back to rest. Whole-character frames only.
    let lv='n0';
    if(t<.62){const e=S(Math.max(0,t)/.62*PI); lv=e>.75?'n3':e>.45?'n2':e>.15?'n1':'n0';}
    else {const e=S(Math.min(1,(t-.62)/.38)*PI); lv=e>.5?'u2':e>.15?'u1':'n0';}
    if(who==='sq') return {rig:{head:{spr:'sq_'+lv}}};
    return {spr:'mo_'+lv};
  },
  nod:(t,who)=>{
    // If t is a full phrase, the beat driver calls nodOnce per step. Fallback: a few strong nods.
    const n=Math.max(1, Math.min(4, Math.round((t===0?1:1)*3)));
    const u=(t*3)%1;
    return RIGMOTION.nodOnce(u, who);
  },
  shakeOnce:(t,who)=>{
    // One side-to-side swing: the face slides left then right inside the same head outline.
    // Mops faces the front for the whole shake (his profile cannot shake side to side).
    const x=S(Math.max(0,Math.min(1,t))*2*PI);
    const lv=x<-.6?'L2':x<-.2?'L1':x>.6?'R2':x>.2?'R1':'0';
    if(who==='mo') return {spr:lv==='0'?'mo_f0':'mo_f'+lv[0]+(lv[1]==='1'?'2':'')};
    return {rig:{head:{spr:lv==='0'?'sq_n0':'sq_t'+lv}}};
  },
  shake:(t,who)=>{
    const u=(t*3)%1;
    return RIGMOTION.shakeOnce(u, who);
  },
};
// Loop 14: Squatch's full nod (down-up-down-up) and shake (left-right-left-right) after a swipe in move 1 / 11.
// k drives the loop 13 baked whole-head poses (sq_hn*/sq_hs*, nearest of 21); each swing is cosine-eased.
let bodyWig=null;
const PIV={mo:SPR.mo0.x+SPR.mo0.w/2, sq:SPR.sq0.x+SPR.sq0.w/2};
function drawSprite(name,f,alpha=1,flip){
  if(!name) return;
  if(!READY(name)){ const b=name.slice(0,2)+'0'; if(name!==b&&SPR[b]) return drawSprite(b,f,alpha,flip); return; }
  const sp=SPR[name], im=IMG[name]; if(!sp) return;
  const s=sBase()*cam.s; const pv=PIV[name.slice(0,2)]||(sp.x+sp.w/2);
  const [X,Y]=toScreen(pv+(f.dx||0), sp.y+sp.h+(f.dy||0));
  ctx.save(); ctx.globalAlpha=alpha; ctx.translate(X,Y); ctx.rotate((f.rot||0)*PI/180);
  const sc=(f.sc||1)*s, sy=(f.sy||1)*sc; ctx.scale(flip?-sc:sc,sy);
  ctx.drawImage(im,sp.x-pv,-sp.h,sp.w,sp.h); ctx.restore();
}
function rigIdle(r){for(const p in r){const o=r[p];for(const q in o){if(q==='spr'){if(o[q])return false;continue;}const b=(q==='sx'||q==='sy')?1:0;if(Math.abs(o[q]-b)>.01)return false;}}return true;}
// loop 13: Squatch's dragged head. Poses sq_hn0..20 (nod) / sq_hs0..20 (shake) are k=-1..1 in steps of 0.1
// (index 10 = rest = sq_n0); the nearest one is drawn (no cross-fade: that would show two faces).
// They hold only the top HEAD_CROP rows; the body below never changes.
const HEAD_CROP=340;
function drawHeadK(img,mode,k){
  const i=Math.round((k+1)/0.1), n=i===10?null:(mode==='nod'?'sq_hn':'sq_hs')+i;
  const n0=IMG.sq_n0, sc=n0.naturalHeight/SPR.sq_n0.h, b0=SPR.sq0, m=SPR.sq_n0, ox=m.x-b0.x, oy=m.y-b0.y;
  if(!n||!READY(n)){ img('sq_n0'); return; }
  ctx.drawImage(n0,0,(HEAD_CROP-2)*sc,n0.naturalWidth,n0.naturalHeight-(HEAD_CROP-2)*sc,ox,oy+HEAD_CROP-2,m.w,m.h-(HEAD_CROP-2));
  img(n);
}
function drawRig(key,f){
  const R=RIG[key], sp=SPR[R.base]; const s=sBase()*cam.s, pv=PIV[key];
  const [X,Y]=toScreen(pv+(f.dx||0), sp.y+sp.h+(f.dy||0));
  ctx.save(); ctx.translate(X,Y); ctx.rotate((f.rot||0)*PI/180); const sc=(f.sc||1)*s; ctx.scale(f.flip?-sc:sc,(f.sy||1)*sc);
  ctx.translate(sp.x-pv,-sp.h);
  const r=f.rig||{};
  const img=(nm,al)=>{const im=IMG[nm]; if(im&&im.complete){ if(al!==undefined&&al<1){ctx.globalAlpha=al;} const sm=SPR[nm]; if(sm&&sm.baked){const b0=SPR[key+'0'];ctx.drawImage(im,sm.x-b0.x,sm.y-b0.y,sm.w,sm.h);} else if(sm&&sm.lw){ctx.drawImage(im,-(sm.padL||0),-(sm.padT||0),sm.lw,sm.lh);} else {ctx.drawImage(im,0,0,sp.w,sp.h);} ctx.globalAlpha=1;}};
  const xf=nm=>{const P=R.parts[nm], q=r[nm]||{}; ctx.translate(P.piv[0]+(q.dx||0),P.piv[1]+(q.dy||0)); ctx.rotate((q.rot||0)*PI/180); ctx.scale(q.sx||1,q.sy||1); ctx.translate(-P.piv[0],-P.piv[1]);};
  const part=nm=>{const P=R.parts[nm]; if(!P) return; ctx.save(); xf(nm); img(P.img); ctx.restore();};
  if(key==='sq'){
    const legRaised=nm=>{const q=r[nm]||{};return Math.abs(q.rot||0)>8||(q.dy||0)<-3;};
    if(!legRaised('legL')) part('legL');
    if(!legRaised('legR')) part('legR');         // planted legs stay tucked under the hem
    const hSpr=(r.head&&r.head.spr)||'sq_n0', hk=r.head&&typeof r.head.hk==='number'?clamp(r.head.hk,-1,1):0;
    if(hk&&Math.abs(hk)>0.004&&r.head.hm&&READY('sq_n0')) drawHeadK(img,r.head.hm,hk);
    else if(isBaked(hSpr)&&READY(hSpr)) img(hSpr);
    else { img(R.body); img(R.parts.head.img); part('earL'); part('earR'); }
    for(const a of ['armL','armR']){
      const P=R.parts[a], q=r[a]||{};
      const moved=Math.max(Math.abs(q.rot||0),Math.abs(q.erot||0));
      const k=clamp((moved-3)/8,0,1);
      ctx.save(); xf(a);
      if(k<=0 || !P.u){ img(P.img); if(k>0) img(P.img2,k); }
      else {
        // two-bone arm: upper at the shoulder, forearm at the elbow
        img(P.u); if(k>0) img(P.u2,k);
        ctx.save();
        ctx.translate(P.elbow[0],P.elbow[1]); ctx.rotate((q.erot||0)*PI/180); ctx.translate(-P.elbow[0],-P.elbow[1]);
        img(P.f); if(k>0) img(P.f2,k);
        ctx.restore();
      }
      ctx.restore(); }
    if(legRaised('legL')) part('legL');
    if(legRaised('legR')) part('legR');          // a lifted knee draws in front so it can come up toward the chin
  } else {
    const hSpr=(r.head&&r.head.spr)||'mo_n0';
    if(isBaked(hSpr)&&READY(hSpr)) img(hSpr); else { img(R.body); img(R.parts.head.img); }
  }
  ctx.restore();
}
// move 5 ocean wave with the arm OUT (real art sq6c2/sq6c1: arm out level / a little higher), mirrored for the right arm
const WAVE5={sq5a:'sq6c2',sq5b:'sq6c1',sq5c:'sq6c2'};
function drawChar(c,now){
  if(c.hidden) return;
  const f=frameOf(c,now); f.dx=(f.dx||0)+(c===mo?1:-1)*60*cam.gather;
  // shadow
  const s=sBase()*cam.s; const [sx,sy]=toScreen(c.shadow.x+(f.dx||0),FOCUS.y+2);
  const lift=Math.max(0,-(f.dy||0)); ctx.fillStyle='rgba(70,55,35,0.16)';
  ctx.beginPath(); ctx.ellipse(sx,sy,c.shadow.w/2*s*(1-lift/200),14*s,0,0,2*PI); ctx.fill();
  if(!f.spr) f.spr=c.rest||c.base;   // a motion step with no pose keeps the current pose
  c.last=f.spr; const _h=f.rig&&f.rig.head; c.lastHead=(_h&&_h.spr)||(_h&&typeof _h.hk==='number'&&Math.abs(_h.hk)>0.004?_h.hm+':'+_h.hk.toFixed(2):'');   // test hook only
  if(c===sq&&f.rig){ // a dragged-up knee shows the real knee-up picture, not a cut-out leg slid over the belly
    const r=f.rig, up=nm=>((r[nm]||{}).dy||0)<-10;
    const armsRest=['armL','armR'].every(a=>{const q=r[a]||{};return Math.abs(q.rot||0)<3&&Math.abs(q.erot||0)<3;});
    if(armsRest&&(up('legL')||up('legR'))){ c.last='sq10'; drawSprite('sq10',f,1,!!f.flip!==up('legL')); return; } }
  if(f.rig&&!rigIdle(f.rig)){drawRig(c===mo?'mo':'sq',f);return;}
  if(c===sq&&f.spr==='sq4'&&state.move===4&&state.earSide==='R') f.flip=!f.flip;   // right arm to right ear: real sq4, mirrored
  if(c===sq&&state.phase!=='dance'){
    if(state.move===2&&state.pinchSide==='R'&&f.spr==='sq2') f.spr='sq2r';                      // R24 move 2: same hand as the player's
    if(state.move===5&&WAVE5[f.spr]){ f.spr=WAVE5[f.spr]+(state.waveSide==='R'?'~':''); }   // R28: arm out + ocean wave, no chest thump
  }
  if(f.spr&&f.spr.endsWith('~')){ f.spr=f.spr.slice(0,-1); f.flip=!f.flip; f.rot=-(f.rot||0); }   // '~' = the real picture mirrored
  c.last=f.spr;
  drawSprite(f.spr,f,1,f.flip);
  if(f.spr2) drawSprite(f.spr2,f,f.mix,f.flip2);
}
function drawRoom(){
  ctx.fillStyle='#efe6d6'; ctx.fillRect(0,0,W,H);
  const [,fy]=toScreen(0,FOCUS.y-40); ctx.fillStyle='#ddcdb0'; ctx.fillRect(0,fy,W,H-fy);
  ctx.fillStyle='rgba(27,33,45,.25)'; ctx.fillRect(0,fy-2,W,3);
}
  // ---- end of the copied part ----
  return {
    start(n, snd) {
      sound = snd || null;
      runId++;
      resetScene();
      state.move = n;
      const run =
        n === 12
          ? Promise.all([play(mo, 900 * SLOWK, (t) => MOTION.strike(t, "mo12"), mo.base), doAction(sq, ["strike", "sqd2"], 900 * SLOWK)]).then(() => wait(650))
          : runMoveBeats(n, "line").then(() => wait(650));
      return run.then(
        () => true,
        () => false,
      );
    },
    draw(c) {
      ctx = c;
      ctx.save();
      drawRoom();
      const now = performance.now();
      drawChar(mo, now);
      drawChar(sq, now);
      ctx.restore();
    },
    stop() {
      runId++;
      resetScene();
    },
  };
}
