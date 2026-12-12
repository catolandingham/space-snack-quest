// Builds leg1-with-games.html: leg1.html plus the six real ship games, each sealed in its own scope so their
// names (TUNING, drawSquatch, ...) can't clash, each registered in window.SHIP_GAMES. The game files are only read.
import fs from "fs";
const root = "/workspace/ship-trip/";
const games = [
  ["tictactoe", "game1-tictactoe/tictactoe.html"],
  ["connect4", "game2-connect4/connect4.html"],
  ["mancala", "game3-mancala/mancala.html"],
  ["checkers", "game4-checkers/checkers.html"],
  ["dots", "game5-dots/dots.html"],
  ["backgammon", "game6-backgammon/backgammon.html"],
];
let leg = fs.readFileSync(root + "leg1/leg1.html", "utf8");
let blocks = `<script>
// Built by build-with-games.mjs from the six game files (unchanged). No game starts by itself here.
window.SHIP_GAMES = window.SHIP_GAMES || {};
window.SHIP_GAME_NO_AUTOSTART = true; window.__noAutoStart = true; window.__SSQ_NO_AUTOSTART = true; window.SSQ_EMBEDDED = true; window.DOTS_NO_AUTOSTART = true;
</script>
`;
for (const [id, file] of games) {
  const html = fs.readFileSync(root + file, "utf8");
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  if (scripts.length !== 1) throw new Error(file + ": expected one script, found " + scripts.length);
  const code = scripts[0].replace(/<\/script/gi, "<\\/script");
  blocks += `<script>
/* ===== ${file} ===== */
(function () {
${code}
;window.SHIP_GAMES[${JSON.stringify(id)}] = startShipGame;
})();
</script>
`;
}
leg = leg.replace('<canvas id="leg"></canvas>\n', '<canvas id="leg"></canvas>\n' + blocks);
leg = leg.replace("<title>Space Snack Quest · Ship trip · Leg 1</title>", "<title>Space Snack Quest · Ship trip · Leg 1 (with games)</title>");
fs.writeFileSync(root + "leg1/leg1-with-games.html", leg);
console.log("wrote leg1-with-games.html", leg.length, "bytes");
