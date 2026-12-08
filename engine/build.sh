#!/bin/zsh
# Build (and optionally deploy) one course site:  engine/build.sh 203 [deploy]
set -e
c=$1; E="${0:A:h}"; S="$E/../sites/ECE$c"; mkdir -p "$S"
cp "$E"/{post.js,post.css,post-extra.js,pdfview.js,illus.js,ai.js,scratch.js,diagram.js,store.html} "$S/"
cp "$E/content/$c.js" "$S/post-data.js"; cp "$E/content/learn$c.js" "$S/post-learn.js"
for f in "prob:post-problems" "recall/:post-recall"; do src="$E/content/${f%%:*}$c.js"; [ -f "$src" ] && cp "$src" "$S/${f##*:}.js" || true; done
cp "$E/drill/post$c.js" "$S/post-mcq.js" 2>/dev/null || echo "window.MCQ_EXTRA={};" > "$S/post-mcq.js"
cp "$E/drill/pre$c.js" "$S/pre-mcq.js" 2>/dev/null || : > "$S/pre-mcq.js"
cp "$E/pre/pre$c.js" "$S/pre-units.js" 2>/dev/null || : > "$S/pre-units.js"
cp "$E/exam/$c.js" "$S/exam-info.js" 2>/dev/null || : > "$S/exam-info.js"
[ -f "$S/index.html" ] || sed "s#<title>[^<]*</title>#<title>ECE $c</title>#" "$E/post.html" > "$S/index.html"
[ "$2" = deploy ] && (cd "$S" && vercel --prod --yes) || true
