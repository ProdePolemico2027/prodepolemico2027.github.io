// Votaciones iniciales de 2027, tomadas de la planilla.
// Se cargan desde el panel de admin con "Cargar votaciones 2027".
// Después se editan desde el panel (fechas, opciones, puntajes, resultados).

const TZ = "-03:00";
export const desde = (y, m, d) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}T00:00:00${TZ}`;
export const hasta = (y, m, d) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}T23:59:59${TZ}`;

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

const INSTANCIAS_FUTBOL = ["Fase de grupos", "Octavos de final", "Cuartos de final", "Semifinales", "Final (subcampeón)", "Campeón"];
const INSTANCIAS_BASQUET = ["Primera fase", "Segunda fase", "Cuartos de final", "Semifinales", "Final (subcampeón)", "Campeón"];
const INSTANCIAS_RUGBY = ["Fase de grupos", "Octavos de final", "Cuartos de final", "Semifinales", "Final (subcampeón)", "Campeón"];

function inflaciones() {
  const lista = [];
  for (let m = 1; m <= 11; m++) {
    const mesDato = m === 1 ? "diciembre 2026" : `${MESES[m - 2]} 2027`;
    lista.push({
      id: `inflacion-${String(m).padStart(2, "0")}`,
      nombre: `Inflación de ${mesDato}`,
      tema: "Economía",
      periodicidad: "Mensual",
      descripcion: `IPC de ${mesDato} según INDEC. Se vota del 1 al 10 de ${MESES[m - 1]}, antes de que se publique el dato.`,
      tipo: "numero",
      unidad: "%",
      paso: 0.1,
      puntos: { exacto: 3, cercano: 1 },
      abre: desde(2027, m, 1),
      cierra: hasta(2027, m, 10),
      orden: m * 100,
    });
  }
  return lista;
}

export const SEED = [
  ...inflaciones(),
  {
    id: "dolar-30-11", nombre: "Dólar al 30/11/27", tema: "Economía", periodicidad: "Anual",
    descripcion: "Dólar oficial a fin de noviembre (redondeado a la decena). Se vota hasta el 31/01.",
    tipo: "numero", unidad: "$", paso: 10, puntos: { exacto: 10, cercano: 3 },
    abre: desde(2027, 1, 1), cierra: hasta(2027, 1, 31), orden: 210,
  },
  {
    id: "bitcoin-30-11", nombre: "Bitcoin al 30/11/27", tema: "Economía", periodicidad: "Anual",
    descripcion: "Precio del Bitcoin en USD a fin de noviembre (redondeado a la decena). Se vota hasta el 31/01.",
    tipo: "numero", unidad: "US$", paso: 10, puntos: { exacto: 10, cercano: 3 },
    abre: desde(2027, 1, 1), cierra: hasta(2027, 1, 31), orden: 220,
  },
  {
    id: "tabla-anual", nombre: "Fútbol argentino: campeón de la tabla anual", tema: "Deportes", periodicidad: "Anual",
    descripcion: "Equipo que termina primero en la tabla anual del fútbol argentino. Se vota hasta el 28/02.",
    tipo: "opcion", opciones: [], puntos: { acierto: 10 },
    abre: desde(2027, 1, 1), cierra: hasta(2027, 2, 28), orden: 230,
  },
  {
    id: "copa-argentina", nombre: "Fútbol argentino: campeón de la Copa Argentina", tema: "Deportes", periodicidad: "Anual",
    descripcion: "Equipo que gana la Copa Argentina. Se vota hasta el 28/02.",
    tipo: "opcion", opciones: [], puntos: { acierto: 10 },
    abre: desde(2027, 1, 1), cierra: hasta(2027, 2, 28), orden: 240,
  },
  {
    id: "oscar-pelicula", nombre: "Óscar: mejor película", tema: "Entretenimiento", periodicidad: "Evento",
    descripcion: "Qué película gana el Óscar a mejor película. Se vota con las nominadas ya anunciadas (21/01), hasta el 28/02. La ceremonia es el 14/03.",
    tipo: "opcion", opciones: [], puntos: { acierto: 3 },
    abre: desde(2027, 1, 22), cierra: hasta(2027, 2, 28), orden: 250,
  },
  {
    id: "f1-piloto", nombre: "F1: piloto campeón", tema: "Deportes", periodicidad: "Anual",
    descripcion: "Piloto que gana el campeonato de F1. Se vota hasta el 10/03.",
    tipo: "opcion", opciones: [], puntos: { acierto: 10 },
    abre: desde(2027, 2, 1), cierra: hasta(2027, 3, 10), orden: 310,
  },
  {
    id: "f1-equipo", nombre: "F1: equipo campeón", tema: "Deportes", periodicidad: "Anual",
    descripcion: "Equipo que gana el campeonato de constructores de F1. Se vota hasta el 10/03.",
    tipo: "opcion", opciones: [], puntos: { acierto: 10 },
    abre: desde(2027, 2, 1), cierra: hasta(2027, 3, 10), orden: 320,
  },
  {
    id: "f1-colapinto", nombre: "F1: puntos de Colapinto", tema: "Deportes", periodicidad: "Anual",
    descripcion: "Cantidad total de puntos que suma Colapinto en el campeonato de F1. Se vota hasta el 10/03.",
    tipo: "numero", unidad: "", paso: 1, puntos: { exacto: 10, cercano: 3 },
    abre: desde(2027, 2, 1), cierra: hasta(2027, 3, 10), orden: 330,
  },
  {
    id: "francia", nombre: "Elecciones: presidencial de Francia", tema: "Política", periodicidad: "Evento",
    descripcion: "Quién gana la presidencia. Se vota una sola vez, antes de la primera vuelta (18/04).",
    tipo: "opcion", opciones: [], puntos: { acierto: 3 },
    abre: desde(2027, 4, 1), cierra: hasta(2027, 4, 17), orden: 410,
  },
  {
    id: "bafta-juego", nombre: "BAFTA Games Awards: mejor juego", tema: "Entretenimiento", periodicidad: "Evento",
    descripcion: "Qué videojuego gana el BAFTA a mejor juego. Se vota con los nominados ya anunciados (11/03), hasta el 13/04. La ceremonia es el 14/04 en Londres.",
    tipo: "opcion", opciones: [], puntos: { acierto: 3 },
    abre: desde(2027, 3, 12), cierra: hasta(2027, 4, 13), orden: 420,
  },
  {
    id: "champions", nombre: "Champions League: campeón", tema: "Deportes", periodicidad: "Evento",
    descripcion: "Se vota con los finalistas definidos, hasta el 31/05. El partido es el 5/6 en Madrid. Cargá los finalistas en el panel antes de abrirla.",
    tipo: "marcador", equipos: ["Finalista 1", "Finalista 2"], puntos: { exacto: 3, ganador: 1 },
    abre: desde(2027, 5, 1), cierra: hasta(2027, 5, 31), orden: 510,
  },
  {
    id: "apertura", nombre: "Fútbol argentino: campeón del Torneo Apertura", tema: "Deportes", periodicidad: "Evento",
    descripcion: "Se vota cuando se definen los cruces de octavos de final. Ajustá las fechas en el panel.",
    tipo: "opcion", opciones: [], puntos: { acierto: 3 },
    abre: desde(2027, 5, 1), cierra: hasta(2027, 5, 31), orden: 520,
  },
  {
    id: "mundial-fem-campeon", nombre: "Mundial femenino: campeón", tema: "Deportes", periodicidad: "Evento",
    descripcion: "Quién gana el Mundial Femenino (Brasil, del 24/06 al 25/07). Se vota una sola vez, hasta el 15/06.",
    tipo: "opcion", opciones: [], puntos: { acierto: 3 },
    abre: desde(2027, 6, 1), cierra: hasta(2027, 6, 15), orden: 610,
  },
  {
    id: "mundial-fem-argentina", nombre: "Mundial femenino: Argentina", tema: "Deportes", periodicidad: "Evento",
    descripcion: "Hasta qué instancia llega Argentina (Grupo C con España, Australia y Malaui). Se vota una sola vez, hasta el 15/06.",
    tipo: "opcion", opciones: INSTANCIAS_FUTBOL, puntos: { acierto: 3 },
    abre: desde(2027, 6, 1), cierra: hasta(2027, 6, 15), orden: 620,
  },
  {
    id: "basquet-campeon", nombre: "Mundial de básquet: campeón", tema: "Deportes", periodicidad: "Evento",
    descripcion: "Quién gana el Mundial de Básquet (Qatar, del 27/08 al 12/09). Se vota una sola vez, hasta el 15/08.",
    tipo: "opcion", opciones: [], puntos: { acierto: 3 },
    abre: desde(2027, 8, 1), cierra: hasta(2027, 8, 15), orden: 810,
  },
  {
    id: "basquet-argentina", nombre: "Mundial de básquet: Argentina", tema: "Deportes", periodicidad: "Evento",
    descripcion: "Hasta qué instancia llega Argentina en el Mundial de Básquet. Se vota una sola vez, hasta el 15/08.",
    tipo: "opcion", opciones: INSTANCIAS_BASQUET, puntos: { acierto: 3 },
    abre: desde(2027, 8, 1), cierra: hasta(2027, 8, 15), orden: 820,
  },
  {
    id: "rugby-campeon", nombre: "Mundial de rugby: campeón", tema: "Deportes", periodicidad: "Evento",
    descripcion: "Quién gana el Mundial de Rugby (Australia, del 01/10 al 13/11). Se vota una sola vez, hasta el 15/09.",
    tipo: "opcion", opciones: [], puntos: { acierto: 3 },
    abre: desde(2027, 9, 1), cierra: hasta(2027, 9, 15), orden: 910,
  },
  {
    id: "rugby-pumas", nombre: "Mundial de rugby: Pumas", tema: "Deportes", periodicidad: "Evento",
    descripcion: "Hasta qué instancia llegan los Pumas en el Mundial de Rugby. Se vota una sola vez, hasta el 15/09.",
    tipo: "opcion", opciones: INSTANCIAS_RUGBY, puntos: { acierto: 3 },
    abre: desde(2027, 9, 1), cierra: hasta(2027, 9, 15), orden: 920,
  },
  {
    id: "presidencial-argentina", nombre: "Elecciones: presidencial de Argentina", tema: "Política", periodicidad: "Evento",
    descripcion: "Quién gana la presidencia. Se vota con las listas definidas, hasta el 15/10. La elección es el 24/10.",
    tipo: "opcion", opciones: [], puntos: { acierto: 3 },
    abre: desde(2027, 10, 1), cierra: hasta(2027, 10, 15), orden: 1010,
  },
  {
    id: "libertadores", nombre: "Copa Libertadores: campeón", tema: "Deportes", periodicidad: "Evento",
    descripcion: "Se vota con los finalistas definidos. Ajustá las fechas en el panel.",
    tipo: "opcion", opciones: [], puntos: { acierto: 3 },
    abre: desde(2027, 11, 1), cierra: hasta(2027, 11, 20), orden: 1110,
  },
  {
    id: "italia", nombre: "Elecciones: Italia", tema: "Política", periodicidad: "Evento",
    descripcion: "Partido más votado en las elecciones generales. Se vota una sola vez, antes de la elección. Fecha a confirmar.",
    tipo: "opcion", opciones: [], puntos: { acierto: 3 },
    abre: null, cierra: null, orden: 1200,
  },
];
