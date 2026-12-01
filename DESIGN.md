# DESIGN.md — editor de Coders Academy

Fuente de verdad de **medidas, escala y estilo** del editor (fork de `scratch-gui`). Léelo antes de
agregar o agrandar cualquier componente. Complementa a `CLAUDE.md` (arquitectura) y a
`docs/ui-scale-guidelines.md` (análisis comparativo contra Scratch, Educabot y mBlock, 14/08/2026).

> **Estado (29/11/2026):** todo lo de las secciones 3b a 3e está **en producción**. **[MEDIDO]** = hecho
> observado; **[DECIDIDO]** = aprobado por Rodrigo; **[PROPUESTO]** = espera su OK. Las decisiones que
> todavía no se implementaron (plantillas con bloques habilitados, fondo gris, retos) y el orden de trabajo
> están en **`docs/ROADMAP.md`**: empezar por ahí.

## 0. Alcance de dispositivos [DECIDIDO]

- **Editor** (`/docente`, alumnos, todo lo que tiene login o código): netbook 11,6", notebook y monitor.
  **No se diseña para celular.**
- **Proyectos publicados** (`/jugar/:id`): tiene que verse bien en netbook, pantallas grandes **y celular**
  (vertical y horizontal). Es la única parte del editor que contempla mobile (ver `CLAUDE.md`,
  "Vista pública `/jugar/:id`").

## 1. Pantallas objetivo

| Equipo | Pantalla | Viewport útil del navegador (CSS px) | Prioridad |
|---|---|---|---|
| Netbook del alumno, 11,6" | 1366×768 (a confirmar con el modelo real) | ~1366×590 al 100 %; ~1100×443 si Windows escala al 125 % | **Máxima**: manda el diseño |
| Notebook del docente | ~1366×768 a 1920×1080 | 1366×590 a 1920×~950 | Alta |
| Mac / monitor | 1512×982 a 1920×1080 o más | amplio | Debe verse bien, no condiciona |

- "Viewport útil" = pantalla menos barra de pestañas y de direcciones (~178 px de alto en Chrome/Edge).
  **F11 (pantalla completa) devuelve ~100 px de alto**: es el parche inmediato para clase.
- Chrome y Edge usan el mismo motor (Chromium) y se ven igual: no hay navegador "mejor" para el editor.
  Si las netbooks son Chromebooks, es Chrome sí o sí.
- **Piso de diseño [PROPUESTO]: 1024×440 de viewport útil.** Todo lo importante (paleta, área de código,
  escenario, lista de objetos y botones de agregar) tiene que verse **sin scroll de la página**.
  Si no entra, scrollea el panel que corresponda, nunca la página.

## 2. Medidas actuales [MEDIDO, 28/11/2026]

Barra superior 48 px · pestañas 44 px (`$stage-menu-height`) · barra de categorías 80 px de ancho ·
paleta (flyout) ~250 px · escenario 410×308 px · panel de objetos 351×232 px (`1366×768`).

**Problema raíz:** `src/playground/index.css` fija `min-width: 1024px; min-height: 640px` en `html`,
`body` y `.app`. Con un viewport de 590 px (o 443 px al 125 %) la **página entera scrollea** y quedan
fuera de pantalla el panel de objetos, los botones "agregar objeto/fondo" (en y=584–628 con ventana de
591), el zoom del área de código (`.blocklyZoom`, hasta y=618) y el final de la paleta.

| Viewport | Alto de página | Se corta | Ancho de página |
|---|---|---|---|
| 1366×591 | 640 | ~49 px (botones agregar y zoom al borde) | 1351 (ok) |
| 1100×443 | 640 | **~197 px** (lista de objetos, agregar, zoom) | 1085 (ok, sin margen) |
| Mac 1512×~805 | ≤ alto | nada | ok |

Nota: la vista pública `/jugar/:id` ya anula esos mínimos con `data-public-player`
(ver `CLAUDE.md`). **El editor todavía no.**

## 3. Reglas de escala (heredadas, siguen vigentes)

1. **Citar siempre el valor vanilla real** (scratch.mit.edu o animaciones.educabot.com miden igual)
   antes de agrandar algo.
2. **Un solo factor de referencia: ~1,12× vanilla** para todo lo que no sea la barra de categorías.
   La barra de categorías (80 px / 13,6 px) está validada contra mBlock: **no se toca**.
3. **Medir el alto, no solo el ancho.** Cada tamaño fijo se prueba contra el piso de la sección 1.
4. Agrandar el contenido sin agrandar su contenedor es un bug (caso de las pestañas: letra +25 % en
   una fila de 44 px que no creció).
5. **Ya aplicado el 14/08/2026** (commit `b0b9551`, bajó +25/30 % a +12 %): `BLOCKS_DEFAULT_SCALE` = 0,76
   (verificado en `layout-constants.js`), pestañas, panel del sprite y editor de sonido. En producción
   se midió pestaña a 14,4 px, categoría a 80 px de ancho y 54 px de alto por ítem. No hay escala pendiente.

## 3b. Layout del editor — cambios del paso 1 [DECIDIDO, sin desplegar]

- `src/playground/index.css`: `min-height` 640 → **420 px**. `min-width` queda en 1024 px (una netbook
  al 125 % mide ~1100 px, entra).
- `src/components/blocks/blocks.css`: con `max-height: 640px` las categorías se compactan (ítem
  54 → 37 px, burbuja 20 → 16 px, letra 0,85 → 0,78 rem): se ven **7 de 9** en vez de 4 a 443 px de alto.
  Probado en vivo inyectando el CSS en producción a 1100×443. Con alto normal no cambia nada.
- `src/components/gui/gui.css`, `.editor-wrapper { overflow-y: auto }`: quitar el mínimo de 640 solo
  no alcanza. A 443 px el editor de sonido (efectos, grabar) y el lienzo de dibujo (herramientas,
  zoom) medían más que el alto disponible y quedaban **recortados sin forma de llegar** (el shell tiene
  `overflow: hidden`). Con este scroll se alcanzan en Disfraces y Sonidos; en Código no aparece barra
  (395 = 395 px). Probado en vivo a 1100×443.
- Lo que **no** se cambió y por qué: el panel de objetos queda chico (~84 px) a 443 px de alto, pero
  scrollea por dentro y los botones de agregar quedan a la vista; el escenario ya se achica solo
  (`constrainedMinHeight`). Si en clase resulta incómodo, el siguiente paso es dar más alto al panel
  de objetos en vez de al escenario.
- **Panel de bloques plegable (29/11/2026):** clickear la categoría que ya está elegida (ej. Movimiento)
  oculta el panel de bloques y el área de código pasa de ~438 a ~688 px (+250 px); clickear cualquier
  categoría lo vuelve a abrir mostrando esa. Código en `src/lib/collapsible-flyout.js` (parche de runtime
  sobre `ScratchBlocks.Toolbox`, instalado desde `lib/blocks.js`). Mecánica: se achica `Toolbox.width`
  (330 → 80, ver el 330 de `lib/blocks.js`: **si cambia el ancho de las categorías, cambia ese número y se
  adapta solo**), el flyout se esconde con `visibility: hidden` (no `hide()`, que borra sus bloques) y se
  compensa el scroll para que el código **no se mueva en pantalla**. Al reabrir, si un bloque quedó bajo el
  panel, se corre el área de trabajo lo justo para que se vea. Siempre arranca abierto. Probado en local con
  `npm start` → `blocks-only.html` (sin login ni datos): 4 pliegues seguidos sin deriva, arrastrar con el
  panel plegado, y refrescar el toolbox estando plegado.
- **Panel de objetos compacto (28/11/2026, sin desplegar):** con `max-height: 640px`, la barra de
  propiedades (`sprite-info.css`) baja padding, campos (28 px) y botones del ojo (30 px). Mide
  107 → 75 px, o sea ~32 px más para la lista de sprites (medido en vivo a 1100×443 inyectando el
  CSS). Mismo corte de 640 px que las categorías de bloques; no toca ancho ni fuentes.
- Pendiente de verificar tras el deploy: pestañas Disfraces/Sonidos y editores de pintura y sonido a
  443 px de alto (no se midieron todavía).

## 3c. Proyectos publicados `/jugar/:id` — auditoría 28/11/2026 [MEDIDO]

Proyecto de prueba `cmwzn24gk000c01qjnibp2fof`. Escenario siempre 4:3, calculado por `getPlayerStageSize`
(`src/lib/screen-utils.js`).

| Viewport | Disposición | Escenario | Resultado al cargar |
|---|---|---|---|
| 1100×443 (netbook al 125 %) | `side` | 567×425 | ok, sin scroll |
| 1366×591 (netbook al 100 %) | `desktop` | 567×425 (al recargar: según `innerHeight`) | ok |
| 1920×896 (monitor) | `desktop` | 976×732 | ok |
| 390×844 y 360×640 (celular vertical) | `stack` | todo el ancho | ok, controles y tarjeta visibles |
| 844×390 y 667×375 (celular horizontal) | `side` | a todo el alto | ok |

**Bug encontrado:** el escenario se calcula bien **al cargar** pero **no se recalcula al girar el celular ni
al cambiar el tamaño de la ventana** (la disposición sí cambia, el escenario queda con el tamaño viejo y
se corta o queda chico). Causa: `StageWrapperComponent` no renderizaba `children`, así que el
`<PlayerViewportWatcher>` que `gui.jsx` le pasa nunca se montaba; el store no tenía `playerViewport`. Al
despachar la acción a mano el escenario sí se redibujaba. Arreglo: renderizar `{children}` en
`src/components/stage-wrapper/stage-wrapper.jsx` (**escrito, sin desplegar**). Efecto colateral esperado:
`<Alerts>` (que `gui.jsx` también pasa como hijo) ahora puede mostrarse si hay una alerta activa.

Notas:
- El texto "Ordena correctamente…" se corta a la derecha dentro del escenario: es contenido del proyecto
  (un objeto de texto más ancho que el escenario de 480×360), no del layout.
- `gui.js` pesa **~18 MB** sin comprimir: relevante para la carga en las netbooks y en celular con datos.
- Chrome no baja de ~500 px de ancho; para celular se probó con iframes del mismo sitio.

## 3d. Peso y carga [MEDIDO, 28/11/2026]

| Qué | Valor |
|---|---|
| `gui.js` sin comprimir | 19,1 MB (minimizado, producción) |
| `gui.js` con gzip / **Brotli** (lo que baja Chrome/Edge) | 6,1 MB / **5,5 MB** |
| Visita repetida | `304 Not Modified`, 0 bytes, ~0,23 s (`max-age=0, must-revalidate` + ETag) |
| Composición | casi todo es código de Scratch; fuentes y SVG embebidos suman ~2 MB; un solo archivo, sin hash en el nombre, sin dividir (`shouldSplitChunks: false`) |

Estimación de primera visita para 5,5 MB: ~9 s a 5 Mbps, ~22 s a 2 Mbps. **Cada deploy cambia el ETag y
obliga a todas las netbooks a volver a bajarlo**: con 30 alumnos abriendo a la vez en el mismo wifi son
~165 MB juntos.

Reglas:
- **No desplegar el editor justo antes de una clase.** Si se hace, abrir el editor una vez en cada netbook
  con tiempo (queda cacheado) o hacerlo de a pocas.
- Mientras baja el JS el `<body>` estaba vacío (pantalla blanca). Desde el 28/11/2026 `index.ejs` trae una
  pantalla de carga de HTML+CSS puro (`#boot-splash`) que `index.jsx` quita al montar la app; a los 20 s
  muestra "Está tardando más de lo normal… recargá la página". No usar nada que dependa de JS ahí.
- Cualquier dependencia nueva pesada se mide contra este número antes de aceptarla.

### Reproductor liviano de `/jugar/:id` [HECHO 29/11/2026, medido en local]

`/jugar/:id` ya no descarga el editor. Tiene su **propia entrada de webpack** (`jugar` → `jugar.html` +
`jugar.js`, `src/playground/jugar.jsx`) que importa solo lo necesario para ejecutar el proyecto
(scratch-vm, render, audio, escenario) y deja afuera bloques, disfraces, sonidos, bibliotecas, menús,
tutoriales y el editor de dibujo.

| | `gui.js` (editor) | `jugar.js` (reproductor) |
|---|---|---|
| Sin comprimir | 17,2 MB | **7,8 MB** (−55 %) |
| Brotli (calidad máxima, local) | 4,1 MB | **2,8 MB** (−32 %) |

Qué lo hace posible (si se toca, mantener el criterio):
- `containers/player-gui.jsx`: equivale a `containers/gui.jsx` + la rama `isPlayerOnly` de `components/gui/gui.jsx`,
  sin importar nada del editor. **Si cambia esa rama del GUI, replicar el cambio acá.**
- `lib/player-app-state-hoc.jsx` + `reducers/player-gui.js`: el mismo store sin el reducer de scratch-paint, sin
  `toolbox` (importa scratch-blocks entero, ~2 MB) y sin `cards` (tutoriales). **Si el reproductor empieza a leer
  otro `state.scratchGui.<algo>`, agregarlo en `player-gui.js`.**
- Traducciones recortadas a `en`/`es` (ver "Idiomas" abajo); el reproductor usa el mismo `reducers/locales.js`.
- `api/jugar.js` sirve `/jugar.html` y, si no está, cae a `/index.html` (el editor también sabe reproducir
  `/jugar/:id`, por eso esa ruta se conserva en `render-gui.jsx`).
- No pone `onbeforeunload` (el editor sí, para no perder cambios): el reproductor ya no pregunta "¿salir del sitio?".

Lo que **no** se quitó: `scratch-vm` completo (3,7 MB, incluye las extensiones) y las fuentes del renderer
(1,4 MB); sacarlas es riesgoso para la ganancia. Pendiente, no hecho: nombres con hash + `immutable`
(no reduce la primera descarga).

### Idiomas: solo inglés y español de España [DECIDIDO 29/11/2026]

La academia solo usa esos dos. `scripts/l10n-subset-loader.js` (regla `enforce: 'pre'` en `webpack.config.js`)
recorta todos los `scratch-l10n/locales/*-msgs.js` a `en` y `es` al compilar: **sin comprimir 17,2 → 13,0 MB;
Brotli 4,1 → 3,6 MB** en el editor. `es` es el español de España; `es-419` (latinoamericano) quedó afuera a
pedido de Rodrigo.
- `supportedLocales` (`reducers/locales.js`, sale de las claves que quedan) es la lista que usan los
  selectores de idioma (`language-selector.jsx`, `settings-menu.jsx`) y `detectLocale`: así un navegador en
  `es-AR` o `es-419` cae en `es` y nunca se ofrece un idioma sin mensajes.
- Para volver a ofrecer un idioma: agregarlo a `KEEP_LOCALES` del loader (el resto sale solo).

## 3e. Identidad visual Coders Academy [HECHO 29/11/2026, sin desplegar]

El layout no cambia (es el de Scratch a propósito: los chicos y las docentes lo conocen); cambia la piel.
Colores de la marca según `/DESIGN.md` del monorepo (los hex solo se escriben ahí; acá van para poder buscar y
reemplazar en los `.css`):

| Dónde | Valor | Token |
|---|---|---|
| Barra superior del editor y del reproductor (fija, no cambia con el tema) | `#16213E` | `--brand-navy` |
| Línea de 2 px bajo esa barra; filo de 3 px arriba de la pestaña elegida | `#F5B800` | `--brand-yellow` |
| Marco/recesado del modo oscuro (pestañas, pantallas de acceso, encabezado de paneles) | `#0F1629` | azul marino profundo (el del splash y del manifest de la plataforma) |
| Panel base del modo oscuro | `#1A1A2E` | `--brand-ink` |
| Superficie elevada del modo oscuro (inputs, ítems) | `#2B3556` | tono propio (navy aclarado) |
| Texto del modo oscuro: principal / secundario | `#E8EDFF` / `#B8B8D1` | `--text-on-dark` / `--text-on-dark-secondary` |
| Azul de interacción (selección de objeto, pestaña elegida, botones) | `#6C7BFF` (`$looks-secondary` en `src/css/colors.css`) | ≈ `--brand-blue-on-dark` |

- Historia: la barra era navy (sesión 34), pasó al negro neutro "mBlock" el 14/08/2026 y los paneles oscuros a
  grises neutros; el 29/11/2026 todo vuelve a la marca. Se reemplazaron los grises `#1f1f1f/#000000/#363636/
  #141414/#e5e5e5/#b3b3b3` en los 22 `.css` del editor (una sola tabla; mismo criterio de jerarquía: marco más
  oscuro que la superficie).
- **No se tocan** los colores de las categorías de bloques ni de los bloques (viven en `scratch-blocks`, son
  parte de cómo se enseña) ni el modo claro (azules claros de Scratch).
- **Logo:** `src/components/menu-bar/coders-logo.svg` (antes `scratch-logo.svg`, que ya era texto): marca `</>`
  en un cuadrado amarillo + "Coders Academy Editor". Lo usan la barra del editor, la pantalla completa del
  escenario (`stage-header`) y el encabezado de `/jugar/:id` (`public-player`). El texto usa la tipografía del
  sistema; si se quiere fijo hay que convertirlo a trazos.
- **Favicon y splash:** `static/favicon.svg` (misma marca) más `<link rel="icon" type="image/svg+xml">`
  (`favicon.ico` queda de respaldo, aún con el diseño viejo) y la marca sobre el spinner en `index.ejs`.
- **Íconos de las pestañas** (`gui/icon--code|costumes|sounds.svg`): Lucide `blocks`, `brush` y `volume-2`
  (ISC), con trazo `#6C7BFF` fijo porque se cargan como `<img>`; sin seleccionar se ven grises por el filtro
  de `gui.css`. El `</>` se reserva para "agregar objeto" y la marca.
- Encabezado de `/jugar/:id`: mismo azul marino y línea amarilla que la barra (en el modo horizontal de
  celular no lleva la línea).

### Guardado y pista del pliegue [HECHO 29/11/2026, sin desplegar]

- **"Guardar ahora" (`menu-bar/save-status.jsx` + `.css`):** ya existía fuera de Archivo (lado derecho de la barra,
  solo con cambios sin guardar) pero como texto suelto. Ahora es un botón amarillo de la marca con ícono Lucide
  `save`. La lógica no cambia (`manualUpdateProject` / `createProject`, mensajes "Guardando…" y "Proyecto
  guardado" intactos). **Estado nuevo:** sin cambios en un proyecto ya guardado queda fijo "✓ Guardado" (antes no
  se mostraba nada y no se sabía si estaba a salvo). "Guardado" es un texto sin traducción oficial: en inglés
  se vería en español. `Cmd/Ctrl+S` ya existía (`handleKeyPress` de `menu-bar.jsx`), no se agregó.
- **Pista del panel plegable:** la categoría elegida lleva un chevroncito (`‹` abierto, `›` plegado; CSS en
  `gui.css`, clase `coders-flyout-collapsed` que pone `collapsible-flyout.js`) y una ayuda al pasar el mouse
  ("Tocá de nuevo para ocultar los bloques" / "Tocá para mostrar los bloques").

### Herramientas del bloque A [HECHO 30/11/2026, en producción]

- **Fondo gris claro en proyectos nuevos:** `#ECEEF2`, igual en modo claro y oscuro. Es un SVG nuevo de 480x360
  (`src/lib/default-project/3541145b…svg`, el nombre es su md5) que usan `index.js` y `project-data.js`. El
  SVG vacío viejo (`cd21514d…`) **se conserva**: `empty-assets.js` lo usa para disfraces vacíos, que deben
  seguir transparentes. Los proyectos existentes y el marco del escenario no cambian.
- **Tamaño de bloques a elección (`lib/blocks-scale.js`, `menu-bar/blocks-size-toggle.jsx`):** tres "A" en la
  barra (chico 0.6, normal 0.76, grande 1.0), guardado por equipo en `localStorage`
  (`ca_editor_blocks_size`). Se aplica **en caliente**, sin recargar (se evita recargar para no perder trabajo
  sin guardar). Trampa: el workspace de la paleta no tiene `zoomOptions`, `setScale()` tira error ahí; hay que
  asignar `flyout.getWorkspace().scale` directo y llamar a `updateToolbox()`. Los zooms guardados por objeto
  (`workspace-metrics`) llevan un campo `base` y se reescalan en proporción al cambiar el tamaño.
- **Borrador local (`lib/draft-store.js`, `lib/draft-saver-hoc.jsx`, `components/draft-banner/`):** copia el
  `.sb3` en IndexedDB (`ca-editor-drafts`, una entrada por proyecto) mientras hay cambios sin guardar: tras 5 s
  sin cambios (tope 30 s) y al ocultar/cerrar la pestaña. Se borra cuando el proyecto se guarda en el servidor.
  Al abrir el proyecto, si quedó uno, aparece el aviso "Recuperar borrador / Descartar". **No reactiva el
  autoguardado al servidor.** Mientras el aviso está pendiente no se escribe otro borrador encima. Si IndexedDB
  no está disponible, no hace nada.
- **Modo proyector (`lib/projector-mode.js`, `menu-bar/projector-mode-toggle.jsx`, `components/projector-exit/`):**
  botón con ícono Lucide `monitor` en la barra; pantalla completa, bloques a escala 1.25 y sin barra ni franja de
  tarea (`html[data-projector]` + reglas en `gui.css` y `task-mission.css`). Sale con el botón flotante o Esc. La
  escala es un override temporal (`setBlocksScaleOverride`): no pisa el tamaño elegido. Lo ve cualquier usuario
  del editor (no hay forma de distinguir a la docente todavía).

### Bloques habilitados por plantilla, paso 2 [HECHO 30/11/2026, en producción]

Plan del bloque B en `docs/ROADMAP.md`. Lado del editor que **lee** la configuración (la API ya la guarda y la
devuelve desde el paso 1; el paso 3, abajo, es la interfaz de la docente).

- **`lib/filter-toolbox-xml.js`:** filtra el XML de `make-toolbox-xml.js` (que no se modificó) por `blockConfig`
  `{version, blocks, extensions, armedBlocks, allowShowAll}`. Lista de permitidos (`blocks` + `armedBlocks`); quita
  separadores sueltos y categorías sin bloques. Sin config, o con un config sin ningún bloque ni extensión,
  devuelve el XML idéntico. Ante un XML ilegible devuelve el original: nunca deja al alumno sin paleta.
- **Variables y Mis bloques** son categorías dinámicas (`custom=`): no hay bloques que filtrar, así que se
  muestran solo si su id (`variables`, `myBlocks`) está dentro de `blocks`.
- **Extensiones:** todavía no se filtran (paso 4); las categorías que no son de las 9 propias no se tocan.
- **Flujo:** `StudentEditorRoute` lee `blockConfig` en el mismo fetch que ya hacía para el botón de misión (solo si
  el proyecto tiene `sourceTemplateId`) → prop `blockConfig` de la GUI → reducer `block-config.js` → `Blocks`
  rearma la paleta cuando cambia. Es una restricción de interfaz, no de seguridad (un `.sb3` importado puede
  traer otros bloques).
- **A mirar con la API real:** el config llega después de abrir el proyecto, así que la paleta completa podría verse
  un instante antes de filtrarse. Con una plantilla real, el alumno vio los bloques elegidos (probado el 01/12/2026).
- **Tests:** `test/unit/lib/filter-toolbox-xml.test.js` (11). El jsdom de jest 21 no trae `XMLSerializer`; el test
  lo simula con `outerHTML`.

### Bloques habilitados por plantilla, paso 3: ventana de la docente [HECHO 01/12/2026, sin desplegar]

- **Dónde:** Ajustes → "Bloques habilitados" (solo en el editor de la docente/admin, `TeacherEditorRoute`). Queda
  deshabilitado hasta que la plantilla tenga su primer guardado (sin id no hay a dónde mandar el config).
- **Ventana (`components/block-picker/`):** casilla por bloque y por categoría (estado intermedio, contador `3/12`,
  se despliega); Variables y Mis bloques son un solo interruptor; interruptor "El alumno puede mostrar todos los
  bloques" (`allowShowAll`); atajos Todos / Ninguno / Solo Movimiento y Eventos. Paleta oscura fija, igual que los
  otros pickers de la docente (no sigue el tema). Entra en 1366x413 de área visible: encabezado y botones fijos, la
  lista desplaza por dentro.
- **Catálogo y textos:** salen del mismo `makeToolboxXML` (sprite + Escenario, unidos) y de `block.toString()` de
  scratch-blocks sobre un workspace sin dibujar (ej. "mover … pasos"); si falla, el opcode hace de texto. Detalle
  cosmético: los dos bloques "girar" se leen igual (la flecha es un ícono).
- **Cuándo se manda el config:** `Aplicar` hace un PATCH a `/admin/scratch-templates/:id` con el config completo;
  además, cada guardado de la plantilla recalcula `armedBlocks` (`lib/armed-blocks.js`, opcodes no `shadow` del
  proyecto) y manda otro PATCH aparte. Gancho: prop `onProjectSaved(id, savedVMState)` de `ProjectSaverHOC`
  (fire-and-forget: un fallo muestra un aviso en la barra y nunca hace fallar el guardado del proyecto).
  `Volver a todos los bloques` manda `blockConfig: null`.
- **Vista "como alumno":** reusa la prop `blockConfig` del paso 2 con el borrador; chip amarillo "Vista de alumno ·
  Salir" en la barra. Las extensiones se agregaron en el paso 4 (más abajo).
- **Reglas:** `Aplicar` se rechaza solo si no queda ningún bloque disponible (ni armados); la validación del cliente
  repite los límites de la API (100 caracteres, 2000 elementos, versión 1) y la API decide.
- **Probado el 01/12/2026** con la API de producción y una plantilla de prueba (ya borrada): PATCH 200, contrato
  exacto, `armedBlocks` recalculado al guardar, reset a `null`, vista previa; y con un alumno real, que ve los
  sprites, el fondo y solo los bloques elegidos.

### "Mostrar todos los bloques" del alumno [HECHO 01/12/2026, sin desplegar]

- **Qué es:** ícono de ojo en la barra (`menu-bar/show-all-blocks-toggle.jsx`), entre el tamaño de bloques y el modo
  proyector. Aparece solo si la docente activó `allowShowAll` en el config de la plantilla; sin ese permiso no se
  dibuja nada. Al activarlo queda resaltado con el ojo tachado y la paleta muestra todo; tocarlo de nuevo vuelve a
  los bloques de la tarea. También aparece en la vista previa de la docente (misma prop `blockConfig`).
- **Estado:** reducer `blockShowAll` (`reducers/block-config.js`), de la sesión: no se guarda y vuelve a `false`
  cada vez que cambia el config (otro proyecto, otra plantilla, salir de la vista previa). Cambiar el tema recarga
  la página (comportamiento previo), así que también lo reinicia.
- **Filtro:** `getEffectiveBlockConfig(config, showAll)` en `lib/filter-toolbox-xml.js`: devuelve `null` solo si el
  alumno lo eligió **y** el config tiene `allowShowAll: true`; sin permiso, el config rige aunque `showAll` llegue en
  `true`. `Blocks` usa ese resultado y rearma la paleta al cambiar.
- **Por qué en la barra:** una primera versión era un chip flotante abajo del panel de bloques; se descartó porque
  tapaba parte de la paleta. Un ícono en la barra no suma alto ni tapa nada (ni en la netbook), y ahí ya viven las
  otras herramientas.
- **Probado el 01/12/2026** con la API de producción (vista previa de la docente) y confirmado por Rodrigo con el
  ícono final.

### Acceso rápido a "Tareas asignadas" [HECHO 01/12/2026, sin desplegar]

- **Qué es:** botón "🎯 Tareas" en la barra del alumno, a la izquierda del nombre (`StudentEditorRoute`,
  `studentRightContent`). Abre el mismo picker de "Mis Proyectos", ya en la pestaña "Tareas asignadas" (prop
  `initialTab` de `ProjectPicker`). Desde Ajustes → Mis Proyectos sigue abriendo en "Mis Proyectos".
- **Cuándo se ve:** solo si el alumno tiene alguna tarea asignada; sin tareas no se dibuja nada.
- **Qué cuenta el número:** las tareas **sin empezar** (`lib/assigned-tasks.js`, `countPendingTasks`): asignadas
  que todavía no tienen un proyecto del alumno con ese `sourceTemplateId`. Es el mismo número en el botón y en la
  pestaña del picker (antes la pestaña mostraba el total). No hay estado "terminada"; las ya empezadas las marca la
  tarjeta con "En progreso". Sin número cuando es 0, o si alguna de las dos listas no cargó.
- **Datos:** el editor pide `GET /scratch-templates/assigned/:studentId` y `GET /scratch-projects/:studentId` (los
  mismos endpoints y el mismo token del alumno que ya usa el picker; la API no cambió) al abrir y las vuelve a
  pedir al cerrar el picker y al cambiar de proyecto, porque empezar una tarea cambia el número.
- **Probado el 01/12/2026** con un alumno real (botón, apertura en la pestaña, regresión de Mis Proyectos) y con
  dos tareas simuladas solo en el navegador para ver el distintivo. Sin medir en netbook.

### Misión de la tarea en la barra (sin franja) [HECHO 01/12/2026, sin desplegar]

- **Qué cambió:** la franja fija de 44 px (`$task-banner-height`) que había debajo de la barra cuando el alumno abría
  una tarea se quitó. Ahora hay un botón "📋 Misión" en la barra del alumno (a la izquierda de "🎯 Tareas") que abre
  el panel con "La historia" y "Tu misión" paso a paso (`components/task-mission/`, antes `task-banner`). El área de
  trabajo recupera los 44 px en todos los tamaños (medido: `body-wrapper` a 48 px del tope, igual que sin tarea).
- **Cuándo se ve:** solo si el proyecto abierto viene de una plantilla con relato o misión (`hasTaskContent`,
  `lib/task-mission.js`); un proyecto libre o en blanco no tiene botón. El título ya está en el campo de título.
- **Panel:** `position: fixed` debajo de la barra, a la derecha (380 px, alto máximo `100vh - 5rem` con scroll
  propio), `z-index` 600 (sobre la barra, bajo los modales de los pickers). Paleta fija de marca. Se cierra con Esc,
  con un clic afuera o con el mismo botón. **Trampa:** el clic afuera se escucha en fase de captura, porque el área
  de código frena el `mousedown` antes de que llegue al documento.
- **Apertura automática:** se abre solo la primera vez que se abre cada tarea en la pestaña (un `Set` en
  `StudentEditorRoute`); después queda cerrado. Recargar la página lo vuelve a abrir. El modo proyector oculta la barra
  y el botón.
- **Probado el 01/12/2026** con un alumno real (apertura automática, Esc, botón, clic afuera, proyecto en blanco).
  Sin medir en netbook real ni a 1024 de ancho.

### Extensiones habilitadas por plantilla, paso 4 [HECHO 01/12/2026, sin desplegar]

- **Regla:** una extensión está habilitada si la docente la tildó (`blockConfig.extensions`) **o** si la plantilla ya
  trae armados bloques suyos (un opcode armado que empieza con `<id>_`, ej. `pen_clear`): lo que la plantilla usa
  se ve siempre. Solo rige con un config que restringe (`isRestrictive` ahora cuenta también extensiones, así que un
  config con solo extensiones y sin bloques es válido). `lib/filter-toolbox-xml.js`: `isExtensionEnabled`,
  `getEnabledExtensionIds`.
- **Tres lugares donde se aplica:** (1) la paleta oculta las categorías de extensión no habilitadas (aunque estén
  cargadas en el proyecto); (2) la biblioteca de extensiones (`containers/extension-library.jsx`) lista solo las
  habilitadas; (3) el botón "Añadir extensión" se oculta con `display: none` si no hay ninguna habilitada
  (`canAddExtensions`, `containers/gui.jsx`). El ojo "Mostrar todos los bloques" las libera a las tres (config
  efectivo `null`).
- **Ventana de la docente:** sección "Extensiones" al final de la lista, una casilla por cada una de las 11 de la
  biblioteca, con ícono y nombre; las de Bluetooth (micro:bit, EV3, BOOST, WeDo 2.0, Go Direct) llevan la etiqueta
  "necesita dispositivo". "Todos" las marca todas; "Ninguno" y "Solo Movimiento y Eventos", ninguna.
- **Límite:** ocultar una extensión no la descarga del VM; es una restricción de interfaz, no de seguridad.
- **Probado el 01/12/2026** con la API de producción y una plantilla de prueba (borrada): PATCH con `extensions:
  ["pen"]`, biblioteca con solo Lápiz, botón oculto sin extensiones, categoría armada visible sin tildar, y ojo
  liberando las 11. Sin probar con un alumno asignado ni con hardware.

## 4. Presupuesto de alto [PROPUESTO]

Para que entre en 440 px útiles sin scroll de página, el alto se reparte así (de arriba a abajo):

| Zona | Hoy | Propuesto |
|---|---|---|
| Barra superior | 48 | 40–44 |
| Pestañas | 44 | 40 |
| Escenario (modo grande) | 308 | se calcula con lo que sobre (`fullSizeMinHeight`/`constrainedMinHeight`) |
| Panel de objetos | 232 | scroll propio, mínimo 140 |
| Resto | — | área de código y paleta llenan el alto y scrollean por dentro |

Cambios técnicos que implica (cuando se apruebe): anular `min-height: 640px` y bajar `min-width` en el
editor (mismo patrón que `public-player.css`), página sin scroll (`overflow: hidden` en el shell),
`min-height: 0` en los contenedores flex para que scrolleen por dentro, y probar en 1366×590 y 1100×443.
En viewports de poca altura (< 560 px) usar por defecto el modo "escenario chico".

## 5. Íconos y logos propios [DECIDIDO, escrito sin desplegar]

Decisiones de Rodrigo (28/11/2026): `</>` para "agregar objeto", ícono de imagen para "agregar fondo",
**borrar los modos viejos de Scratch**, y **el gato queda** como objeto por defecto de un proyecto nuevo
(es contenido del proyecto, no interfaz).

Hecho:
- `action-menu/icon--sprite.svg` → Lucide `code-xml` (`</>`); `icon--backdrop.svg` → Lucide `image`.
  Trazo blanco fijo de 2 px, viewBox 24, 20×20 (se cargan como `<img>`, no heredan `currentColor`).
  `icon--sprite.svg` también es el ícono de respaldo de extensiones sin `iconURL` (`extension-library.jsx`).
- Borrados: `nineties-mode/`, `oldtimey-mode/`, `prehistoric-mode/` (nadie los importaba) y los logos
  `cat_logo.svg`, `nineties_logo.svg`, `oldtimey-logo.svg`, `prehistoric-logo.svg`.
- `menu-bar.jsx`: sin `handleSetMode`, sin el menú "Modo" (Normal / Caturday; solo existía con
  `isTotallyNormal`, la broma del 1 de abril) y sin sus props ni conexión a Redux.
- **`menu-bar/scratch-logo.svg` se queda**: pese al nombre ya es el wordmark "Coders Academy | Editor".

- **Modo Caturday eliminado por completo (28/11/2026):** `reducers/time-travel.js`, su registro en
  `reducers/gui.js`, `useCatBlocks` (`containers/blocks.jsx`, `lib/blocks.js`) y la plomería `isTotallyNormal`
  (`gui.jsx`, `containers/gui.jsx`, `menu-bar.jsx`). `lib/blocks.js` ya no hace `require('cat-blocks')`, que era
  una segunda copia de scratch-blocks dentro de `gui.js`. `blocksId` de `gui.jsx` queda en `'original'`.

Limpieza hecha el 29/11/2026:
- `cat-blocks` ya no está en `package.json` (se regeneró `package-lock.json` con npm).
- `coming-soon/aww-cat.png` y `cool-cat.png` se borraron: los mensajes "próximamente" usan emojis.
- Los 4 suites de tests que fallaban desde antes se corrigieron (47/47 en verde): el autoguardado
  periódico está desactivado a propósito (07/08/2026), así que su test ahora verifica que NO guarde;
  el proyecto se trae con `fetch` (no `storage.load`); `save-status` necesita `projectState`; y
  `babel-plugin-react-intl` (que pide `.babelrc`) faltaba como devDependency.

Pendiente / a propósito sin tocar:
- Otros íconos de Scratch con estilo propio (bandera verde, stop, categorías) no se tocaron: no son marca.
- Política de marca (CLAUDE.md): **no usar el nombre ni el logo "Scratch" en la UI**. Reemplazar el gato
  de los botones ayuda a cumplirla.

**Cómo incorporar íconos tipo Lucide (`</>`, etc.):** el repo no tiene `lucide-react` y corre con
React 16. Recomendado: **copiar el SVG del ícono de Lucide (licencia ISC) como archivo `.svg`** en
`src/components/<componente>/` y importarlo como los otros 181 SVG. Sin dependencia nueva y sin riesgo de
compatibilidad con React 16. Si se prefiere el paquete, verificar su peer dependency antes de instalar.

Reglas de estilo para íconos nuevos: trazo, no relleno; 24×24 de grilla; `stroke-width` 2; color por
`currentColor` para que herede del token; tamaño de botón táctil mínimo 44 px (`/jugar` usa 48 px).

## 6. Cómo sumar una feature sin romper el diseño

1. Definir su alto/ancho dentro del presupuesto de la sección 4 (no agregar filas fijas nuevas).
2. Si es una barra o panel fijo: restar su alto al escenario (`layout-constants.js`), no al código.
3. Probar en 1366×590, 1100×443 y 1920×1080 (script de medición: ver sección 7).
4. Anotar acá el valor nuevo con su porqué.

## 7. Cómo auditar (reproducible)

Con Claude en Chrome: abrir el editor, `resize_window` a 1366×768 (viewport real 1366×591) y a
1100×620 (1100×443), y ejecutar en la consola: `document.documentElement.scrollHeight` vs
`innerHeight`. **Criterio de aprobado: `scrollHeight <= innerHeight` y `scrollWidth <= innerWidth`**, y
los rectángulos de `.blocklyZoom`, el botón "agregar objeto" y el panel de objetos con `bottom <= innerHeight`.
Una ventana de Chrome no baja de ~500 px de ancho: para celular usar un iframe o viewport emulado.
