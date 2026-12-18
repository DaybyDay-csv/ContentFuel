// Puerta de validación pre-deploy. Uso: node scripts/validate.mjs (exit 0 = ok).
// 1) node --check de los módulos de src/ · 2) compilación node:vm de TODOS los <script>
// inline de cada página (incl. magnetPage ×2, adminLoginPage, delegarPage y
// servicioPage) · 3) validación funcional de regex emitidas · 4) chequeos legales.
// Los <script> con atributos (ld+json, GA externo) NO se compilan: se avisa si aparece un
// type="module" inline, que este gate no ve.
import { spawnSync } from "node:child_process";
import vm from "node:vm";
import { privacyPage, termsPage, landingPage, appPage, loginPage, magnetPage, delegarPage, servicioPage } from "../src/pages-client.js";
import { adminPage, adminLoginPage } from "../src/pages-admin.js";
import { vslSistema, vslDemo, vslRendimiento, guiaPage, guiaContent, diagnosticoPage, muestraPage, muestraEntregaPage, muestraNoDisponiblePage, vslLlamada, recursosPage, graciasPage } from "../src/pages-funnel.js";

const MUESTRA_DEMO = {
  token: "0123456789abcdef01234567", nombre: "Persona Demo", marca: "Marca demo",
  resultado: {
    playbook: { temas: ["Tema 1", "Tema 2", "Tema 3", "Tema 4", "Tema 5"], hooks: ["Hook 1", "Hook 2", "Hook 3", "Hook 4", "Hook 5"], ctas: ["CTA 1", "CTA 2", "CTA 3"], hueco: "Hueco de contenido demo" },
    guiones: Array.from({ length: 7 }, (_, i) => ({ fase: i % 3 === 0 ? "educar" : (i % 3 === 1 ? "conectar" : "convertir"), titulo: `Guion demo ${i + 1}`, hook: "Hook demo", promesa: "Promesa demo", desarrollo: "Desarrollo demo", payoff: "Payoff demo", cta: "CTA demo" })),
    diferente: "Diferencia demo", faltan: "Datos pendientes demo",
  },
};

const MODULOS = ["worker.js", "pages-admin.js", "pages-client.js", "pages-funnel.js", "planner-tools.js", "performance-tools.js", "demo-tools.js", "playbook-tools.js", "brand.js", "icons-assets.js", "landing-assets.js", "seo-assets.js"];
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
  vslSistema: [() => vslSistema()],
  vslDemo: [() => vslDemo()],
  vslRendimiento: [() => vslRendimiento()],
  guiaPage: [() => guiaPage()],
  diagnosticoPage: [() => diagnosticoPage()],
  muestraPage: [() => muestraPage()],
  muestraEntregaPage: [() => muestraEntregaPage(MUESTRA_DEMO)],
  muestraNoDisponiblePage: [() => muestraNoDisponiblePage()],
  vslLlamada: [
    () => vslLlamada(""),
    () => vslLlamada("https://calendar.app.google/demo")
  ],
  recursosPage: [() => recursosPage()],
  graciasPage: [
    () => graciasPage({ tipo: "sistema" }),
    () => graciasPage({ tipo: "demo" }),
    () => graciasPage({ tipo: "rendimiento" }),
    () => graciasPage({ tipo: "guia", guiaHtml: guiaContent() }),
    () => graciasPage({ tipo: "quiz" }),
    () => graciasPage({ tipo: "muestra" }),
    () => graciasPage({ tipo: "llamada", appointmentUrl: "https://calendar.app.google/demo" }),
    () => graciasPage({ tipo: "demo", pixelId: "123", ga4Id: "G-X" })
  ],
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
// Las regex viven dentro de template literals: comprobar el texto emitido, no solo que compile.
for (const [name, html] of [["guiaPage", guiaPage()], ["muestraPage", muestraPage()], ["vslLlamada", vslLlamada("")]]) {
  const match = html.match(/(\/\^[^/]+\/)\.test\(email\)/);
  if (!match) { console.log("FAIL", name, "sin validación de email localizable"); fails++; continue; }
  const re = vm.runInNewContext(match[1]);
  if (!re.test("persona@example.com") || re.test("sin-arroba")) {
    console.log("FAIL", name, "la regex emitida rechaza emails válidos o acepta una cadena sin @"); fails++;
  }
}
for (const [name, html] of [["vslSistema", vslSistema()], ["vslDemo", vslDemo()], ["vslRendimiento", vslRendimiento()]]) {
  if (!html.includes('id="video"') || !html.includes('href="#video"')) { console.log("FAIL", name, "ancla de VSL rota"); fails++; }
}
if (!diagnosticoPage().includes("location.href = '/gracias/quiz'") || !graciasPage({ tipo: "quiz" }).includes("quizThankYouResult")) {
  console.log("FAIL quiz sin paso a thank-you con resultado"); fails++;
}
if (!diagnosticoPage().includes("scoresObj[b] <= scoresObj[a]")) {
  console.log("FAIL quiz: el empate no elige el eslabón más cercano al final"); fails++;
}
const muestraHtml = muestraPage();
for (const field of ["perfil", "oferta", "audiencia", "objetivo", "cta"]) {
  const re = new RegExp(`name="${field}"[^>]*required|required[^>]*name="${field}"`);
  if (!re.test(muestraHtml)) { console.log("FAIL muestra: campo obligatorio ausente", field); fails++; }
}
for (const field of ["preguntas", "referentes", "grabacion", "probado"]) {
  if (!muestraHtml.includes(`name="${field}"`)) { console.log("FAIL muestra: campo opcional ausente", field); fails++; }
}
if (!guiaContent().includes('href="/vsl/demo"')) { console.log("FAIL guía sin CTA final a demo"); fails++; }
const entregaXss = muestraEntregaPage({ ...MUESTRA_DEMO, marca: '<img src=x onerror="alert(1)">', resultado: { ...MUESTRA_DEMO.resultado, guiones: MUESTRA_DEMO.resultado.guiones.map((g, i) => i ? g : { ...g, hook: '<script>alert(1)</script>' }) } });
if (entregaXss.includes('<img src=x onerror="alert(1)">') || entregaXss.includes("<script>alert(1)</script>")) {
  console.log("FAIL entrega de muestra sin escapar contenido del prospecto"); fails++;
}
if ((entregaXss.match(/data-od-id="muestra-guion-/g) || []).length !== 7) { console.log("FAIL entrega sin 7 guiones"); fails++; }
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
