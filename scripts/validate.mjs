// Puerta de validación pre-deploy. Uso: node scripts/validate.mjs (exit 0 = ok).
// 1) node --check de los 7 módulos de src/ · 2) compilación node:vm de TODOS los <script>
// inline de cada página (11 variantes, incl. magnetPage ×2, adminLoginPage, delegarPage y
// servicioPage) · 3) los chequeos legales de auditoria-hoy/validate.mjs:19-28, conservados.
// Los <script> con atributos (ld+json, GA externo) NO se compilan: se avisa si aparece un
// type="module" inline, que este gate no ve.
import { spawnSync } from "node:child_process";
import vm from "node:vm";
import { privacyPage, termsPage, landingPage, appPage, loginPage, magnetPage, delegarPage, servicioPage } from "../src/pages-client.js";
import { adminPage, adminLoginPage } from "../src/pages-admin.js";

const MODULOS = ["worker.js", "pages-admin.js", "pages-client.js", "brand.js", "icons-assets.js", "landing-assets.js", "seo-assets.js"];
let fails = 0;
for (const m of MODULOS) {
  const r = spawnSync(process.execPath, ["--check", new URL(`../src/${m}`, import.meta.url).pathname]);
  if (r.status !== 0) { console.log("FAIL node --check", m, String(r.stderr).slice(0, 300)); fails++; }
}
const variantes = {
  privacyPage: [() => privacyPage()],
  termsPage: [() => termsPage()],
  landingPage: [() => landingPage()],
  appPage: [() => appPage()],
  loginPage: [() => loginPage()],
  magnetPage: [
    () => magnetPage({ slug: "demo", nombre: "Demo", descripcion: "demo", tipo: "file", filename: "a.pdf", client_name: "Demo" }),
    () => magnetPage({ slug: "demo", nombre: "Demo", descripcion: "demo", tipo: "file", filename: "a.pdf", client_name: "Demo", pixel_id: "123", ga4_id: "G-X" }),
  ],
  adminLoginPage: [() => adminLoginPage()],
  adminPage: [() => adminPage()],
  delegarPage: [() => delegarPage()],
  servicioPage: [() => servicioPage()],
};
for (const [name, fns] of Object.entries(variantes)) {
  for (let v = 0; v < fns.length; v++) {
    const html = fns[v]();
    if (!html.startsWith("<!doctype html>")) { console.log("FAIL", name, "no doctype"); fails++; }
    if (/<script\s+[^>]*type=["']module["']/.test(html)) { console.log("FAIL", name, "script type=module no compilable por este gate"); fails++; }
    const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
    scripts.forEach((code, i) => {
      try { new vm.Script(code, { filename: `${name}.v${v}.s${i}.js` }); }
      catch (e) { console.log("FAIL", `${name} (variante ${v}) script ${i}:`, e.message); fails++; }
    });
  }
}
// Chequeos legales conservados de auditoria-hoy/validate.mjs:19-28
for (const [name, html] of [["privacidad", privacyPage()], ["terminos", termsPage()]]) {
  if (!html.includes('rel="canonical"')) { console.log("FAIL", name, "sin canonical"); fails++; }
  if (name === "privacidad" && !html.includes("53990683T")) { console.log("FAIL", name, "sin NIF"); fails++; }
  if (!html.includes('lang="es"')) { console.log("FAIL", name, "sin lang"); fails++; }
}
const land = landingPage();
if (!(land.includes('href="/privacidad"') && land.includes('href="/terminos"'))) { console.log("FAIL footer landing sin privacidad+terminos"); fails++; }
console.log(fails ? `VALIDACIÓN FALLIDA (${fails} fallos)` : "VALIDACIÓN OK");
process.exit(fails ? 1 : 0);
