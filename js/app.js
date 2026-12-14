import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getFirestore, collection, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc,
  onSnapshot, query, orderBy, serverTimestamp, Timestamp, writeBatch,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

import { firebaseConfig, ADMIN_EMAILS, NOMBRE_JUEGO } from "./firebase-config.js";
import { puntuar, puntajeMaximo, textoPuntaje, textoValor, tieneResultado } from "./scoring.js";
import { SEED } from "./seed.js";

const fb = initializeApp(firebaseConfig);
const auth = getAuth(fb);
const db = getFirestore(fb);

const TZ = "America/Argentina/Buenos_Aires";
const TEMAS = ["Economía", "Deportes", "Política", "Entretenimiento", "Otros"];
const PERIODICIDADES = ["Mensual", "Anual", "Evento", "Bonus"];
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

const S = {
  user: null,
  jugador: null,
  esAdmin: false,
  preguntas: [],
  misVotos: {},
  votosCargados: false,
  unsubPreguntas: null,
};

const $ = (sel) => document.querySelector(sel);
const app = $("#app");
document.title = NOMBRE_JUEGO;
$("#nombre-juego").textContent = NOMBRE_JUEGO;

// ---------- utilidades ----------
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const aFecha = (v) => (v ? (v.toDate ? v.toDate() : new Date(v)) : null);
const fechaCorta = (d) => (d ? d.toLocaleDateString("es-AR", { timeZone: TZ, day: "2-digit", month: "2-digit" }) : "—");
const fechaInput = (d) => (d ? d.toLocaleDateString("en-CA", { timeZone: TZ }) : "");
const mesDe = (d) => Number(d.toLocaleDateString("en-CA", { timeZone: TZ, month: "numeric" }));
const tsDesdeInput = (v, finDeDia) => (v ? Timestamp.fromDate(new Date(`${v}T${finDeDia ? "23:59:59" : "00:00:00"}-03:00`)) : null);

function toast(msg, error = false) {
  const t = $("#toast");
  t.textContent = msg;
  t.className = "toast" + (error ? " error" : "");
  t.hidden = false;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => (t.hidden = true), 2800);
}

function abrirModal(html) {
  $("#modal-contenido").innerHTML = html;
  $("#modal").hidden = false;
}
function cerrarModal() {
  $("#modal").hidden = true;
  $("#modal-contenido").innerHTML = "";
}
$("#modal-cerrar").onclick = cerrarModal;
$("#modal").addEventListener("click", (e) => { if (e.target.id === "modal") cerrarModal(); });

function estado(q, ahora = new Date()) {
  const a = aFecha(q.abre), c = aFecha(q.cierra);
  if (!a || !c) return "sin-fecha";
  if (ahora < a) return "proxima";
  if (ahora <= c) return "abierta";
  return tieneResultado(q) ? "resuelta" : "cerrada";
}
const ETIQUETA_ESTADO = { "sin-fecha": "Fecha a confirmar", proxima: "Próxima", abierta: "Abierta", cerrada: "Esperando resultado", resuelta: "Resuelta" };

function tiempoRestante(d) {
  const ms = d - new Date();
  if (ms <= 0) return "cerrada";
  const h = Math.floor(ms / 36e5);
  if (h < 24) return `cierra en ${h} h`;
  const dias = Math.floor(h / 24);
  return `cierra en ${dias} día${dias === 1 ? "" : "s"}`;
}

function etiquetas(q) {
  const est = estado(q);
  return `<div class="etiquetas">
    <span class="tag tema ${esc(q.tema)}">${esc(q.tema)}</span>
    <span class="tag">${esc(q.periodicidad)}</span>
    <span class="tag ${est}">${ETIQUETA_ESTADO[est]}</span>
  </div>`;
}

// ---------- auth ----------
onAuthStateChanged(auth, async (user) => {
  S.user = user;
  if (S.unsubPreguntas) { S.unsubPreguntas(); S.unsubPreguntas = null; }
  if (!user) {
    S.jugador = null; S.esAdmin = false; S.preguntas = []; S.misVotos = {}; S.votosCargados = false;
    pintarHeader();
    return render();
  }
  S.esAdmin = ADMIN_EMAILS.map((e) => e.toLowerCase()).includes((user.email || "").toLowerCase());
  try {
    const ref = doc(db, "players", user.uid);
    let snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        nombre: user.displayName || user.email.split("@")[0],
        email: user.email,
        foto: user.photoURL || "",
        aprobado: false,
        creado: serverTimestamp(),
      });
      snap = await getDoc(ref);
    }
    S.jugador = { uid: user.uid, ...snap.data() };
  } catch (e) {
    console.error(e);
    toast("No se pudo cargar tu perfil. Revisá la configuración de Firebase.", true);
  }
  pintarHeader();
  S.unsubPreguntas = onSnapshot(query(collection(db, "questions"), orderBy("orden")), (snap) => {
    S.preguntas = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    if (!S.votosCargados) cargarMisVotos().then(render);
    else render();
  }, (e) => { console.error(e); toast("Error leyendo las votaciones.", true); });
});

async function cargarMisVotos() {
  if (!S.user) return;
  const pares = await Promise.all(S.preguntas.map(async (q) => {
    try {
      const s = await getDoc(doc(db, "questions", q.id, "votes", S.user.uid));
      return [q.id, s.exists() ? s.data().valor : undefined];
    } catch { return [q.id, undefined]; }
  }));
  S.misVotos = Object.fromEntries(pares.filter(([, v]) => v !== undefined));
  S.votosCargados = true;
}

function pintarHeader() {
  const u = $("#usuario");
  $("#nav").hidden = !S.user;
  $("#nav-admin").hidden = !S.esAdmin;
  if (!S.user) { u.innerHTML = ""; return; }
  const foto = S.user.photoURL ? `<img class="avatar" src="${esc(S.user.photoURL)}" alt="" referrerpolicy="no-referrer">` : "";
  u.innerHTML = `${foto}<a href="#/perfil" class="ocultar-movil" style="color:var(--texto)">${esc(S.jugador?.nombre || S.user.displayName || "")}</a>
    <button class="btn secundario chico" id="salir">Salir</button>`;
  $("#salir").onclick = () => signOut(auth);
}

// ---------- router ----------
window.addEventListener("hashchange", render);

function render() {
  const [ruta, param] = location.hash.replace(/^#\/?/, "").split("/");
  document.querySelectorAll("#nav a").forEach((a) => a.classList.toggle("activo", a.dataset.ruta === (ruta || "")));
  if (!S.user) return vistaLogin();
  if (!S.jugador) return (app.innerHTML = `<p class="cargando">Cargando…</p>`);
  if (!S.jugador.aprobado && !S.esAdmin) return vistaPendiente();
  if (ruta === "tabla") return vistaTabla();
  if (ruta === "calendario") return vistaCalendario();
  if (ruta === "v" && param) return vistaDetalle(decodeURIComponent(param));
  if (ruta === "perfil") return vistaPerfil();
  if (ruta === "admin" && S.esAdmin) return vistaAdmin();
  return vistaVotar();
}

// ---------- vistas ----------
function vistaLogin() {
  app.innerHTML = `<section class="hero">
    <h1>${esc(NOMBRE_JUEGO)}</h1>
    <p>Inflación, dólar, elecciones, Mundiales, Champions y más. Votá cada mes, sumá puntos y peleá la tabla hasta diciembre.</p>
    <button class="btn google" id="login">Entrar con Google</button>
  </section>`;
  $("#login").onclick = async () => {
    try { await signInWithPopup(auth, new GoogleAuthProvider()); }
    catch (e) { console.error(e); toast("No se pudo iniciar sesión.", true); }
  };
}

function vistaPendiente() {
  app.innerHTML = `<section class="hero">
    <h1>¡Ya casi!</h1>
    <p>Entraste como <strong>${esc(S.user.email)}</strong>. El admin tiene que aprobarte para que puedas votar. Avisale por el grupo.</p>
    <button class="btn secundario" onclick="location.reload()">Ya me aprobaron</button>
  </section>`;
}

function controlVoto(q, valor) {
  const id = `voto-${q.id}`;
  if (q.tipo === "numero") {
    return `<label for="${id}">Tu pronóstico${q.unidad ? ` (${esc(q.unidad)})` : ""}</label>
      <input id="${id}" type="number" inputmode="decimal" step="${q.paso || "any"}" value="${valor ?? ""}" placeholder="Ej: ${q.unidad === "%" ? "2.3" : "1000"}">`;
  }
  if (q.tipo === "opcion") {
    if (q.opciones?.length) {
      return `<label for="${id}">Tu pronóstico</label>
        <select id="${id}"><option value="">Elegí…</option>
        ${q.opciones.map((o) => `<option ${o === valor ? "selected" : ""}>${esc(o)}</option>`).join("")}</select>`;
    }
    return `<label for="${id}">Tu pronóstico</label><input id="${id}" type="text" value="${esc(valor ?? "")}" placeholder="Escribilo">`;
  }
  if (q.tipo === "marcador") {
    const [A, B] = q.equipos || ["Equipo A", "Equipo B"];
    const v = valor || {};
    return `<label>Resultado (90' + alargue)</label>
      <div class="marcador">
        <div><div class="equipo">${esc(A)}</div><input id="${id}-a" type="number" min="0" step="1" value="${v.a ?? ""}"></div>
        <span>-</span>
        <div><div class="equipo">${esc(B)}</div><input id="${id}-b" type="number" min="0" step="1" value="${v.b ?? ""}"></div>
      </div>
      <label for="${id}-g">Campeón (cuenta penales)</label>
      <select id="${id}-g"><option value="">Elegí…</option>
        ${[A, B].map((o) => `<option ${o === v.ganador ? "selected" : ""}>${esc(o)}</option>`).join("")}</select>`;
  }
  return "";
}

function leerVoto(q) {
  const id = `voto-${q.id}`;
  if (q.tipo === "numero") {
    const v = $(`#${CSS.escape(id)}`).value.trim().replace(",", ".");
    return v === "" ? null : Number(v);
  }
  if (q.tipo === "opcion") {
    const v = $(`#${CSS.escape(id)}`).value.trim();
    return v || null;
  }
  if (q.tipo === "marcador") {
    const a = $(`#${CSS.escape(id + "-a")}`).value, b = $(`#${CSS.escape(id + "-b")}`).value, g = $(`#${CSS.escape(id + "-g")}`).value;
    if (a === "" || b === "" || !g) return null;
    return { a: Number(a), b: Number(b), ganador: g };
  }
  return null;
}

async function guardarVoto(q) {
  const valor = leerVoto(q);
  if (valor === null || (typeof valor === "number" && !Number.isFinite(valor))) return toast("Completá tu pronóstico.", true);
  try {
    await setDoc(doc(db, "questions", q.id, "votes", S.user.uid), {
      valor, nombre: S.jugador.nombre, actualizado: serverTimestamp(),
    });
    S.misVotos[q.id] = valor;
    toast("¡Voto guardado!");
    render();
  } catch (e) {
    console.error(e);
    toast(estado(q) === "abierta" ? "No se pudo guardar. ¿Ya te aprobaron?" : "Esta votación ya cerró.", true);
  }
}

function cardAbierta(q) {
  const mio = S.misVotos[q.id];
  const votada = mio !== undefined;
  return `<article class="card ${votada ? "votada" : ""}">
    ${etiquetas(q)}
    <h3><a href="#/v/${encodeURIComponent(q.id)}" style="color:inherit">${esc(q.nombre)}</a></h3>
    <p class="desc">${esc(q.descripcion)}</p>
    ${controlVoto(q, mio)}
    <button class="btn ancho" data-votar="${esc(q.id)}">${votada ? "Actualizar voto" : "Votar"}</button>
    <div class="card-pie"><span>${esc(textoPuntaje(q))}</span><span>${tiempoRestante(aFecha(q.cierra))}</span></div>
    ${votada ? `<div class="card-pie"><span class="ok">✓ Votaste: ${esc(textoValor(q, mio))}</span></div>` : ""}
  </article>`;
}

function itemLista(q) {
  const est = estado(q);
  const a = aFecha(q.abre), c = aFecha(q.cierra);
  const fechas = a && c ? `${fechaCorta(a)} al ${fechaCorta(c)}` : "Fecha a confirmar";
  const mio = S.misVotos[q.id];
  let der = `<span class="tag ${est}">${ETIQUETA_ESTADO[est]}</span>`;
  if (est === "resuelta" && mio !== undefined) {
    const pts = puntosCacheados(q);
    if (pts !== null) der = `<span class="tag ${pts > 0 ? "abierta" : ""}">${pts > 0 ? `+${pts}` : "0"} pts</span>` + der;
  }
  return `<a class="item" href="#/v/${encodeURIComponent(q.id)}">
    <div class="izq"><strong>${esc(q.nombre)}</strong><span class="suave chico">${fechas}${mio !== undefined ? " · tu voto: " + esc(textoValor(q, mio)) : ""}</span></div>
    <div class="der"><span class="tag tema ${esc(q.tema)}">${esc(q.tema)}</span>${der}</div>
  </a>`;
}

const cachePuntos = {};
function puntosCacheados(q) {
  const c = cachePuntos[q.id];
  return c && c.res === JSON.stringify(q.resultado) ? (c.puntos[S.user.uid] || 0) : null;
}

function vistaVotar() {
  const abiertas = S.preguntas.filter((q) => estado(q) === "abierta");
  const proximas = S.preguntas.filter((q) => estado(q) === "proxima")
    .sort((x, y) => aFecha(x.abre) - aFecha(y.abre)).slice(0, 6);
  const recientes = S.preguntas.filter((q) => ["cerrada", "resuelta"].includes(estado(q)))
    .sort((x, y) => aFecha(y.cierra) - aFecha(x.cierra)).slice(0, 6);
  const pendientes = abiertas.filter((q) => S.misVotos[q.id] === undefined).length;

  app.innerHTML = `
    <h1>Hola, ${esc((S.jugador.nombre || "").split(" ")[0])} 👋</h1>
    ${!S.jugador.aprobado ? `<div class="aviso">Sos admin pero todavía no te aprobaste como jugador. Hacelo en <a href="#/admin">Admin</a> para poder votar.</div>` : ""}
    ${S.preguntas.length === 0 ? `<div class="aviso">Todavía no hay votaciones cargadas.${S.esAdmin ? ` Entrá a <a href="#/admin">Admin</a> y tocá “Cargar votaciones 2027”.` : ""}</div>` : ""}
    <h2>Para votar ahora ${abiertas.length ? `<span class="suave chico">· ${pendientes ? `te falta${pendientes === 1 ? "" : "n"} ${pendientes}` : "¡votaste todo!"}</span>` : ""}</h2>
    ${abiertas.length ? `<div class="grilla">${abiertas.map(cardAbierta).join("")}</div>` : `<p class="vacio">No hay votaciones abiertas en este momento.</p>`}
    <h2>Próximas</h2>
    ${proximas.length ? `<div class="lista">${proximas.map(itemLista).join("")}</div>` : `<p class="vacio">Nada por ahora.</p>`}
    ${recientes.length ? `<h2>Últimas cerradas</h2><div class="lista">${recientes.map(itemLista).join("")}</div>` : ""}
  `;
  app.querySelectorAll("[data-votar]").forEach((b) => {
    b.onclick = () => guardarVoto(S.preguntas.find((q) => q.id === b.dataset.votar));
  });
}

function vistaCalendario() {
  const grupos = {};
  S.preguntas.forEach((q) => {
    const c = aFecha(q.cierra);
    const k = c ? mesDe(c) : 99;
    (grupos[k] ||= []).push(q);
  });
  const claves = Object.keys(grupos).map(Number).sort((a, b) => a - b);
  app.innerHTML = `<h1>Calendario</h1>
    <p class="suave">Todas las votaciones del año, agrupadas por el mes en que cierran.</p>
    ${claves.map((k) => `<section class="mes"><h2>${k === 99 ? "Fecha a confirmar" : MESES[k - 1]}</h2>
      <div class="lista">${grupos[k].map(itemLista).join("")}</div></section>`).join("") || `<p class="vacio">No hay votaciones cargadas.</p>`}`;
}

async function cargarVotos(q) {
  const snap = await getDocs(collection(db, "questions", q.id, "votes"));
  return snap.docs.map((d) => ({ uid: d.id, ...d.data() }));
}

async function vistaDetalle(id) {
  const q = S.preguntas.find((x) => x.id === id);
  if (!q) return (app.innerHTML = `<p class="vacio">No encontramos esa votación. <a href="#/">Volver</a></p>`);
  const est = estado(q);
  const mio = S.misVotos[q.id];
  const a = aFecha(q.abre), c = aFecha(q.cierra);
  app.innerHTML = `<p><a href="javascript:history.back()">← Volver</a></p>
    ${etiquetas(q)}
    <h1>${esc(q.nombre)}</h1>
    <p class="suave">${esc(q.descripcion)}</p>
    <p class="chico suave">${a && c ? `Se vota del ${fechaCorta(a)} al ${fechaCorta(c)}.` : "Fecha a confirmar."} ${esc(textoPuntaje(q))}</p>
    ${est === "abierta" ? `<div class="card" style="max-width:420px">${controlVoto(q, mio)}<button class="btn ancho" data-votar>${mio !== undefined ? "Actualizar voto" : "Votar"}</button></div>`
      : `<p>Tu voto: <strong>${esc(textoValor(q, mio))}</strong></p>`}
    ${tieneResultado(q) ? `<div class="resultado-box">Resultado: <strong>${esc(textoValor(q, q.resultado))}</strong></div>` : ""}
    <div id="votos-todos"></div>`;
  const b = app.querySelector("[data-votar]");
  if (b) b.onclick = () => guardarVoto(q);

  const puedeVer = ["cerrada", "resuelta"].includes(est) || S.esAdmin;
  const cont = $("#votos-todos");
  if (!puedeVer) { cont.innerHTML = `<p class="suave chico">Los votos de los demás se ven cuando cierra la votación.</p>`; return; }
  cont.innerHTML = `<p class="suave">Cargando votos…</p>`;
  try {
    const votos = await cargarVotos(q);
    const pts = puntuar(q, votos);
    const filas = votos
      .sort((x, y) => (pts[y.uid] || 0) - (pts[x.uid] || 0) || String(x.nombre).localeCompare(y.nombre))
      .map((v) => `<tr class="${v.uid === S.user.uid ? "yo" : ""}"><td>${esc(v.nombre)}</td><td>${esc(textoValor(q, v.valor))}</td>
        <td class="num">${tieneResultado(q) ? (pts[v.uid] || 0) : "—"}</td></tr>`).join("");
    cont.innerHTML = `<h2>Votos (${votos.length})${est !== "resuelta" && est !== "cerrada" ? ` <span class="suave chico">· solo vos los ves (admin)</span>` : ""}</h2>
      ${votos.length ? `<div class="scroll-x"><table class="tabla"><thead><tr><th>Jugador</th><th>Pronóstico</th><th class="num">Pts</th></tr></thead><tbody>${filas}</tbody></table></div>` : `<p class="vacio">Nadie votó.</p>`}`;
  } catch (e) {
    console.error(e);
    cont.innerHTML = `<p class="vacio">No se pudieron cargar los votos.</p>`;
  }
}

async function vistaTabla() {
  app.innerHTML = `<h1>Tabla de posiciones</h1><p class="cargando">Calculando…</p>`;
  try {
    const [jugSnap, resueltas] = await Promise.all([
      getDocs(collection(db, "players")),
      Promise.resolve(S.preguntas.filter((q) => estado(q) === "resuelta")),
    ]);
    const jugadores = jugSnap.docs.map((d) => ({ uid: d.id, ...d.data() })).filter((j) => j.aprobado);
    const tabla = Object.fromEntries(jugadores.map((j) => [j.uid, { ...j, total: 0, aciertos: 0, porTema: {} }]));
    const resultados = await Promise.all(resueltas.map(async (q) => [q, puntuar(q, await cargarVotos(q))]));
    resultados.forEach(([q, pts]) => {
      cachePuntos[q.id] = { res: JSON.stringify(q.resultado), puntos: pts };
      Object.entries(pts).forEach(([uid, p]) => {
        const fila = tabla[uid];
        if (!fila || !p) return;
        fila.total += p; fila.aciertos += 1;
        fila.porTema[q.tema] = (fila.porTema[q.tema] || 0) + p;
      });
    });
    const orden = Object.values(tabla).sort((a, b) => b.total - a.total || b.aciertos - a.aciertos || a.nombre.localeCompare(b.nombre));
    const enJuego = S.preguntas.filter((q) => estado(q) !== "resuelta").reduce((s, q) => s + puntajeMaximo(q), 0);
    const temas = TEMAS.filter((t) => S.preguntas.some((q) => q.tema === t));
    let puesto = 0, ant = null;
    const filas = orden.map((j, i) => {
      if (j.total !== ant) { puesto = i + 1; ant = j.total; }
      return `<tr class="${j.uid === S.user.uid ? "yo" : ""}"><td class="puesto">${puesto}</td><td>${esc(j.nombre)}</td>
        ${temas.map((t) => `<td class="num ocultar-movil">${j.porTema[t] || 0}</td>`).join("")}
        <td class="num">${j.aciertos}</td><td class="num total">${j.total}</td></tr>`;
    }).join("");
    const medallas = ["🥇", "🥈", "🥉"];
    app.innerHTML = `<h1>Tabla de posiciones</h1>
      <p class="suave">${resueltas.length} votaciones resueltas · quedan ${enJuego} puntos en juego.</p>
      ${orden.length >= 3 && orden[0].total > 0 ? `<div class="podio">${orden.slice(0, 3).map((j, i) => `<div class="card"><div class="medalla">${medallas[i]}</div><div>${esc(j.nombre)}</div><div class="pts">${j.total}</div></div>`).join("")}</div>` : ""}
      <div class="card scroll-x"><table class="tabla"><thead><tr><th>#</th><th>Jugador</th>
        ${temas.map((t) => `<th class="num ocultar-movil">${esc(t)}</th>`).join("")}
        <th class="num">Aciertos</th><th class="num">Pts</th></tr></thead><tbody>${filas || `<tr><td colspan="9" class="vacio">Todavía no hay jugadores aprobados.</td></tr>`}</tbody></table></div>`;
  } catch (e) {
    console.error(e);
    app.innerHTML = `<h1>Tabla de posiciones</h1><p class="vacio">No se pudo calcular la tabla.</p>`;
  }
}

function vistaPerfil() {
  app.innerHTML = `<h1>Tu perfil</h1>
    <div class="card" style="max-width:420px">
      <label for="p-nombre">Nombre que ven los demás</label>
      <input id="p-nombre" value="${esc(S.jugador.nombre)}">
      <button class="btn ancho" id="p-guardar">Guardar</button>
      <p class="suave chico">${esc(S.user.email)}</p>
    </div>`;
  $("#p-guardar").onclick = async () => {
    const nombre = $("#p-nombre").value.trim();
    if (!nombre) return;
    try {
      await updateDoc(doc(db, "players", S.user.uid), { nombre });
      S.jugador.nombre = nombre; pintarHeader(); toast("Listo");
    } catch (e) { console.error(e); toast("No se pudo guardar.", true); }
  };
}

// ---------- admin ----------
async function vistaAdmin() {
  app.innerHTML = `<h1>Admin</h1>
    <div class="acciones">
      <button class="btn" id="a-nueva">+ Nueva votación</button>
      <button class="btn secundario" id="a-seed">Cargar votaciones 2027</button>
    </div>
    <h2>Jugadores</h2><div id="a-jugadores"><p class="suave">Cargando…</p></div>
    <h2>Votaciones</h2>
    <p class="suave chico">Tocá una para editarla o cargar su resultado. Las que esperan resultado aparecen primero.</p>
    <div class="lista" id="a-preguntas"></div>`;
  $("#a-nueva").onclick = () => editorPregunta(null);
  $("#a-seed").onclick = cargarSeed;

  const pend = S.preguntas.filter((q) => estado(q) === "cerrada");
  const resto = S.preguntas.filter((q) => estado(q) !== "cerrada");
  $("#a-preguntas").innerHTML = [...pend, ...resto].map((q) => {
    const est = estado(q);
    const a = aFecha(q.abre), c = aFecha(q.cierra);
    return `<button class="item" style="text-align:left;cursor:pointer;font:inherit" data-editar="${esc(q.id)}">
      <div class="izq"><strong>${esc(q.nombre)}</strong><span class="suave chico">${a && c ? `${fechaCorta(a)} al ${fechaCorta(c)}` : "Sin fecha"} · ${esc(q.tipo)}${tieneResultado(q) ? " · resultado: " + esc(textoValor(q, q.resultado)) : ""}</span></div>
      <div class="der"><span class="tag ${est}">${ETIQUETA_ESTADO[est]}</span></div></button>`;
  }).join("") || `<p class="vacio">No hay votaciones.</p>`;
  app.querySelectorAll("[data-editar]").forEach((b) => (b.onclick = () => editorPregunta(S.preguntas.find((q) => q.id === b.dataset.editar))));

  try {
    const snap = await getDocs(collection(db, "players"));
    const js = snap.docs.map((d) => ({ uid: d.id, ...d.data() })).sort((a, b) => Number(a.aprobado) - Number(b.aprobado) || a.nombre.localeCompare(b.nombre));
    $("#a-jugadores").innerHTML = `<div class="lista">${js.map((j) => `<div class="item">
      <div class="izq"><strong>${esc(j.nombre)}</strong><span class="suave chico">${esc(j.email)}</span></div>
      <div class="der">${j.aprobado ? `<span class="tag abierta">Aprobado</span><button class="btn peligro chico" data-aprobar="${j.uid}" data-valor="0">Quitar</button>`
        : `<button class="btn chico" data-aprobar="${j.uid}" data-valor="1">Aprobar</button>`}</div></div>`).join("")}</div>`;
    app.querySelectorAll("[data-aprobar]").forEach((b) => (b.onclick = async () => {
      try {
        await updateDoc(doc(db, "players", b.dataset.aprobar), { aprobado: b.dataset.valor === "1" });
        if (b.dataset.aprobar === S.user.uid) S.jugador.aprobado = b.dataset.valor === "1";
        toast("Listo"); vistaAdmin();
      } catch (e) { console.error(e); toast("No se pudo actualizar.", true); }
    }));
  } catch (e) {
    console.error(e);
    $("#a-jugadores").innerHTML = `<p class="vacio">No se pudieron leer los jugadores. ¿Pusiste tu email en firestore.rules?</p>`;
  }
}

async function cargarSeed() {
  const existentes = new Set(S.preguntas.map((q) => q.id));
  const nuevas = SEED.filter((q) => !existentes.has(q.id));
  if (!nuevas.length) return toast("Ya están todas cargadas.");
  if (!confirm(`Se van a cargar ${nuevas.length} votaciones. Las que ya existen no se tocan. ¿Seguimos?`)) return;
  try {
    const batch = writeBatch(db);
    nuevas.forEach(({ id, abre, cierra, ...resto }) => {
      batch.set(doc(db, "questions", id), {
        opciones: [], equipos: null, unidad: "", paso: 1, resultado: null, ...resto,
        abre: abre ? Timestamp.fromDate(new Date(abre)) : null,
        cierra: cierra ? Timestamp.fromDate(new Date(cierra)) : null,
      });
    });
    await batch.commit();
    toast(`${nuevas.length} votaciones cargadas`);
  } catch (e) { console.error(e); toast("No se pudo cargar. Revisá las reglas.", true); }
}

function slug(s) {
  return String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) + "-" + Math.random().toString(36).slice(2, 6);
}

function editorPregunta(q) {
  const nueva = !q;
  q = q || { nombre: "", tema: "Otros", periodicidad: "Bonus", descripcion: "", tipo: "opcion", opciones: [], equipos: ["", ""], unidad: "", paso: 1, puntos: { acierto: 3 }, abre: null, cierra: null, orden: 9999, resultado: null };
  const P = q.puntos || {};
  const eq = q.equipos || ["", ""];
  const r = q.resultado;
  abrirModal(`<h2 style="margin-top:0">${nueva ? "Nueva votación" : "Editar votación"}</h2>
    <label>Nombre</label><input id="e-nombre" value="${esc(q.nombre)}">
    <div class="fila">
      <div><label>Tema</label><select id="e-tema">${TEMAS.map((t) => `<option ${t === q.tema ? "selected" : ""}>${t}</option>`).join("")}</select></div>
      <div><label>Periodicidad</label><select id="e-per">${PERIODICIDADES.map((t) => `<option ${t === q.periodicidad ? "selected" : ""}>${t}</option>`).join("")}</select></div>
    </div>
    <label>Descripción</label><textarea id="e-desc">${esc(q.descripcion)}</textarea>
    <div class="fila">
      <div><label>Abre</label><input id="e-abre" type="date" value="${fechaInput(aFecha(q.abre))}"></div>
      <div><label>Cierra (incluye ese día)</label><input id="e-cierra" type="date" value="${fechaInput(aFecha(q.cierra))}"></div>
      <div><label>Orden</label><input id="e-orden" type="number" value="${q.orden ?? 9999}"></div>
    </div>
    <label>Tipo</label>
    <select id="e-tipo">
      <option value="opcion" ${q.tipo === "opcion" ? "selected" : ""}>Opción (campeón, ganador, instancia…)</option>
      <option value="numero" ${q.tipo === "numero" ? "selected" : ""}>Número (inflación, dólar, puntos…)</option>
      <option value="marcador" ${q.tipo === "marcador" ? "selected" : ""}>Marcador de una final</option>
    </select>
    <div id="e-campos"></div>
    <h3 style="margin-top:1.2rem">Resultado real</h3>
    <p class="suave chico">Cargalo cuando se sepa: los puntos se calculan solos. Dejalo vacío mientras tanto.</p>
    <div id="e-resultado"></div>
    <div class="acciones" style="margin-top:1.2rem">
      <button class="btn" id="e-guardar">Guardar</button>
      ${nueva ? "" : `<button class="btn peligro" id="e-borrar">Borrar</button>`}
    </div>`);

  const camposPorTipo = () => {
    const t = $("#e-tipo").value;
    if (t === "numero") {
      $("#e-campos").innerHTML = `<div class="fila">
        <div><label>Unidad</label><input id="e-unidad" value="${esc(q.unidad || "")}" placeholder="%, $, US$"></div>
        <div><label>Redondeo</label><input id="e-paso" type="number" step="any" value="${q.paso || 1}"></div></div>
        <div class="fila"><div><label>Pts acierto exacto</label><input id="e-p1" type="number" value="${P.exacto ?? 3}"></div>
        <div><label>Pts al más cercano (si nadie acierta)</label><input id="e-p2" type="number" value="${P.cercano ?? 1}"></div></div>`;
      $("#e-resultado").innerHTML = `<input id="e-res" type="number" step="any" value="${typeof r === "number" ? r : ""}">`;
    } else if (t === "opcion") {
      $("#e-campos").innerHTML = `<label>Opciones (una por línea; vacío = respuesta libre)</label>
        <textarea id="e-opciones">${esc((q.opciones || []).join("\n"))}</textarea>
        <label>Pts por acierto</label><input id="e-p1" type="number" value="${P.acierto ?? 3}">`;
      $("#e-resultado").innerHTML = `<input id="e-res" value="${typeof r === "string" ? esc(r) : ""}" placeholder="Escribilo igual que la opción">`;
    } else {
      $("#e-campos").innerHTML = `<div class="fila"><div><label>Equipo 1</label><input id="e-eqa" value="${esc(eq[0] || "")}"></div>
        <div><label>Equipo 2</label><input id="e-eqb" value="${esc(eq[1] || "")}"></div></div>
        <div class="fila"><div><label>Pts resultado exacto</label><input id="e-p1" type="number" value="${P.exacto ?? 3}"></div>
        <div><label>Pts solo ganador</label><input id="e-p2" type="number" value="${P.ganador ?? 1}"></div></div>`;
      const rv = r && typeof r === "object" ? r : {};
      $("#e-resultado").innerHTML = `<div class="fila"><div><label>Goles equipo 1</label><input id="e-ra" type="number" value="${rv.a ?? ""}"></div>
        <div><label>Goles equipo 2</label><input id="e-rb" type="number" value="${rv.b ?? ""}"></div>
        <div><label>Campeón</label><input id="e-rg" value="${esc(rv.ganador || "")}" placeholder="Nombre exacto del equipo"></div></div>`;
    }
  };
  camposPorTipo();
  $("#e-tipo").onchange = camposPorTipo;

  $("#e-guardar").onclick = async () => {
    const tipo = $("#e-tipo").value;
    const data = {
      nombre: $("#e-nombre").value.trim(),
      tema: $("#e-tema").value,
      periodicidad: $("#e-per").value,
      descripcion: $("#e-desc").value.trim(),
      tipo,
      abre: tsDesdeInput($("#e-abre").value, false),
      cierra: tsDesdeInput($("#e-cierra").value, true),
      orden: Number($("#e-orden").value) || 9999,
      opciones: [], equipos: null, unidad: "", paso: 1, resultado: null,
    };
    if (!data.nombre) return toast("Falta el nombre.", true);
    if (data.abre && data.cierra && data.cierra < data.abre) return toast("La fecha de cierre es anterior a la de apertura.", true);
    if (tipo === "numero") {
      data.unidad = $("#e-unidad").value.trim();
      data.paso = Number($("#e-paso").value) || 1;
      data.puntos = { exacto: Number($("#e-p1").value) || 0, cercano: Number($("#e-p2").value) || 0 };
      const v = $("#e-res").value.trim();
      data.resultado = v === "" ? null : Number(v);
    } else if (tipo === "opcion") {
      data.opciones = $("#e-opciones").value.split("\n").map((s) => s.trim()).filter(Boolean);
      data.puntos = { acierto: Number($("#e-p1").value) || 0 };
      data.resultado = $("#e-res").value.trim() || null;
    } else {
      data.equipos = [$("#e-eqa").value.trim() || "Equipo 1", $("#e-eqb").value.trim() || "Equipo 2"];
      data.puntos = { exacto: Number($("#e-p1").value) || 0, ganador: Number($("#e-p2").value) || 0 };
      const a = $("#e-ra").value, b = $("#e-rb").value, g = $("#e-rg").value.trim();
      data.resultado = a !== "" && b !== "" && g ? { a: Number(a), b: Number(b), ganador: g } : null;
    }
    try {
      await setDoc(doc(db, "questions", nueva ? slug(data.nombre) : q.id), data);
      cerrarModal(); toast("Guardado");
    } catch (e) { console.error(e); toast("No se pudo guardar. ¿Tu email está en firestore.rules?", true); }
  };
  const borrar = $("#e-borrar");
  if (borrar) borrar.onclick = async () => {
    if (!confirm(`¿Borrar "${q.nombre}"? Los votos quedan guardados pero no se van a ver.`)) return;
    try { await deleteDoc(doc(db, "questions", q.id)); cerrarModal(); toast("Borrada"); }
    catch (e) { console.error(e); toast("No se pudo borrar.", true); }
  };
}
