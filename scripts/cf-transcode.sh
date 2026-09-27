#!/bin/bash
# cf-transcode.sh — convierte tomas .webm (grabadas en el Estudio) a .mp4 para
# que el Publisher de n8n pueda publicarlas en Instagram.
# Cola: GET /api/hooks/social-queue → items con is_webm=true → descarga →
# ffmpeg H.264/AAC → POST /api/hooks/media (queda como última toma → el
# Publisher la coge en su siguiente pasada). Idempotente por asset (state file).
set -u
BASE="https://contenido.daybydayconsulting.com"
KEYFILE="/srv/daybyday/secrets/contentflow-n8n-key"
WORK="/srv/daybyday/know-how/contentflow"
STATE="$WORK/transcoded.txt"
mkdir -p "$WORK"
[ -f "$KEYFILE" ] || { echo "sin keyfile"; exit 0; }
KEY=$(cat "$KEYFILE")

Q=$(curl -s --max-time 30 -H "X-API-KEY: $KEY" "$BASE/api/hooks/social-queue")
[ -z "$Q" ] && exit 0

# lista: piece_id|video_url  solo webm, no procesados antes
LIST=$(printf '%s' "$Q" | python3 -c '
import json, sys
try:
    q = json.load(sys.stdin).get("queue", [])
except Exception:
    q = []
for x in q:
    if x.get("is_webm"):
        print(x["piece_id"], x["video_url"], sep="|")
')
[ -z "$LIST" ] && exit 0

while IFS='|' read -r PIECE URL; do
  [ -z "$PIECE" ] && continue
  grep -q "^${PIECE}|" "$STATE" 2>/dev/null && continue
  IN="$WORK/in-$PIECE.webm"
  OUT="$WORK/out-$PIECE.mp4"
  echo "[$(date '+%F %T')] transcodificando pieza $PIECE"
  curl -s --max-time 600 -o "$IN" "$URL" || { echo "descarga falló"; continue; }
  ffmpeg -y -loglevel error -i "$IN" -c:v libx264 -preset fast -crf 23 -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart "$OUT" || { echo "ffmpeg falló"; rm -f "$IN"; continue; }
  curl -s --max-time 300 -X POST -H "X-API-KEY: $KEY" \
    -F "pieceId=$PIECE" \
    -F "file=@$OUT;type=video/mp4" \
    "$BASE/api/hooks/media" > /dev/null && echo "$PIECE|$URL" >> "$STATE"
  rm -f "$IN" "$OUT"
done <<< "$LIST"
