#!/bin/zsh
# usage: build-post.sh 224 [deploy]
set -e
c=$1; E="$(dirname $0)/post-engine"; S="$(dirname $0)/ECE$c/site"
cp "$E/post.js" "$E/post.css" "$E/post-extra.js" "$E/pdfview.js" "$E/illus.js" "$E/ai.js" "$E/scratch.js" "$E/diagram.js" "$S/"
[ -f "$E/prob$c.js" ] && cp "$E/prob$c.js" "$S/post-problems.js"
[ -f "$E/recall/$c.js" ] && cp "$E/recall/$c.js" "$S/post-recall.js"
if [ -f "$E/drill/post$c.js" ]; then cp "$E/drill/post$c.js" "$S/post-mcq.js"; else echo "window.MCQ_EXTRA={};" > "$S/post-mcq.js"; fi
if [ -f "$E/drill/pre$c.js" ]; then cp "$E/drill/pre$c.js" "$S/pre-mcq.js"; else echo "" > "$S/pre-mcq.js"; fi
if [ -f "$E/pre/pre$c.js" ]; then cp "$E/pre/pre$c.js" "$S/pre-units.js"; else echo "" > "$S/pre-units.js"; fi
if [ -f "$E/$c.js" ]; then cp "$E/$c.js" "$S/post-data.js"; fi
if [ -f "$E/learn$c.js" ]; then cp "$E/learn$c.js" "$S/post-learn.js"; fi
if [ -f "$E/exam/$c.js" ]; then cp "$E/exam/$c.js" "$S/exam-info.js"; else echo "" > "$S/exam-info.js"; fi
cd "$S"
if [ -f post.html ]; then
  [ -f review.html ] || mv index.html review.html
  mv post.html index.html
  sed -i '' 's#href="/post"#href="/"#g; s#>Post<#>Learn<#g' review.html
  for f in *.html; do [ "$f" = index.html ] || [ "$f" = review.html ] || sed -i '' 's#href="/"#href="/review"#g' "$f"; done
  sed -i '' 's#href="/"#href="/review"#g' review.html
  sed -i '' 's#href="/review" style#href="/" style#' review.html
  echo '{"cleanUrls":true,"redirects":[{"source":"/post","destination":"/"}]}' > vercel.json
fi
grep -q pdfview.js index.html || sed -i '' 's#<script defer src="post-extra.js"></script>#<script defer src="post-extra.js"></script>\n<script defer src="pdfview.js"></script>#' index.html
grep -q post-extra.js index.html || sed -i '' 's#<script defer src="post-learn.js"></script>#<script defer src="post-learn.js"></script>\n<script defer src="post-problems.js"></script>\n<script defer src="post-extra.js"></script>#' index.html
grep -q scratch.js index.html || sed -i '' 's#<script defer src="post.js"></script>#<script defer src="scratch.js"></script>\n<script defer src="post.js"></script>#' index.html
grep -q illus.js index.html || sed -i '' 's#<script defer src="post.js"></script>#<script defer src="illus.js"></script>\n<script defer src="post.js"></script>#' index.html
grep -q post-mcq.js index.html || sed -i '' 's#<script defer src="post-extra.js"></script>#<script defer src="post-mcq.js"></script>\n<script defer src="pre-mcq.js"></script>\n<script defer src="post-extra.js"></script>#' index.html
grep -q pre-units.js index.html || sed -i '' 's#<script defer src="pre-mcq.js"></script>#<script defer src="pre-mcq.js"></script>\n<script defer src="pre-units.js"></script>#' index.html
grep -q exam-info.js index.html || sed -i '' 's#<script defer src="post-extra.js"></script>#<script defer src="exam-info.js"></script>\n<script defer src="post-extra.js"></script>#' index.html
grep -q post-recall.js index.html || sed -i '' 's#<script defer src="post-extra.js"></script>#<script defer src="post-recall.js"></script>\n<script defer src="post-extra.js"></script>#' index.html
grep -q diagram.js index.html || sed -i '' 's#</body>#<script defer src="diagram.js"></script>\n</body>#' index.html
grep -q "ai.js" index.html || sed -i '' 's#</body>#<script defer src="ai.js"></script>\n</body>#' index.html
[ -f post-problems.js ] || echo "" > post-problems.js
[ "$2" = deploy ] && "$(dirname $0)/build-study.sh" deploy
true
