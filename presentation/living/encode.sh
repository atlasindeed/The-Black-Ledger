#!/bin/sh
# Usage: sh encode.sh camera-directory gameplay-directory output-directory
set -eu
mkdir -p "$3"
encode() {
 [ "$(find "$1" -maxdepth 1 -name "$2-*.jpg" | wc -l)" -eq "$3" ]
 ffmpeg -nostdin -loglevel error -y -framerate 30 -i "$1/$2-%04d.jpg" -an -pix_fmt yuv420p -c:v libx264 -preset fast -threads 3 -crf 15 -movflags +faststart "$4/$5.mp4"
}
encode "$1" opening 210 "$3" 01-Blackwater
encode "$1" city 510 "$3" 03-Four-Years
encode "$1" end 120 "$3" 04-Prototype
encode "$2" play 1004 "$3" 02-Sixpence
cd "$3"
printf "file '%s'\n" 01-Blackwater.mp4 02-Sixpence.mp4 03-Four-Years.mp4 04-Prototype.mp4 > clips.txt
ffmpeg -nostdin -loglevel error -y -f concat -i clips.txt -c copy -movflags +faststart The-Black-Ledger.mp4
