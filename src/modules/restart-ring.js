/**
 * The ↺ hold ring (Brian, 2026-11-28: "double check that the return button actually does something"). The restart
 * only fires after a 0.75 second hold, so a tap looked dead. While held, a ring fills around the ↺; a quick tap
 * gives the ring a short partial fill and the button a wiggle, so it reads "keep holding". No words.
 * The ring is a child of the 44 px button (pointer-events none), so the touch target and its place never change.
 */
export const RING_HOLD = 0.75; // seconds; the same hold the older program waits for
export const WIGGLE = 0.5; // seconds a tap's wiggle lasts
const RING = "#2b8fd6";

/** The ring's state from one frame to the next, as plain numbers: { fill 0..1, wiggle 0..1 (0 = none) }. */
export function ringStep(st, hold, dt) {
  const on = !!(hold && hold.on && !hold.fired);
  if (on) ((st.peak = Math.min(1, hold.t / RING_HOLD)), (st.was = true), (st.wig = 0));
  else if (st.was) {
    // let go: a restart (fired) clears the ring; a tap shows its partial fill and wiggles
    st.was = false;
    st.wig = hold && hold.fired ? 0 : WIGGLE;
  } else st.wig = Math.max(0, st.wig - dt);
  if (!on && !st.wig) st.peak = 0;
  return { fill: on ? st.peak : st.wig ? Math.max(0.2, st.peak) * (st.wig / WIGGLE) : 0, wiggle: !on && st.wig ? st.wig / WIGGLE : 0 };
}

const state = new WeakMap();
/** Called every frame by the HUD with the ↺ button and the older program's hold record. */
export function drawRestartRing(btn, hold, dt) {
  let s = state.get(btn);
  if (!s) {
    const ring = document.createElement("span");
    ring.id = "ss-reset-ring";
    ring.style.cssText = "position:absolute;left:3px;top:3px;width:38px;height:38px;border-radius:50%;pointer-events:none;display:none;-webkit-mask:radial-gradient(circle,transparent 15px,#000 16px);mask:radial-gradient(circle,transparent 15px,#000 16px)";
    btn.style.position = "relative";
    btn.appendChild(ring);
    state.set(btn, (s = { ring, peak: 0, was: false, wig: 0 }));
  }
  const r = ringStep(s, hold, dt || 1 / 60);
  s.ring.style.display = r.fill > 0 ? "block" : "none";
  s.ring.style.background = r.fill > 0 ? "conic-gradient(" + RING + " " + Math.round(r.fill * 360) + "deg, rgba(30,36,48,.18) 0deg)" : "none";
  btn.style.transform = r.wiggle ? "rotate(" + (Math.sin(r.wiggle * 30) * 14 * r.wiggle).toFixed(1) + "deg)" : "";
  return r;
}
