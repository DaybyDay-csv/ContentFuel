#!/bin/bash
# cf-transcode.sh v2 — normaliza TODA toma no-mp4 (webm del Estudio, .MOV HEVC/H264)
# a MP4 H.264/AAC y reemplaza la original. Idempotente por take_id.
set -u
BASE="https://contentfuel.daybydayconsulting.com"
KEYFILE="/srv/daybyday/secrets/contentflow-n8n-key"
WORK="/srv/daybyday/know-how/contentflow"
STATE="$WORK/transcoded.txt"
mkdir -p "$WORK"
[ -f "$KEYFILE" ] || { echo "sin keyfile"; exit 0; }
KEY=$(cat "$KEYFILE")

Q=$(curl -s --max-time 30 -H "X-API-KEY: $KEY" "$BASE/api/hooks/transcode-queue")
[ -z "$Q" ] && exit 0

LIST=$(printf '%s' "$Q" | python3 -c '
import json, sys
try:
    q = json.load(sys.stdin).get("takes", [])
except Exception:
    q = []
for x in q:
    print(x["take_id"], x["piece_id"], x["download_url"], sep="|")
')
[ -z "$LIST" ] && exit 0

while IFS='|' read -r TAKE PIECE URL; do
  [ -z "$TAKE" ] && continue
  grep -q "^${TAKE}|" "$STATE" 2>/dev/null && continue
  IN="$WORK/in-$TAKE.src"
  OUT="$WORK/out-$TAKE.mp4"
  echo "[$(date '+%F %T')] transcodificando toma $TAKE (pieza $PIECE)"
  curl -s --max-time 900 -o "$IN" "$URL" || { echo "descarga falló"; continue; }
  ffmpeg -y -loglevel error -i "$IN" -c:v libx264 -preset fast -crf 23 -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart "$OUT" || { echo "ffmpeg falló"; rm -f "$IN"; continue; }
  curl -s --max-time 600 -X POST -H "X-API-KEY: $KEY" \
    -F "pieceId=$PIECE" \
    -F "file=@$OUT;type=video/mp4" \
    "$BASE/api/hooks/media" > /dev/null || { echo "subida falló"; rm -f "$IN" "$OUT"; continue; }
  curl -s --max-time 30 -X DELETE -H "X-API-KEY: $KEY" "$BASE/api/hooks/take/$TAKE" > /dev/null
  echo "$TAKE|$PIECE|$URL" >> "$STATE"
  echo "[$(date '+%F %T')] toma $TAKE normalizada y sustituida"
  rm -f "$IN" "$OUT"
done <<< "$LIST"
