---
description: Verifica, actualiza la documentación y hace commit local (no hace push)
argument-hint: [aclaración opcional]
---
Cerrá el cambio actual. $ARGUMENTS

Invocar este comando autoriza el **commit local**. **No hagas push** (eso es `/push`).

0. **Conformidad:** si `/implementar` dejó una guía de prueba manual y la persona todavía no dijo en la conversación que la probó y está de acuerdo, preguntalo una vez ("¿la probaste y estás conforme?") y esperá la respuesta antes de seguir. Si ya la confirmó, o no hubo guía, seguí.
1. **Verificación:** `npx jest test/unit` y `npx eslint --ext .js,.jsx` de los archivos tocados (los errores previos de `gui.jsx`, `render-gui.jsx` y `public-player.jsx` no cuentan, pero no sumes nuevos). Si el cambio toca el build o `api/`, corré también `API_URL=https://coders-academy-api.onrender.com/api/v1 CI=1 npm run build`. Mostrá la salida. Si algo falla, parar y avisar; no commitear en rojo. Pará el servidor local (`lsof -ti :8601 | xargs kill`).
2. **Documentación al estado actual:** actualizá `DESIGN.md` (lo hecho, con fecha) y `docs/ROADMAP.md` (marcá lo hecho, ajustá el orden y lo que falta medir); `CLAUDE.md` solo si cambió el contrato con la API, el flujo o una regla de trabajo. Estado y decisiones, no un relato. Nada del monorepo privado (pagos, DNI, JEN) va en este repo público.
3. **Revisión:** `git status` y `git diff --stat`. Confirmá que no hay archivos ajenos al cambio ni secretos (`.env`, claves, tokens). Los archivos sin trackear que ya estaban no se tocan.
4. **Commits:** un cambio lógico por commit (la funcionalidad y la documentación van separadas), `git add` con rutas explícitas. El hook de commitlint exige **Conventional Commits**: `feat(editor): …`, `fix(editor): …`, `docs: …`, `chore: …`. Cuerpo con el porqué y la línea de coautoría que indique el sistema.
5. **Revisá cada commit** con `git show --stat HEAD` (y los anteriores si hiciste varios) y confirmá que contiene exactamente lo que debe. Si no, corregilo antes de seguir (solo commits locales).

Terminá informando los hashes y que falta el push. **PARÁ.**
