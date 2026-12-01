# Hoja de ruta del editor — decisiones y pendientes (actualizado el 01/12/2026)

Este documento es el punto de arranque de la próxima sesión. Lo ya hecho está en `DESIGN.md` (secciones 3b a 3e);
acá van **lo decidido que todavía no se hizo** (el bloque A ya está hecho, ver sección 1), el orden de trabajo y lo que falta medir. Quien decide es Rodrigo.

## 1. Estado al cierre (todo en producción, `main` = `f6de63a`)

Hecho el 28 y 29/11/2026: layout para netbook (min-height 420, categorías compactas, scroll en Disfraces/Sonidos),
panel de Objetos compacto, pantalla de carga, íconos y logo propios, modos viejos de Scratch y Caturday eliminados,
reproductor liviano de `/jugar/:id` (`jugar.js`, 3,2 MB vs 5,1), solo inglés y español de España (`es`) en el
build, `cat-blocks` fuera, 48 suites, 333 tests, panel de bloques plegable (clic en la categoría elegida), identidad de
marca (barra azul marino con línea amarilla, logo `</>`, pestañas con íconos Lucide, modo oscuro en tonos de la
marca), botón amarillo "Guardar ahora" y estado "✓ Guardado", chevroncito del pliegue. Detalle de cada cosa en `DESIGN.md`.

Hecho el 30/11/2026 (bloque A, detalle en `DESIGN.md` 3e): fondo gris claro en proyectos nuevos, tamaño de bloques
a elección (chico/normal/grande), borrador local con aviso "Recuperar borrador" y modo proyector.

## 2. Decisiones tomadas (no volver a discutirlas sin motivo)

- **El layout de Scratch no se cambia** (lo conocen chicos y docentes); se cambia la piel. No se tocan los colores
  de las categorías de bloques, la forma de los bloques, la proporción 4:3 del escenario ni el gato por defecto.
- **Idiomas:** solo `en` y `es` (España). `es-419` quedó afuera a pedido de Rodrigo.
- **Autoguardado periódico desactivado a propósito** (desde 07/08/2026): se guarda con "Guardar ahora" o `Cmd/Ctrl+S`.
- **Fondo del escenario para proyectos NUEVOS: gris muy claro** (≈ `#ECEEF2`), **igual en modo claro y oscuro**.
  - Solo afecta a proyectos nuevos; los existentes no cambian. **No** se ata el lienzo al tema (el fondo es parte del
    proyecto y bloques como "tocando el color…" dependen de él).
  - El **marco alrededor del escenario NO se vuelve gris** (con lienzo gris y marco gris el borde se pierde): queda
    como está, con los colores de la marca según el tema.
  - Dónde: el fondo por defecto sale de `src/lib/default-project/cd21514d0531fdffb22204e0ec5ed84a.svg`.
    **Ojo:** el nombre del archivo es su md5; al cambiar el contenido hay que recalcular el md5 y actualizar las
    referencias (`index.js`, `project-data.js`).
- **Modo libre y modo plantilla:**
  - **Proyecto libre** (el alumno empieza sin plantilla): todos los bloques, como hoy.
  - **Plantilla del docente/admin:** solo se ven los bloques que ella eligió. Los bloques que la plantilla ya trae
    armados se ven siempre, estén o no habilitados.
  - **Decisión 1:** la configuración de bloques de la plantilla se **lee en vivo** al abrir el proyecto (no se copia
    al clon): si la docente habilita un bloque que faltaba, los alumnos lo ven al reabrir. *(Confirmar al planificar
    que el proyecto del alumno guarda de qué plantilla viene.)*
  - **Decisión 2:** el alumno **no** puede mostrar todos los bloques, salvo que la docente lo active.
  - **Decisión 3:** las **extensiones** también se limitan; se muestran solo si la docente las habilita (lápiz, video,
    Makey Makey, etc.). Si resultara muy complejo, queda el botón de extensiones siempre visible (no cambia el resto).
  - **Cómo se eligen:** dentro del editor, en modo docente/admin, con la paleta completa y una casilla en cada
    categoría y bloque, más atajos ("solo Movimiento y Eventos"). Lo que ella ve es lo que verá el alumno.
- **Plantilla con reto — POSPUESTA (decisión de Rodrigo, 01/12/2026):** se deja como mejora futura. Rodrigo la ve
  útil para trabajo autónomo sin asistencia, y en la academia siempre hay una docente (presencial u online) que mira
  el código y dice si está bien. Se retoma cuando se use más el editor en un curso y se vea que hace falta de verdad
  (o que con que la docente vea lo construido alcanza). Lo que sigue es el diseño original, sin tocar.
  (ideas 1, 2 y 7 son un solo sistema): bloques disponibles + pasos del reto + bloques
  esperados. Los pasos se marcan solos cuando el alumno usa los bloques esperados (conectados a un sombrero), y al
  cumplirlos y apretar la bandera verde hay una **celebración**. **Límite aceptado:** verifica *qué bloques usó*, no
  que el resultado sea correcto; alcanza para los primeros niveles. Validar resultados (posición, un valor) es una
  etapa posterior. El panel de pasos se vincula a las Misiones de la plataforma (ya existe un componente
  `task-mission` en el editor, antes `task-banner`).

## 3. Orden de trabajo propuesto (una tarea por vez; Rodrigo aprueba cada una antes de subir)

**A. Rápidas, solo editor, sin API — HECHO el 30/11/2026** (fondo gris claro, tamaño de bloques, borrador
local, modo proyector). Pendiente menor: el botón de modo proyector lo ve cualquier usuario; restringirlo a la
docente cuando exista forma de distinguirla.

**B. Plantillas con bloques habilitados** (toca la API de la plataforma, repo `coders-academy-platform`)
5. Plan primero (`/feature` en la plataforma): modelo de datos de la plantilla (probable campo JSON en la plantilla;
   es una columna nueva en una tabla existente, así que la RLS ya aplica), endpoints, y cómo lee el editor la
   configuración en vivo. Después implementar **API primero, editor después**.
   **Plan aprobado el 30/11/2026** (pasos con commit y aprobación propios: 1 API → 2 filtro + lectura del alumno →
   3 casillas de la docente y `armedBlocks` → 4 extensiones → 5 reto). Contrato:
   - Columna `ScratchTemplate.blockConfig Json?` (`null` = todos los bloques; las plantillas viejas no cambian).
     Forma: `{version: 1, blocks: [opcodes], extensions: [ids], armedBlocks: [opcodes], allowShowAll: bool}`.
     Lista de permitidos. `armedBlocks` lo calcula el editor al guardar la plantilla (opcodes usados en su
     `projectJson`). Una categoría se ve si tiene algún bloque habilitado.
   - Sin endpoints nuevos: `PATCH /admin/scratch-templates/:id` acepta `blockConfig` (PATCH aparte del guardado del
     proyecto); `GET /scratch-projects/:studentId/:projectId` lo devuelve leído en vivo de `sourceTemplate`.
   - Es una restricción de interfaz, no de seguridad (un `.sb3` importado puede traer otros bloques).
   - Decisiones: (1) los bloques armados también aparecen en la paleta; (2) plantilla desactivada o borrada → el
     proyecto del alumno queda libre; (3) `allowShowAll` = chip "Mostrar todos los bloques" sobre la paleta, solo si
     está activado; (4) extensiones filtradas en el paso 4, y si se complica queda el botón siempre visible;
     (5) Variables y Mis bloques con un solo interruptor por categoría; (6) edita cualquier docente/admin.
   - **Paso 2 del editor HECHO el 30/11/2026** (filtro + lectura del alumno, detalle en `DESIGN.md` 3e); falta ver
     la paleta filtrada de punta a punta cuando la API devuelva `blockConfig`. Variables/Mis bloques se habilitan con
     su id (`variables`, `myBlocks`) dentro de `blocks`; un config sin bloques se ignora.
   - **Paso 1 (API) HECHO y en producción. Paso 3 del editor HECHO el 01/12/2026** (ventana "Bloques habilitados",
     vista "como alumno" y `armedBlocks` al guardar; detalle en `DESIGN.md` 3e). Probado de punta a punta con una
     plantilla real y un alumno real.
6. **HECHO (01/12/2026): el bloque B está completo en el editor.** El filtro de la paleta, la interfaz de casillas, el
   ícono "Mostrar todos los bloques" del alumno y las extensiones habilitadas por plantilla (paso 4: casillas en la
   ventana de la docente, biblioteca y botón "Añadir extensión" filtrados). Probado con la API de producción;
   pendiente la prueba con un alumno asignado y, para las extensiones de dispositivo, con hardware real.
7. ~~Panel de reto con pasos y bloques esperados + celebración.~~ **Pospuesto** (ver sección 2): mejora futura si
   el uso en cursos lo pide.

**B2. Mejoras anotadas tras probar el paso 3 (01/12/2026, a pedido de Rodrigo; cada una con su `/feature`):**
- ~~**Acceso rápido a "Tareas asignadas"**~~ **HECHO el 01/12/2026** (botón "🎯 Tareas" en la barra, detalle en
  `DESIGN.md` 3e). Pendiente menor: no existe un estado "terminada"; el número cuenta las tareas **sin empezar**.
  Si se quiere contar las sin terminar, hace falta que la API guarde ese estado.
- ~~**Franja de la tarea**~~ **HECHO el 01/12/2026**: la franja fija de 44 px se quitó y la misión pasó a un botón
  "📋 Misión" de la barra (detalle en `DESIGN.md` 3e). Pendiente: medirlo en una netbook real (1366x590).
- **Uso de relato y misión:** Rodrigo duda si conviene que el alumno los lea en el editor o que la docente los
  explique en vivo (TV o pantalla compartida) y el editor quede más liviano. Probar en clase real antes de decidir; el
  modo proyector ya existe. Alternativa: hacer el botón/panel opcional por plantilla (exige una columna nueva en la
  API). El panel se abre solo la primera vez por tarea; si los chicos no leen la misión, evaluar algo más visible.
- **Textos de los bloques en la ventana de la docente:** los dos "girar" se leen igual; sumar ↻ / ↺.

**C. Después:** ayuda por bloque en castellano (una frase al pasar el mouse), QR en "Compartir" de `/jugar/:id`,
nombres de archivo con hash en el build (cada deploy obliga hoy a las netbooks a bajar todo de nuevo).

## 4. Falta medir (Rodrigo, con equipos reales)

- **Netbook de un alumno:** modelo, sistema, resolución real y escala de Windows, tiempo de primera carga, si todo
  entra sin scroll, qué se siente apretado (Objetos, bloques, letras), arrastrar bloques con su mouse/trackpad.
- **Celular con datos móviles** (wifi apagado, pestaña de incógnito): segundos hasta ver y poder jugar
  `https://crear.codersacademy.com.ar/jugar/cmwzn24gk000c01qjnibp2fof`, primera y segunda vez. Criterio: ≤ 8 s no se
  hace nada; 8–15 s se anota; > 15 s se evalúa más recorte. El 29/11 una descarga desde la Mac fue muy lenta
  (≈ 75 KB/s) por un problema de red momentáneo, no del código.
- Probar en una netbook real las herramientas nuevas: las "A" de tamaño de bloques (¿0.6 es legible?), el
  modo proyector con un proyector de verdad y el aviso de borrador tras cerrar la pestaña.
- Seguimos sin ver en un equipo real: el botón "Guardar ahora"/"Guardado" con una plantilla ya guardada, y `›` con el
  panel plegado en el editor completo (solo probado en la página local de bloques).

## 5. Cómo trabajar y probar en local

- `npm ci` (ya hay `node_modules` en la Mac de Rodrigo). Build: `API_URL=https://coders-academy-api.onrender.com/api/v1 CI=1 npm run build`
  (~17 s). Sin `API_URL`, el build apunta a `localhost:3001`.
- Servidor de desarrollo: `API_URL=... CI=1 npm start` → `http://localhost:8601`. **Cuidado:** usa la API de producción
  con datos reales; crear una plantilla y arrastrar un bloque puede guardar un proyecto de prueba. Si queda uno, borrarlo
  desde "Mis plantillas".
- Páginas de prueba **sin login ni datos** (solo en `npm start`): `/blocks-only.html` (solo la paleta y el área de
  código) y `/player.html` ("See inside" abre el editor completo; no pasa el logo, así que se ve una imagen rota; y
  no quitan la pantalla de carga: `document.getElementById('boot-splash').remove()`).
- Tests: `npx jest test/unit` (50 suites, 363 tests). Lint: quedan errores previos en `render-gui.jsx` y `public-player.jsx` que no
  son de lo nuevo; lo que se toque debe pasar `npx eslint`.
- Un servidor viejo en el puerto 8601 hace que uno nuevo falle con `EADDRINUSE` y se sigan viendo cambios viejos:
  `lsof -ti :8601 | xargs kill`.

## 6. Trampas ya encontradas (no repetir)

- **Un comentario XML con dos guiones seguidos (`--`) rompe el SVG entero** (la imagen no se dibuja). No escribir
  `--brand-yellow` dentro de un comentario de un `.svg`.
- Al arrastrar un bloque en el editor real de producción se guardó un proyecto de prueba en la cuenta de Rodrigo. No
  interactuar con datos de producción sin avisar.
- Los íconos que se cargan como `<img>` no heredan `currentColor`: llevan el color fijo en el SVG.
- No quitar `visibility: hidden` del flyout plegado por `hide()`: `hide()` borra sus bloques.
- Los tests de Jest viejos de este fork asumían el flujo de guardado/carga original de Scratch; si algo vuelve a
  fallar, revisar primero que el test refleje las decisiones de arriba (autoguardado desactivado, `fetch` a la API).
