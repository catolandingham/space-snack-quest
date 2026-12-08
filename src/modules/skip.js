/**
 * SKIP (Brian, 2026-11-29: "During morning sing along, maybe we have a skip button come up 3 seconds in? Should this be the
 * case for all other long cutaways?" He picked B: skip always at 3 s, the first viewing too; this replaces K15, "the player
 * can skip only cutscenes they've already seen").
 *
 * A "stretch" is a long run of the story where the player waits instead of acting (today only the sing-along: Brian removed
 * the walk-and-dunk one after a clip, 2026-11-29). A beat registers each one here with
 *   id     the stretch's name (tests)
 *   label  the button's words, "SKIP · thing" (docs/CH1-LINES-FOR-BRIAN.md; "SKIP · song" approved by Brian 2026-11-29)
 *   key()  a text that names this one run of it while it is on, or null while it is not (so a second run is a new run)
 *   jump() puts the game where playing the stretch out would have ended
 * The button is page text in the HUD (not drawn in the canvas), a 44 px target in the top-right zone, white like the
 * HUD's other buttons (yellow means only "go here and act"). It shows 3 seconds after a run starts, on a cutaway picture as
 * well (the HUD's other boxes hide there; this one and the sound button stay). A tap on it jumps; a ↺ restart or a chapter
 * reset ends the run (the key goes away with the game state) or starts its 3 seconds again (the same run, put back).
 * Nothing here is game state: a run that no longer exists in the game state ends here with it (CLAUDE.md "Code").
 */
export const SKIP = Object.freeze({
  after: 3, // seconds into a run before the button comes up
  target: 44, // the touch target, CSS px
});

/** The button's look; the spacesuit feel page's opening uses the same one. */
export const SKIP_BUTTON_CSS = `position:absolute;display:none;height:${SKIP.target}px;min-width:${SKIP.target}px;box-sizing:border-box;padding:0 14px;background:#fff;color:#1e2430;border:2px solid #1e2430;border-radius:14px;font-size:14px;font-weight:800;white-space:nowrap;text-align:center`;

/** Leaves out the steps `f` names: from the queue, and the one up now if it is one (through the bridge's get and set). */
export function dropSteps(e, f) {
  e.set("q", e.get("q").filter((it) => !f(it)));
  const c = e.get("cur");
  c && f(c) && e.set("cur", null);
}

export function createSkip(getEngine) {
  const stretches = [];
  let run = null, // { id, key, el, label, jump } the run that is on now
    done = "", // the key of the run just skipped: it never shows the button again
    btn = null,
    firedHold = null;

  const find = () => {
    for (const s of stretches) {
      const key = s.key();
      if (key) return { s, key: s.id + "|" + key };
    }
    return null;
  };
  /** The button's mounting place: the phone's bar, or the HUD over the picture. */
  function host() {
    const bar = document.getElementById("ss-hudbar");
    const phone = !!bar && getComputedStyle(bar).display !== "none";
    return { el: phone ? bar : document.getElementById("ss-hud"), phone };
  }
  function make() {
    const b = document.createElement("button");
    b.id = "ss-skip";
    b.type = "button";
    b.style.cssText = SKIP_BUTTON_CSS;
    const press = (ev) => (ev.preventDefault(), ev.stopPropagation(), api.press());
    b.addEventListener("pointerdown", press);
    // (a keyboard Enter or Space on the focused button arrives as a click with no pointer: detail 0)
    b.addEventListener("click", (ev) => (ev.stopPropagation(), ev.detail === 0 && api.press()));
    return b;
  }
  /** Shows or hides the button, and keeps it clear of the faces on its right. */
  function draw(on) {
    const h = host();
    if (!on || !h.el) return void (btn && btn.style.display !== "none" && (btn.style.display = "none"));
    if (!btn || !btn.isConnected) btn = make();
    btn.parentElement !== h.el && h.el.appendChild(btn);
    const faces = document.getElementById("ss-faces"),
      fw = faces && getComputedStyle(faces).display !== "none" ? faces.getBoundingClientRect().width : 0;
    btn.style.top = h.phone ? "0px" : "6px";
    btn.style.right = (fw ? fw + 14 : 6) + "px";
    btn.style.display = "block";
    btn.textContent !== run.label && (btn.textContent = run.label);
    btn.setAttribute("aria-label", run.label.replace(" · ", " the "));
  }
  const visible = () => {
    if (!run || run.key === done) return false;
    const now = find(); // (the run must still be on: a frame can change the game state after the tick)
    if (!now || now.key !== run.key) return false;
    const e = getEngine(),
      c = e && e.get("cur");
    return run.el >= SKIP.after && !(c && (c.k === "card" || c.k === "fb"));
  };

  const api = {
    /** A beat registers a stretch (see the top of this file). */
    register(s) {
      stretches.push(s);
    },
    /** Every frame (the older program's frame update, with the seconds that passed). */
    tick(dt) {
      const f = getEngine() && find();
      if (!f) ((run = null), (done = ""));
      else if (!run || run.key !== f.key) run = { id: f.s.id, key: f.key, el: 0, label: f.s.label, jump: f.s.jump };
      else run.el += dt || 0;
      draw(visible());
    },
    /** The ↺ hold's record, every frame (restart-ring.js's caller): a restart that has fired starts the run's 3 seconds again. */
    hold(h) {
      if (h && h.fired && h !== firedHold) {
        firedHold = h;
        done = ""; // (a restart can bring back the very run just skipped: it gets its button again)
        run && (run.el = 0);
        draw(false);
      }
    },
    /** A tap on the button: jump to where the stretch ends, and hide it. */
    press() {
      if (!visible()) return false;
      const r = run;
      done = r.key;
      draw(false);
      r.jump();
      return true;
    },
    /** Tests: the run that is on and the button. */
    state() {
      return { id: run ? run.id : "", label: run ? run.label : "", el: run ? +run.el.toFixed(3) : 0, shown: visible(), done: done !== "" };
    },
  };
  return api;
}
