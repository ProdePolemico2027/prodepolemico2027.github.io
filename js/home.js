// Portada: arma calendario, temas y tabla de puntos a partir de las
// votaciones de seed.js, así la portada siempre coincide con el juego.
import { SEED } from "./seed.js";
import { puntajeMaximo } from "./scoring.js";

const TZ = "America/Argentina/Buenos_Aires";
const MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
const ICONOS = { "Economía": "📈", "Deportes": "🏆", "Política": "🗳️", "Entretenimiento": "🎬", "Otros": "✨" };
const DESC_TEMAS = {
  "Economía": "Inflación de cada mes, dólar y Bitcoin.",
  "Deportes": "Fútbol argentino, Champions, Libertadores y otros grandes eventos.",
  "Política": "Presidenciales de Argentina y Francia, y las elecciones en Italia.",
  "Entretenimiento": "La mejor película y el mejor videojuego.",
};

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fecha = (iso) => new Date(iso);
const corta = (d) => d.toLocaleDateString("es-AR", { timeZone: TZ, day: "numeric", month: "numeric" });
const mesDe = (d) => Number(d.toLocaleDateString("en-CA", { timeZone: TZ, month: "numeric" }));
const ventana = (q) => (q.abre && q.cierra ? `${corta(fecha(q.abre))} al ${corta(fecha(q.cierra))}` : "Fecha a confirmar");

const inflaciones = SEED.filter((q) => q.periodicidad === "Mensual");
const especiales = SEED.filter((q) => q.periodicidad !== "Mensual");
const total = SEED.reduce((s, q) => s + puntajeMaximo(q), 0);

// Cifras del hero
document.getElementById("cifras").innerHTML = [
  ["+30", "votaciones"],
  [11, "meses de juego"],
  [total, "puntos en juego"],
].map(([n, t]) => `<div class="cifra"><strong>${n}</strong><span>${t}</span></div>`).join("");

// Temas
const porTema = {};
SEED.forEach((q) => { (porTema[q.tema] ||= []).push(q); });
document.getElementById("lista-temas").innerHTML = Object.entries(porTema).map(([tema, qs]) => `
  <div class="tema-card">
    <div class="tema-cabeza"><span class="tema-icono">${ICONOS[tema] || "•"}</span><span class="tag tema ${esc(tema)}">${esc(tema)}</span></div>
    <p>${esc(DESC_TEMAS[tema] || "")}</p>
  </div>`).join("");

// Calendario: un bloque por mes; cada votación en su recuadro, con el color de su tema
const CLASE_TEMA = { "Economía": "economia", "Deportes": "deportes", "Política": "politica", "Entretenimiento": "entretenimiento" };
const item = (q, detalle) => `<li class="cal-item ${CLASE_TEMA[q.tema] || "otros"}"><span class="cal-nombre">${esc(q.nombre)}</span><span class="cal-fecha">${detalle}</span></li>`;

// En la portada, algunas votaciones que van juntas se muestran en un solo recuadro
const UNIFICAR = {
  "f1-piloto": "F1: piloto y equipo campeón",
  "f1-equipo": "F1: piloto y equipo campeón",
  "mundial-fem-campeon": "Mundial femenino: campeón y hasta qué instancia llega Argentina",
  "mundial-fem-argentina": "Mundial femenino: campeón y hasta qué instancia llega Argentina",
  "basquet-campeon": "Mundial de básquet: campeón y hasta qué instancia llega Argentina",
  "basquet-argentina": "Mundial de básquet: campeón y hasta qué instancia llega Argentina",
  "rugby-campeon": "Mundial de rugby: campeón y hasta qué instancia llega Argentina",
  "rugby-pumas": "Mundial de rugby: campeón y hasta qué instancia llega Argentina",
};
const unificar = (lista) => {
  const vistos = new Set();
  return lista.flatMap((q) => {
    const nombre = UNIFICAR[q.id];
    if (!nombre) return [q];
    if (vistos.has(nombre)) return [];
    vistos.add(nombre);
    return [{ ...q, nombre }];
  });
};

const grupos = {};
especiales.forEach((q) => {
  const k = q.cierra ? mesDe(fecha(q.cierra)) : 99;
  (grupos[k] ||= []).push(q);
});
const meses = [];
for (let m = 1; m <= 11; m++) {
  const infl = inflaciones.find((q) => mesDe(fecha(q.cierra)) === m);
  const lista = unificar([infl, ...(grupos[m] || [])].filter(Boolean));
  meses.push(`<div class="mes-card"><h3>${MESES[m - 1]}</h3><ul>${lista.map((q) => item(q, ventana(q))).join("")}</ul></div>`);
}
if (grupos[99]) {
  meses.push(`<div class="mes-card"><h3>Fecha a confirmar</h3><ul>${grupos[99].map((q) => item(q, "Fecha a confirmar")).join("")}</ul></div>`);
}
const temasUsados = Object.keys(CLASE_TEMA).filter((t) => SEED.some((q) => q.tema === t));
document.getElementById("leyenda").innerHTML = temasUsados.map((t) => `<span class="ley ${CLASE_TEMA[t]}">${esc(t)}</span>`).join("");
document.getElementById("meses").innerHTML = meses.join("");
