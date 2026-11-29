/**
 * The only words the Continue screen shows. Brian approved both (option 3).
 * Source: Brian 2026-11-28, Snack Quest Chat, his pick 3 (Continue with a scene list).
 */
export const CONTINUE_SOURCE = "Brian 2026-11-28, Snack Quest Chat, his pick 3 (Continue with a scene list)";

const WORDS = Object.freeze({
  continue: "Continue",
  startOver: "Start over",
});

export function continueWord(id) {
  return WORDS[id] || "";
}
