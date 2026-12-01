---
description: Planifica un cambio o función antes de tocar código — problema, solución y decisiones tuyas — y espera tu OK
argument-hint: <qué querés hacer o arreglar>
---
Quiero hacer esto: $ARGUMENTS

**Modo solo lectura.** No modifiques archivos, no hagas commit ni push hasta que apruebe el plan.

## Antes de proponer nada
1. Explorá el código real afectado (leer, buscar). No supongas: verificá contra el código y los documentos. Leé siempre `CLAUDE.md`, `docs/ROADMAP.md` (decisiones tomadas, orden de trabajo, trampas ya encontradas) y `DESIGN.md` (medidas, escala, estilo y lo ya hecho). Si el plan contradice algo de "Decisiones tomadas" o "Trampas", citá archivo y línea y preguntá si se revierte.
2. Si toca la API privada o datos de la plataforma, leé el código de `../coders-academy-platform` (solo lectura, nunca lo modifiques desde acá) y recordá que este repo solo habla con la API por HTTP: sin código compartido.
3. Si es un bug, reproducilo y mostrá la evidencia (comando y salida; para algo visual, probalo en `npm start`, ver `docs/ROADMAP.md` sección 5).

## Respondé con este formato, en español
1. **Problema** — qué pasa y por qué importa, con la evidencia.
2. **Solución propuesta** — con alternativas si las hay y tu recomendación.
3. **Qué voy a tocar** — archivos y qué cambia en cada uno (y si hace falta algo del lado de la API).
4. **Casos límite y riesgos** — incluí netbook chica (1366×590), modo oscuro, licencia/marca (sin "Scratch" en la UI) y datos del alumno (solo nombre de pila).
5. **Decisiones que tenés que tomar vos** — preguntas concretas, cada una con tu recomendación.
6. **Cómo lo voy a verificar** — `npx jest test/unit`, `npx eslint` de lo tocado y la prueba real en el navegador, no solo "compila".
7. **Documentación que se actualiza** — `DESIGN.md` y `docs/ROADMAP.md`, y `CLAUDE.md` si cambia el contrato o el flujo.

Cerrá con "¿Lo hago así?" y **PARÁ**. No implementes.

## Reglas
- Si es trivial (un typo, un texto), decilo y proponé hacerlo directo sin este formato.
- Si es grande (muchos archivos o varias fases), proponé dividirlo en pasos, cada uno con su propio commit y su aprobación.
- Si toca la API de la plataforma: **API primero, editor después**, y el plan de la API se hace en ese repo.
- No mezcles cambios no relacionados con lo pedido: si encontrás otro problema, anotalo aparte.
