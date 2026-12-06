/**
 * Hit Balloon at the party (P6; Brian 2026-12-06: TALK · robot starts it). The game is the standalone page
 * hit-balloon.html (PR #170, on main); the party shows it full screen in a frame above the game and waits for it
 * to say it is over. The page's own intro is skipped here (`cut=0`): the robot has just said the approved invite
 * line at the party ("robot-invite" in party-lines.js). When the player presses NEXT at the end, the page posts
 * `{ ssqHitBalloon: { won, score } }` to the game, the frame goes away and the party takes over (a win or a loss
 * counts, party-game-starts.js). Registered on the hook in party-game-starts.js.
 */
import { registerHitBalloon } from "./party-game-starts.js";

export const BALLOON_PAGE = "hit-balloon.html?cut=0&embed=1";

/** Shows the frame; `onEnd("win" | "loss")` runs once, when the page says it is over. Returns a function that takes the frame away. */
export function mountHitBalloon(doc, win, onEnd) {
  const frame = doc.createElement("iframe");
  frame.id = "ssq-hit-balloon";
  frame.src = BALLOON_PAGE;
  frame.setAttribute("title", "Hit Balloon");
  frame.style.cssText = "position:fixed;left:0;top:0;width:100%;height:100%;border:0;background:#e2e5ed;z-index:2147483000";
  let over = false;
  const leave = () => {
    win.removeEventListener("message", heard);
    frame.remove();
  };
  function heard(ev) {
    const d = ev && ev.data && ev.data.ssqHitBalloon;
    if (over || !d || ev.source !== frame.contentWindow) return;
    over = true;
    leave();
    onEnd(d.won ? "win" : "loss");
  }
  win.addEventListener("message", heard);
  doc.body.appendChild(frame);
  return leave;
}

export function installPartyBalloon(doc = document, win = window) {
  registerHitBalloon({ start: (onEnd) => void mountHitBalloon(doc, win, onEnd) });
}
