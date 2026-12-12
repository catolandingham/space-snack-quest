// Builds leg3-with-games.html: leg3.html plus every ship game file that exists right now, each sealed in its own scope so their
// names (TUNING, drawSquatch, ...) can't clash, each registered in window.SHIP_GAMES. The game files are only read, never changed.
// A game whose file isn't there yet is left out, and its shelf slot shows the stub (its name and a DONE button) until it lands.
// Re-run any time:  node /workspace/ship-trip/leg3/build-with-games.mjs
import fs from "fs";
const root = "/workspace/ship-trip/";
const games = [ // [id, the places its file may be] (first one found wins). Leg 3 adds games 10 to 12.
  ["yacht", ["game12-yacht/yacht.html"]],
  ["morris", ["game11-morris/morris.html"]],
  ["reversi", ["game10-reversi/reversi.html"]],
  ["crazyeights", ["game8-crazyeights/crazyeights.html", "game9-crazyeights/crazyeights.html"]],
  ["codebreaker", ["game8-codebreaker/codebreaker.html"]],
  ["hidesnacks", ["game7-hidesnacks/hidesnacks.html"]],
  ["tictactoe", ["game1-tictactoe/tictactoe.html"]],
  ["connect4", ["game2-connect4/connect4.html"]],
  ["mancala", ["game3-mancala/mancala.html"]],
  ["checkers", ["game4-checkers/checkers.html"]],
  ["dots", ["game5-dots/dots.html"]],
  ["backgammon", ["game6-backgammon/backgammon.html"]],
];
const FLAGS = ["SHIP_GAME_NO_AUTOSTART", "__noAutoStart", "__SSQ_NO_AUTOSTART", "SSQ_EMBEDDED", "DOTS_NO_AUTOSTART"];
let leg = fs.readFileSync(root + "leg3/leg3.html", "utf8");
let blocks = `<script>
// Built by leg3/build-with-games.mjs from the ship game files (unchanged). No game starts by itself here.
window.SHIP_GAMES = window.SHIP_GAMES || {};
${FLAGS.map((f) => "window." + f + " = true;").join(" ")}
</script>
`;
const report = [];
for (const [id, files] of games) {
  const file = files.find((f) => fs.existsSync(root + f));
  if (!file) { report.push(`${id}: not there yet, the stub stands in (looked for ${files.join(" or ")})`); continue; }
  const html = fs.readFileSync(root + file, "utf8");
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  if (scripts.length !== 1) { report.push(`${id}: SKIPPED, ${file} has ${scripts.length} script blocks (expected one); the stub stands in`); continue; }
  if (!/function\s+startShipGame\b|startShipGame\s*=/.test(scripts[0])) { report.push(`${id}: SKIPPED, ${file} has no startShipGame; the stub stands in`); continue; }
  const guarded = FLAGS.some((f) => scripts[0].includes(f));
  const code = scripts[0].replace(/<\/script/gi, "<\\/script");
  blocks += `<script>
/* ===== ${file} ===== */
(function () {
${code}
;window.SHIP_GAMES[${JSON.stringify(id)}] = startShipGame;
})();
</script>
`;
  report.push(`${id}: built in from ${file}${guarded ? "" : " (WARNING: no known no-autostart switch found in it; check it doesn't start by itself)"}`);
}
if (!leg.includes('<canvas id="leg"></canvas>\n')) throw new Error("leg3.html: canvas line not found");
leg = leg.replace('<canvas id="leg"></canvas>\n', '<canvas id="leg"></canvas>\n' + blocks);
leg = leg.replace("<title>Space Snack Quest · Ship trip · Leg 3</title>", "<title>Space Snack Quest · Ship trip · Leg 3 (with games)</title>");
fs.writeFileSync(root + "leg3/leg3-with-games.html", leg);
console.log(report.join("\n"));
console.log("wrote leg3-with-games.html", leg.length, "bytes");
