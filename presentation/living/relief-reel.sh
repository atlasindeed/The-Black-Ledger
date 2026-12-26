#!/usr/bin/env bash
# Native review sequence. Hold stills without interpolating any action or frame.
set -euo pipefail
if [[ $# != 5 ]]; then
  echo 'Usage: bash relief-reel.sh WATERFRONT OPENING COUNTER SURVEY NEW_FILE.mp4' >&2
  exit 2
fi
out=$5
clips=$(mktemp -d)
trap 'rm -f "$clips"/*.mp4 "$clips"/list.txt; rmdir "$clips"' EXIT
number=0
shot() {
  local input=$1 length=$2 label=$3
  local source=(-loop 1 -framerate 10 -i "$input")
  if [[ $number == 0 ]]; then source=(-framerate 5 -i "$input"); fi
  ffmpeg -v error -threads 2 "${source[@]}" -an -t "$length" -filter_threads 2 \
    -vf "scale=1024:576:flags=lanczos,fps=10,pad=1024:640:0:0:color=0x102126,drawtext=font='DejaVu Serif':fontsize=22:fontcolor=0xf3dfbc:x=28:y=596:text='$label'" \
    -c:v libx264 -threads 2 -crf 16 -pix_fmt yuv420p "$clips/$number.mp4"
  printf "file '%s.mp4'\n" "$number" >> "$clips/list.txt"
  number=$((number+1))
}
shot "$1/motion-%02d.png" 1.8 "Blackwater     /     Authored waterfront study     ·     Nine native views"
shot "$2/00-000.png" 2.4 "The opening     /     An ordinary life with sixpence"
shot "$2/03-020.png" 2.4 "East Docks     /     The first paid shift"
shot "$2/frontage.png" 2.7 "Night Jar     /     Inspecting the registered frontage costs no time"
shot "$2/15-153.png" 2.7 "Day two     /     On the clock at the tavern"
shot "$2/29-174.png" 2.4 "Market Ward     /     A portion bought on the way home"
shot "$2/33-216.png" 2.4 "Day three     /     After food and eight hours of sleep"
shot "$3/square.png" 2.3 "A separate sixpence start     /     The local counter"
shot "$3/terms.png" 2.8 "Cobb Bakery     /     A quarter-hour to learn the terms"
shot "$3/portrait.png" 2.2 "People here     /     Look around without spending a minute"
shot "$3/purchase.png" 2.4 "One loaf bought     /     Three pence paid"
shot "$3/resale.png" 2.5 "After reopening the save     /     Two pence received for the same loaf"
shot "$4/before/survey.png" 2.1 "Optional development replay     /     Fixed daylight before work"
shot "$4/in-progress/survey.png" 1.7 "Work under way     /     No new shell yet"
shot "$4/complete/survey.png" 2.5 "Completion     /     40 worker-days and 80d paid"
shot "$4/founded/survey.png" 2.3 "Later occupancy     /     The same shell remains"
ffmpeg -n -v error -f concat -safe 0 -i "$clips/list.txt" -c copy -movflags +faststart "$out"
