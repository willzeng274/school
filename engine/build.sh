#!/bin/zsh
# Build (and optionally deploy) one course site:  engine/build.sh 203 [deploy]
# engine/content/<c>.js       -> sites/ECE<c>/post-data.js     (units, Grind MCQs)
# engine/content/learn<c>.js  -> sites/ECE<c>/post-learn.js    (step-by-step lessons)
# engine/content/prob<c>.js   -> sites/ECE<c>/post-problems.js (paper problems, Recall prompts, reading)
set -e
c=$1; E="${0:A:h}"; S="$E/../sites/ECE$c"
mkdir -p "$S"
cp "$E/post.js" "$E/post-extra.js" "$E/pdfview.js" "$E/illus.js" "$E/ai.js" "$E/store.html" "$S/"
cp "$E/post.css" "$S/post.css"
[ -f "$E/content/$c.js" ] && cp "$E/content/$c.js" "$S/post-data.js"
[ -f "$E/content/learn$c.js" ] && cp "$E/content/learn$c.js" "$S/post-learn.js"
[ -f "$E/content/prob$c.js" ] && cp "$E/content/prob$c.js" "$S/post-problems.js" || true
[ -f "$S/index.html" ] || sed "s#<title>[^<]*</title>#<title>ECE $c</title>#" "$E/post.html" > "$S/index.html"
node "$E/check.js" "$E/content/$c.js" 2>/dev/null || true
[ "$2" = deploy ] && (cd "$S" && vercel --prod --yes) || true
