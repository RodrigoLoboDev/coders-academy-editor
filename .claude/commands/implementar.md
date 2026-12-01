---
description: Implementa SOLO lo que quedó aprobado en el plan, un paso a la vez, y para al terminar
argument-hint: [paso o aclaración opcional]
---
Implementá el plan aprobado en esta conversación. $ARGUMENTS

## Reglas
1. **Solo lo aprobado.** Un cambio a la vez, el mínimo necesario. No agregues nada que no esté en el plan y no refactorices código no relacionado.
2. **Si surge algo no previsto** (otro bug, una decisión nueva, un archivo extra), **PARÁ y preguntá**. No improvises.
3. **Estilo del código vecino:** misma densidad de comentarios, nombres y idioma (español en comentarios y textos de UI). No corras `prettier --write` ni `eslint --fix` sobre archivos enteros (reformatearlos toca líneas ajenas al cambio; `gui.jsx` ya tiene errores de indentación previos que no son de lo nuevo).
4. **Verificá mientras avanzás:** `npx jest test/unit`, `npx eslint --ext .js,.jsx <archivos tocados>` y la prueba real definida en el plan en el navegador (`npm start`, ver `docs/ROADMAP.md` sección 5). Mostrá la evidencia (comando y salida). **No digas "listo" sin haberla corrido.**
5. **No hagas commit ni push:** eso lo hacen `/cierre` y `/push`.
6. **Datos reales:** `npm start` usa la API de producción. No arrastres bloques ni guardes proyectos en el editor real sin avisar; para probar sin login usá `/blocks-only.html` y `/player.html`. Si queda un proyecto de prueba, avisá para borrarlo.
7. **Servidor local:** al terminar de probar, pará el que levantaste (`lsof -ti :8601 | xargs kill`).
8. **Ramas:** si el plan usa una rama aparte, no cambies de rama con cambios sin commitear. Avisá y esperá la decisión.

## Al terminar
Resumí: qué archivos cambiaste, el resultado de cada verificación, y toda decisión que tomaste y el plan no cubría.

Si el cambio se ve o se usa en el editor, cerrá con una **guía de prueba manual** para que la persona lo compruebe con sus propios ojos antes de `/cierre`:
- **Dónde entrar:** `http://localhost:8601/...` (y si hace falta, cómo llegar a ese estado).
- **Pasos** numerados y cortos.
- **Qué debería ver.**
- **Qué NO debería haber cambiado** (regresión) y el caso límite más importante.
- Aclará **qué no pudiste comprobar vos** (por ejemplo, pantalla completa real, una netbook, el editor con login) para que ese sea el foco de la prueba.

Dejá el servidor local corriendo para esa prueba y avisá que lo parás en `/cierre`. Pedile que te diga si está de acuerdo o qué corregir. Si es solo documentación, no hay guía. Después **PARÁ**: `/cierre` espera su conformidad.
