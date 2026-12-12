/**
 * The secret handshake, any time (version 2; Brian, 2026-12-12: "if someone gets all of them then it becomes a mini game that
 * can be played anytime (would require multiple play through on same device)"; his handoff of 2026-12-08: once all 12 moves are
 * collected a "Forever" play option unlocks, and "once someone has unlocked Forever, they can open it at any time from the top
 * menu").
 *
 *   - On the title screen, once allHandshakesFound() (handshake-goodbye.js) is true on this device, one extra button is drawn
 *     under the walking Squatch's right-hand side, mirroring the Credits button on the left. Until then nothing is drawn and a
 *     tap there does nothing, so nothing hints at it. Its label is PROPOSED words (Brian has not said yes to them).
 *   - A tap on it opens Grok's page (side-games/handshake.html) full screen with no ?embed, so it is the stand-alone page with
 *     its own menu: the 12 moves and Forever (its "Next morning" button is hidden). The page is not changed. The iframe leaves a strip along the bottom
 *     for a plain ✕ (the same close mark as the morning handshake), so nothing of the page's own menu or answers is covered.
 *     The ✕ closes the page and the title screen is as it was.
 *   - The older program draws the title and asks here through window.SSQ.credits (bridge.js), after its Credits button, with
 *     the same game positions (960 x 640) and the same tap rule.
 */
import { HANDSHAKE_PAGE, allHandshakesFound, handshakeKeyFrom } from "./handshake-goodbye.js";
import { menuScreen } from "./menu-screen.js";
import { fullScreenOpen } from "./fullscreen.js";

const INK = "#1e2430";
/** PROPOSED words: Brian has not said yes to this label yet (PR body, "PROPOSED words"). */
export const HANDSHAKE_ANYTIME_LABEL = "Secret Handshake";
/** The button on the title screen (game positions, 960 x 640): right of the walking Squatch and Mops, clear of the chapters (y 466 up) and Jupiter. */
export const HANDSHAKE_BUTTON = Object.freeze({ x: 736, y: 388, w: 200, h: 44 });
/** The strip under the page for the ✕ (CSS px, plus the phone's bottom safe area). */
const STRIP = 56;
/** A finger's margin round the button for a tap (game positions): the title is drawn small on an upright phone (the button is about 17 px tall there, like Credits). It stays clear of the chapter cards (y 466 up). */
export const TAP_MARGIN = 14;
const FRAME_ID = "ssq-handshake-anytime";

export function createHandshakeAnytime(bridge) {
  let frame = null,
    closeBtn = null,
    bar = null;
  const log = [];
  const ready = () => {
    const e = bridge.engine();
    e && e.ssqKey && handshakeKeyFrom(e.ssqKey);
    return allHandshakesFound();
  };

  function close() {
    if (!frame) return;
    frame.remove();
    closeBtn && closeBtn.remove();
    bar && bar.remove();
    frame = closeBtn = bar = null;
    menuScreen("handshake-anytime", false);
    log.push("close");
  }
  function open() {
    if (frame) return;
    menuScreen("handshake-anytime", true);
    const f = document.createElement("iframe");
    f.id = FRAME_ID;
    f.title = "secret handshake";
    f.src = HANDSHAKE_PAGE;
    // Brian, 2026-12-12: "Hide next morning". The page's own "Next morning" button is for its test menu; here it is hidden
    // from outside, so the page itself is not changed.
    f.addEventListener("load", () => {
      try { const m = f.contentDocument.getElementById("morning"); if (m) m.style.display = "none"; } catch {}
    });
    f.allow = "autoplay";
    f.style.cssText = `position:fixed;left:0;top:0;width:100%;height:calc(100% - ${STRIP}px - env(safe-area-inset-bottom,0px));border:0;z-index:2147483002;background:#2b2b2b`;
    const b = document.createElement("button");
    b.textContent = "✕";
    b.setAttribute("aria-label", "close");
    b.style.cssText = `position:fixed;left:50%;bottom:calc(6px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);width:44px;height:44px;border:0;border-radius:22px;background:rgba(27,33,45,.55);color:#fff;font:700 22px system-ui,sans-serif;z-index:2147483003`;
    b.addEventListener("click", close);
    // the strip behind the ✕ (the page's own dark)
    bar = document.createElement("div");
    bar.style.cssText = `position:fixed;left:0;right:0;bottom:0;height:calc(${STRIP}px + env(safe-area-inset-bottom,0px));background:#2b2b2b;z-index:2147483001`;
    frame = f;
    closeBtn = b;
    document.body.append(bar, f, b);
    log.push("open");
  }

  return {
    /** Draws the button on the title screen, only when every handshake is found on this device. */
    draw(ctx) {
      if (!ready()) return;
      const b = HANDSHAKE_BUTTON;
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(b.x, b.y, b.w, b.h, b.h / 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.font = "800 20px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = INK;
      ctx.fillText(HANDSHAKE_ANYTIME_LABEL, b.x + b.w / 2, b.y + b.h / 2 + 1);
      ctx.restore();
    },
    /** A tap on the title screen: true when it hit the button (and opened the page). */
    tap(x, y) {
      const b = HANDSHAKE_BUTTON;
      const m = TAP_MARGIN;
      if (frame || fullScreenOpen() || x < b.x - m || x > b.x + b.w + m || y < b.y - m || y > b.y + b.h + m || !ready()) return false;
      open();
      return true;
    },
    close,
    /** Tests: the page now open, or null; what happened. */
    frame: () => frame,
    log: () => log.slice(),
  };
}
