// Smoke post-deploy del mini-chat (C7.4). Solo lecturas + un POST con honeypot: no escribe nada.
// Uso: node scripts/smoke.mjs   (BASE=https://content-fuel.com por defecto; BASE local para pruebas)
// Sale con exit 1 si algo falla. El chequeo de /api/meta es condicional: 401 pasa (F3 construida);
// 404/503 se marca OMITIDO porque la ruta no existe si D1 se pospone.

const BASE = (process.env.BASE || "https://content-fuel.com").replace(/\/$/, "");
let fallos = 0;
const linea = (estado, texto) => {
  if (estado === "FALLO") fallos++;
  console.log((estado === "OK" ? "OK" : estado === "OMITIDO" ? "OMITIDO" : "FALLO") + " · " + texto);
};

async function llamada(path, init) {
  try {
    const r = await fetch(BASE + path, { ...init, redirect: "manual" });
    return r;
  } catch (e) {
    return { error: String(e && e.message ? e.message : e) };
  }
}

// 1) salud profunda: ok + tablas_minichat >= 6 (el schema del mini-chat existe en la D1 remota)
const salud = await llamada("/api/health");
if (salud.error || salud.status !== 200) {
  linea("FALLO", "GET /api/health → " + (salud.error || salud.status));
} else {
  const j = await salud.json().catch(() => ({}));
  linea(j.ok === true && (j.tablas_minichat || 0) >= 6 ? "OK" : "FALLO",
    "GET /api/health → ok=" + j.ok + " tablas_minichat=" + j.tablas_minichat +
    " cola=" + j.cola_pendientes + " atrasados=" + j.clientes_atrasados + " dm_activo=" + j.dm_activo);
}

// 2) links y landings inexistentes → 404 (no 500 ni 200 con pantalla vacía)
for (const path of ["/l/noexiste", "/m/noexiste"]) {
  const r = await llamada(path);
  linea(!r.error && r.status === 404 ? "OK" : "FALLO", "GET " + path + " → " + (r.error || r.status));
}

// 3) descarga con honeypot relleno: responde {ok:true} y NO escribe lead ni manda nada
const hp = await llamada("/api/m/descarga", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ web: "smoke", email: "smoke@example.com", slug: "noexiste" }),
});
if (hp.error || hp.status !== 200) {
  linea("FALLO", "POST /api/m/descarga (honeypot) → " + (hp.error || hp.status));
} else {
  const j = await hp.json().catch(() => ({}));
  linea(j.ok === true ? "OK" : "FALLO", "POST /api/m/descarga (honeypot) → ok=" + j.ok);
}

// 4) webhook de Meta sin firma: 401 = la ruta existe y rechaza (F3); 404/503 = F3 no construida
const meta = await llamada("/api/meta", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ object: "instagram", entry: [] }),
});
if (!meta.error && meta.status === 401) linea("OK", "POST /api/meta sin firma → 401 (F3 viva)");
else if (!meta.error && (meta.status === 404 || meta.status === 503)) linea("OMITIDO", "POST /api/meta → " + meta.status + " (F3 no construida)");
else linea("FALLO", "POST /api/meta sin firma → " + (meta.error || meta.status));

console.log(fallos === 0 ? "\nSMOKE OK" : "\nSMOKE con " + fallos + " fallo(s)");
process.exit(fallos === 0 ? 0 : 1);
