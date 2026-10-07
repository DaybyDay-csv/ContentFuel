#!/bin/bash
# Wrapper de la cadena de medios content.fuel (cf-media.py):
# resuelve el entorno uv con las dependencias (yt-dlp, ffmpeg del sistema, faster-whisper).
#   bash cf-media.sh --url URL [--apply] …   (ver docstring de cf-media.py)
set -euo pipefail
cd "$(dirname "$0")"
exec uv run --quiet --with yt-dlp --with faster-whisper --with numpy python cf-media.py "$@"
