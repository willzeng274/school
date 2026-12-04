#!/bin/zsh
# Starts the tutor + notes server on http://127.0.0.1:8763 (run from anywhere).
here="${0:A:h}"; root="${here:h}"
curl -s -o /dev/null --max-time 1 http://127.0.0.1:8763/ && { echo "already running"; exit 0; }
mkdir -p "$root/.data"
cd "$root" && nohup python3 -I tutor/server.py >> .data/server.log 2>&1 < /dev/null &!
echo "tutor: http://127.0.0.1:8763/tutor/tutor.html"
