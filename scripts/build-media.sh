#!/usr/bin/env bash
# Builds the web media in public/media from the original phone footage.
#
# Usage: scripts/build-media.sh [path/to/SchuweLichtenMedia] [path/to/dmx-controller]
#
# Every clip is cut and cropped so that no face is recognizable:
# only empty rooms, beams above the crowd, and backlit silhouettes seen from behind.
# Re-run after changing a cut; outputs are overwritten.
set -euo pipefail

SRC="${1:-$HOME/Videos/SchuweLichtenMedia}"
DMX="${2:-$HOME/projects/dmx-controller}"
OUT="$(cd "$(dirname "$0")/.." && pwd)/public/media"
FFMPEG="${FFMPEG:-ffmpeg}"
mkdir -p "$OUT"

# H.264 for universal playback, no audio, small enough to autoplay.
X264=(-an -c:v libx264 -preset slow -profile:v high -pix_fmt yuv420p -movflags +faststart -r 30)

clip() { # name input start duration filter crf
  local name="$1" in="$2" ss="$3" t="$4" vf="$5" crf="${6:-25}"
  "$FFMPEG" -v error -y -ss "$ss" -t "$t" -i "$SRC/$in" -vf "$vf" "${X264[@]}" -crf "$crf" "$OUT/$name.mp4"
  # Poster: a frame one second in, as WebP.
  "$FFMPEG" -v error -y -ss "$ss" -i "$SRC/$in" -ss 1 -frames:v 1 -vf "$vf" -c:v libwebp -quality 78 "$OUT/$name.webp"
  echo "clip  $name"
}

still() { # name input filter
  local name="$1" in="$2" vf="$3"
  "$FFMPEG" -v error -y -i "$SRC/$in" -vf "$vf" -q:v 3 "$OUT/$name.jpg"
  "$FFMPEG" -v error -y -i "$SRC/$in" -vf "$vf" -c:v libwebp -quality 80 "$OUT/$name.webp"
  echo "still $name"
}

# Hero: near-empty room (its JPEG poster doubles as the share image in index.html), moving-head beams in haze (landscape 16:9). Two bright stretches
# (2.0-4.9 s and 7.0-12.2 s) joined, so the loop never goes dark.
(
  "$FFMPEG" -v error -y -ss 2 -t 2.9 -i "$SRC/20261017_231017.mp4" -ss 7 -t 5.2 -i "$SRC/20261017_231017.mp4" \
    -filter_complex "[0:v]scale=1280:-2,fps=30,setsar=1[a];[1:v]scale=1280:-2,fps=30,setsar=1[b];[a][b]concat=n=2:v=1:a=0[v]" \
    -map "[v]" "${X264[@]}" -crf 25 "$OUT/beams-room.mp4"
  "$FFMPEG" -v error -y -ss 1 -i "$OUT/beams-room.mp4" -frames:v 1 -q:v 4 "$OUT/beams-room.jpg"
  "$FFMPEG" -v error -y -i "$OUT/beams-room.jpg" -c:v libwebp -quality 78 "$OUT/beams-room.webp"
  echo "clip  beams-room"
) &
# Backlit silhouettes from behind (portrait 9:16).
clip silhouettes     20261018_043435.mp4 0    12   "scale=720:-2"                                    25 &
# Dance floor in backlight, figures only (portrait 9:16).
clip dancefloor      20261018_043835.mp4 16.5 6.5  "scale=720:-2"                                    25 &
# Green laser fan under the balloons; cropped above the heads (wide 8:3).
clip green-laser     20261018_022325.mp4 18   11   "crop=1920:720:0:0,scale=1280:-2"                 25 &
wait

# The strobe clip (strobe.mp4) needs faces blurred: see scripts/strobe/README.md.

# One of the small lasers (green fan), and the controller box.
still laser-fan        20261011_010215.jpg "scale=1600:-2" &
still controller-top   IMG-20261113-WA0041.jpg "crop=iw:iw*1.15:0:ih*0.22,scale=900:-2" &
still controller-xlr   IMG-20261113-WA0040.jpg "crop=iw:iw*0.9:0:ih*0.25,scale=900:-2" &
wait

# The controller's preset page, from the dmx-controller repository.
"$FFMPEG" -v error -y -i "$DMX/docs/images/presets.png" -c:v libwebp -quality 85 "$OUT/controller-presets.webp"
echo "still controller-presets"

ls -la "$OUT"
