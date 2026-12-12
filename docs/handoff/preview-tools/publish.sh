#!/usr/bin/env bash
# Stage one Space Snack Quest PR branch as a tap-to-play preview folder.
# Usage:  ./publish.sh <pr-number> <branch> "<button caption>" "<what to add to the address>"
#   e.g.  ./publish.sh 231 cursor/ch2-kitchen-40b0 "Kitchen" "?ch=2"
# Then deploy (the deploy command carries a short-lived upload link, so get a fresh one each time):
#   CallDynamicTool user-Netlify / netlify-deploy-services-updater
#     {"selectSchema":{"operation":"deploy-site","params":{"siteId":"8f44d22a-a221-4698-8b7a-db82affe0bdc"}}}
#   and run the npx @netlify/mcp command it returns from INSIDE /workspace/ch2-previews/site.
# Then check:  node /workspace/ch2-previews/check.mjs   (screenshots go to /workspace/ch2-previews/shots/)
# Site: https://squatch-ch2-previews.netlify.app/   (no password). Read-only on GitHub: this only clones.
set -euo pipefail
PR="$1"; BRANCH="$2"; CAPTION="${3:-PR $1}"; QUERY="${4:-?ch=2}"
ROOT=/workspace/ch2-previews; SITE="$ROOT/site"; SRC="$ROOT/$PR"
REPO=https://github.com/catolandingham/space-snack-quest
rm -rf "$SRC"
git clone -q --depth 1 -b "$BRANCH" "$REPO" "$SRC"
cd "$SRC"
cp index.html /tmp/ssq-committed-$PR.html
npm ci --silent --ignore-scripts >/dev/null 2>&1
npm run -s build >/dev/null
if cmp -s index.html /tmp/ssq-committed-$PR.html; then echo "PR $PR: committed index.html is current"; else echo "PR $PR: index.html rebuilt (committed copy was stale)"; fi
SHA=$(git rev-parse --short HEAD)
# Copy the game and everything it loads at run time (pieces/, ship/, sounds/, music/, docs/approved-art, ...).
rm -rf "$SITE/pr$PR"; mkdir -p "$SITE/pr$PR"
tar -C "$SRC" --exclude=./.git --exclude=./node_modules --exclude=./tests --exclude=./tools \
  --exclude=./package.json --exclude=./package-lock.json -cf - . | tar -C "$SITE/pr$PR" -xf -
# Site copy only (same idea as the pieces site): Netlify's free-plan badge (192x64 px, bottom-right) can't be turned off,
# so the game and every full-screen piece/leg frame stop 64 px above the bottom, and that strip links back to the list.
python3 - "$SITE/pr$PR/index.html" <<'PY'
import sys
f = sys.argv[1]; s = open(f, encoding="utf-8").read()
css = ("<style>/* preview-site copy only: room for Netlify's badge */\n"
  "  body{padding-bottom:calc(64px + env(safe-area-inset-bottom));box-sizing:border-box}\n"
  "  body>iframe:not([id^=nl-]){height:calc(100vh - 64px - env(safe-area-inset-bottom)) !important;height:calc(100dvh - 64px - env(safe-area-inset-bottom)) !important;bottom:auto !important}\n"
  "  #ssq-strip{position:fixed;left:0;right:0;bottom:0;height:calc(64px + env(safe-area-inset-bottom));background:#1e2430;border-top:1px solid #2e3648;z-index:2147483007}\n"
  "  #ssq-back{position:absolute;left:10px;top:10px;height:44px;padding:0 18px;display:flex;align-items:center;border-radius:999px;background:#fff;color:#1e2430;font:800 15px system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;text-decoration:none}\n"
  "</style>\n</head>")
strip = ('<div id="ssq-strip"><a id="ssq-back" href="../">&#9664; ALL PREVIEWS</a></div>\n'
  # Pieces and legs open in same-site frames, and Netlify adds its badge inside each frame too, over the piece's own
  # bottom-right buttons. The page's own badge stays visible in the strip; only the duplicate inside a frame is hidden.
  '<script>/* preview-site copy only */(function(){function fix(f){try{var d=f.contentDocument;if(!d||d.getElementById("ssq-nobadge"))return;'
  'var st=d.createElement("style");st.id="ssq-nobadge";st.textContent="#nl-badge-frame{display:none!important}";(d.head||d.documentElement).appendChild(st);}catch(e){}}'
  'function hook(f){if(f.id&&f.id.indexOf("nl-")===0)return;f.addEventListener("load",function(){fix(f)});fix(f);}'
  'new MutationObserver(function(m){m.forEach(function(r){r.addedNodes.forEach(function(n){if(n.tagName==="IFRAME")hook(n)})})}).observe(document.body,{childList:true});})();</script>\n</body>')
for old, new in (("</head>", css), ("</body>", strip)):
    assert s.count(old) == 1, f"{f}: expected one {old}, found {s.count(old)}"
    s = s.replace(old, new)
open(f, "w", encoding="utf-8").write(s)
PY
# Remember the caption for the list page.
touch "$SITE/.labels"; grep -v "^$PR|" "$SITE/.labels" > "$SITE/.labels.tmp" || true
echo "$PR|$CAPTION|$QUERY|$BRANCH|$SHA" >> "$SITE/.labels.tmp"; sort -n "$SITE/.labels.tmp" > "$SITE/.labels"; rm "$SITE/.labels.tmp"
# netlify.toml: publish as is, keep out of search engines.
cat > "$SITE/netlify.toml" <<'T'
[build]
  publish = "."
[[headers]]
  for = "/*"
  [headers.values]
    X-Robots-Tag = "noindex, nofollow"
T
# List page.
{
cat <<'H'
<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>Space Snack Quest · Chapter 2 previews</title>
<style>
body{margin:0;background:#1e2430;color:#f3f1ea;font:18px/1.4 system-ui,-apple-system,sans-serif;padding:20px 16px 96px}
h1{font-size:24px;margin:0 0 6px}p{font-size:16px;color:#c9cdd6;margin:0 0 18px}
a.btn{display:block;min-height:64px;box-sizing:border-box;margin:0 0 14px;padding:14px 18px;border-radius:14px;
background:#2bc48a;color:#10261c;text-decoration:none;font-size:20px;font-weight:700}
a.btn small{display:block;font-size:16px;font-weight:500;color:#173a2b}
</style></head><body>
<h1>Chapter 2 previews</h1>
<p>Each button opens one draft PR's version of the game. Each one includes all the steps before it, so the bottom button is the newest.</p>
H
while IFS='|' read -r n cap q br sha; do
  [ -n "$n" ] || continue
  echo "<a class=\"btn\" href=\"pr$n/$q\">PR #$n · $cap<small>pr$n/$q · $sha</small></a>"
done < "$SITE/.labels"
echo "</body></html>"
} > "$SITE/index.html"
echo "Staged $SITE/pr$PR (branch $BRANCH @ $SHA)"
