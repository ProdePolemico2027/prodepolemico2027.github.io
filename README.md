# Prode 2027

Juego anual de pronósticos con amigos: inflación, dólar, elecciones, Mundiales, Champions y más.
Es un sitio estático para GitHub Pages que usa Firebase para el login con Google y para guardar los votos.

## Qué hace

- **Votar:** cada jugador ve las votaciones abiertas, carga su pronóstico y lo puede cambiar hasta que cierra.
- **Calendario:** todas las votaciones del año agrupadas por mes.
- **Tabla:** ranking con podio, puntos por tema y aciertos. Se recalcula sola cuando cargás un resultado.
- **Detalle:** cuando una votación cierra, todos ven qué votó cada uno y cuántos puntos sacó.
- **Admin (solo vos):** aprobar jugadores, crear y editar votaciones (fechas, opciones, puntajes) y cargar resultados.

Tipos de votación:

| Tipo | Ejemplo | Puntaje |
| --- | --- | --- |
| Número | Inflación, dólar, Bitcoin, puntos de Colapinto | Exacto (con redondeo) o, si nadie acierta, puntos al/los más cercano/s |
| Opción | Campeones, elecciones, hasta dónde llega Argentina | Acierto |
| Marcador | Final de la Champions | Resultado exacto + ganador, o solo ganador |

## Configuración

- **Sitio:** https://nalvarez102.github.io/prode-2027/ (GitHub Pages, rama `main`).
- **Firebase:** proyecto `prode-2027`, con login de Google, Firestore en São Paulo y las reglas de `firestore.rules` ya publicadas.
- **Admin:** nalvarez102@gmail.com (en `js/firebase-config.js` y en `firestore.rules`). Para sumar otro admin, agregá su email en los dos lugares y volvé a publicar las reglas en la consola de Firebase.

### Para arrancar
1. Entrá al sitio con tu cuenta de Google.
2. Andá a **Admin**, aprobate como jugador y tocá **Cargar votaciones 2027**.
3. Pasale el link a tus amigos. Cuando entren con Google, aparecen en Admin para que los apruebes.

## Durante el año

- **Cargar un resultado:** Admin → tocá la votación → "Resultado real" → Guardar. En las de opción, escribilo igual que la opción (no importan mayúsculas ni acentos).
- **Votaciones con finalistas:** antes de que abran (Champions, Libertadores, Apertura), editá las opciones o los equipos y ajustá las fechas.
- **Bonus o votaciones nuevas:** Admin → "+ Nueva votación".
- **Seguridad:** las reglas de Firestore no dejan votar fuera de fecha, ni ver los votos de los demás antes del cierre, ni que nadie que no seas vos edite votaciones o apruebe jugadores.

## Archivos

```
index.html            página única
css/styles.css        estilos
js/firebase-config.js tu configuración (Firebase + admin)
js/app.js             la app: login, votar, tabla, calendario, admin
js/scoring.js         cálculo de puntos
js/seed.js            votaciones iniciales 2027 (las de la planilla)
firestore.rules       reglas de seguridad para pegar en Firebase
```
