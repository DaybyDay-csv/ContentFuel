#!/bin/sh
# Aplica en orden las migraciones numeradas que falten. Cada fichero registra su propia fila
# en _migraciones; el runner solo comprueba si ya está y aplica.
# Uso: sh scripts/migra.sh   (desde repo/portal-contenido)
set -e
for f in migrations/*.sql; do
  b=$(basename "$f")
  ya=$(npx wrangler d1 execute portal-contenido --remote -y --json \
       --command "SELECT COUNT(*) AS n FROM _migraciones WHERE fichero = '$b'" 2>/dev/null \
       | node -e 'let d="";process.stdin.on("data",c=>d+=c).on("end",()=>{try{console.log(JSON.parse(d)[0].results[0].n)}catch(e){console.log(0)}})')
  if [ "$ya" = "0" ]; then
    echo "== aplicando $b"
    npx wrangler d1 execute portal-contenido --remote -y --file="$f"   # el fichero registra su propia fila
  else
    echo "== $b ya aplicada"
  fi
done
