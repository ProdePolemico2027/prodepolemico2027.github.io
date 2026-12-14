// Cálculo de puntos. Todo se calcula en el navegador a partir de las
// votaciones (questions) y los votos, así que cambiar un resultado en el
// panel de admin recalcula la tabla sola.

export function decimales(paso) {
  const s = String(paso);
  return s.includes(".") ? s.split(".")[1].length : 0;
}

export function redondear(valor, paso = 1) {
  const n = Number(valor);
  if (!Number.isFinite(n)) return null;
  const p = Number(paso) || 1;
  return Number((Math.round(n / p) * p).toFixed(decimales(p)));
}

export function normalizar(texto) {
  return String(texto ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export function tieneResultado(q) {
  const r = q.resultado;
  if (r === null || r === undefined || r === "") return false;
  if (q.tipo === "marcador") return r && r.a !== undefined && r.b !== undefined && r.ganador;
  return true;
}

// Devuelve { [uid]: puntos } para una votación con resultado cargado.
export function puntuar(q, votos) {
  const puntos = {};
  if (!tieneResultado(q)) return puntos;
  const P = q.puntos || {};

  if (q.tipo === "numero") {
    const paso = q.paso || 1;
    const real = redondear(q.resultado, paso);
    const validos = votos.filter((v) => redondear(v.valor, paso) !== null);
    const exactos = validos.filter((v) => redondear(v.valor, paso) === real);
    if (exactos.length) {
      exactos.forEach((v) => (puntos[v.uid] = P.exacto ?? 0));
    } else if (validos.length && P.cercano) {
      const dif = (v) => Math.abs(redondear(v.valor, paso) - real);
      const min = Math.min(...validos.map(dif));
      validos
        .filter((v) => Math.abs(dif(v) - min) < 1e-9)
        .forEach((v) => (puntos[v.uid] = P.cercano));
    }
  } else if (q.tipo === "opcion") {
    const real = normalizar(q.resultado);
    votos.forEach((v) => {
      if (normalizar(v.valor) === real) puntos[v.uid] = P.acierto ?? 0;
    });
  } else if (q.tipo === "marcador") {
    const r = q.resultado;
    votos.forEach((v) => {
      const x = v.valor || {};
      const mismoGanador = normalizar(x.ganador) === normalizar(r.ganador);
      const exacto = mismoGanador && Number(x.a) === Number(r.a) && Number(x.b) === Number(r.b);
      if (exacto) puntos[v.uid] = P.exacto ?? 0;
      else if (mismoGanador) puntos[v.uid] = P.ganador ?? 0;
    });
  }
  return puntos;
}

export function puntajeMaximo(q) {
  const P = q.puntos || {};
  if (q.tipo === "numero") return P.exacto ?? 0;
  if (q.tipo === "opcion") return P.acierto ?? 0;
  if (q.tipo === "marcador") return P.exacto ?? 0;
  return 0;
}

export function textoPuntaje(q) {
  const P = q.puntos || {};
  if (q.tipo === "numero") {
    const paso = q.paso && q.paso !== 1 ? ` (redondeado a ${q.paso})` : "";
    return `Acierto exacto${paso}: ${P.exacto} pts. Si nadie acierta, ${P.cercano} pts a quien/es más se acerquen.`;
  }
  if (q.tipo === "opcion") return `Acierto: ${P.acierto} pts.`;
  if (q.tipo === "marcador") return `Resultado exacto: ${P.exacto} pts. Solo el ganador: ${P.ganador} pt${P.ganador === 1 ? "" : "s"}.`;
  return "";
}

export function textoValor(q, valor) {
  if (valor === null || valor === undefined || valor === "") return "—";
  if (q.tipo === "marcador") {
    const [A, B] = q.equipos || ["Equipo A", "Equipo B"];
    return `${A} ${valor.a} - ${valor.b} ${B} · gana ${valor.ganador}`;
  }
  if (q.tipo === "numero") {
    const n = Number(valor);
    const txt = n.toLocaleString("es-AR", { maximumFractionDigits: decimales(q.paso || 1) });
    return q.unidad ? `${q.unidad === "%" ? txt + "%" : q.unidad + " " + txt}` : txt;
  }
  return String(valor);
}
