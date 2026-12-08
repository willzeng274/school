#!/bin/zsh
# Assemble every course site under one origin (study.wzeng.dev/203/ ...) and optionally deploy.
# usage: build-study.sh [deploy]
set -e
H="$(cd "$(dirname $0)" && pwd)"; OUT="$H/study-site"
mkdir -p "$OUT"; find "$OUT" -mindepth 1 -maxdepth 1 ! -name .vercel -exec rm -rf {} +
for c in 203 207 208 224 252; do
  S="$H/ECE$c/site"; D="$OUT/ece$c"; mkdir -p "$D"
  rsync -a --exclude .vercel --exclude vercel.json --exclude store.html --exclude .gitignore "$S/" "$D/"
  # absolute in-site links -> this course's folder
  for f in "$D"/*.html "$D"/*.js; do
    sed -i '' -E "s#(href=[\"'])/(\"|')#\1/ece$c/\2#g; s#(href=[\"'])/(review|recall|watch|sheet|practice|patterns|post|copy|learn|drill|memo|impulse|quick5)([\"'?#])#\1/ece$c/\2\3#g; s#([\"'])/(review|recall|watch|sheet|practice)([\"'])#\1/ece$c/\2\3#g" "$f"
  done
  # the one-time migration runs first on every course page
  for f in "$D"/*.html; do grep -q "/migrate.js" "$f" || sed -i '' 's#<head>#<head>\n<script src="/migrate.js"></script>\n<script src="/sync.js"></script>\n<script src="/ai-check.js"></script>#' "$f"; done
done
cp "$H/post-engine/study/index.html" "$H/post-engine/study/migrate.js" "$H/post-engine/study/sync.js" "$H/post-engine/study/ai-check.js" "$OUT/"
cp "$H/post-engine/study/middleware.js" "$OUT/"
python3 "$H/host-files.py"
cat > "$OUT/vercel.json" <<'J'
{"cleanUrls":true,"headers":[{"source":"/f/(.*)","headers":[{"key":"Cache-Control","value":"private, max-age=86400"},{"key":"X-Robots-Tag","value":"noindex"}]}],"redirects":[
 {"source":"/(ece203|ece207|ece208|ece224|ece252)","destination":"/$1/","permanent":false},
 {"source":"/(203|207|208|224|252)/:rest*","destination":"/ece$1/:rest*","permanent":false},
 {"source":"/(ece203|ece207|ece208|ece224|ece252)/post","destination":"/$1/","permanent":false},
 {"source":"/ece252/patterns","destination":"/ece252/","permanent":false}
]}
J
[ "$1" = deploy ] && (cd "$OUT" && vercel --prod --yes >/dev/null 2>&1 && echo "deployed study")
true
