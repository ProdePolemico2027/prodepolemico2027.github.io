// Portada: arma calendario, temas y tabla de puntos a partir de las
// votaciones de seed.js, así la portada siempre coincide con el juego.
import { SEED } from "./seed.js";
import { puntajeMaximo } from "./scoring.js";

const TZ = "America/Argentina/Buenos_Aires";
const MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
const ICONOS = { "Economía": "📈", "Deportes": "🏆", "Política": "🗳️", "Entretenimiento": "🎬", "Otros": "✨" };
const DESC_TEMAS = {
  "Economía": "Inflación de cada mes, dólar y Bitcoin a fin de noviembre.",
  "Deportes": "Fútbol argentino, Champions, Libertadores, F1 y los Mundiales de fútbol femenino, básquet y rugby.",
  "Política": "Presidenciales de Argentina y Francia, y las elecciones en Italia.",
  "Entretenimiento": "El Óscar a mejor película.",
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
  [SEED.length, "votaciones"],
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
    <p class="suave chico">${qs.length} votaciones · hasta ${qs.reduce((s, q) => s + puntajeMaximo(q), 0)} pts</p>
  </div>`).join("");

// Calendario: un bloque por mes con la inflación + lo especial que cierra ese mes
const grupos = {};
especiales.forEach((q) => {
  const k = q.cierra ? mesDe(fecha(q.cierra)) : 99;
  (grupos[k] ||= []).push(q);
});
const meses = [];
for (let m = 1; m <= 11; m++) {
  const infl = inflaciones.find((q) => mesDe(fecha(q.cierra)) === m);
  const extra = grupos[m] || [];
  meses.push(`<div class="mes-card ${extra.length ? "con-extra" : ""}">
    <h3>${MESES[m - 1]}</h3>
    <ul>
      ${infl ? `<li class="mensual"><span>${esc(infl.nombre)}</span><span class="suave chico">${ventana(infl)}</span></li>` : ""}
      ${extra.map((q) => `<li><span>${esc(q.nombre)}</span><span class="suave chico">${ventana(q)}</span></li>`).join("")}
    </ul>
  </div>`);
}
if (grupos[99]) {
  meses.push(`<div class="mes-card con-extra"><h3>Fecha a confirmar</h3><ul>
    ${grupos[99].map((q) => `<li><span>${esc(q.nombre)}</span><span class="suave chico">${esc(q.descripcion)}</span></li>`).join("")}
  </ul></div>`);
}
meses.push(`<div class="mes-card premio"><h3>Diciembre</h3><p>🏅 Entrega de premios</p></div>`);
document.getElementById("meses").innerHTML = meses.join("");

// Tabla de puntos
const filaInfl = `<tr><td>Inflación mensual <span class="suave chico">(× 11 meses)</span></td><td>Del 1 al 10 de cada mes</td><td class="num">${inflaciones.reduce((s, q) => s + puntajeMaximo(q), 0)}</td></tr>`;
document.getElementById("tabla-puntos").innerHTML = filaInfl + especiales.map((q) => `
  <tr><td>${esc(q.nombre)}</td><td>${q.cierra ? MESES[mesDe(fecha(q.cierra)) - 1] : "A confirmar"}</td><td class="num">${puntajeMaximo(q)}</td></tr>`).join("");
document.getElementById("total-puntos").textContent = total;
