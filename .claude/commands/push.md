---
description: Sube los commits a origin/main y confirma que llegaron y se despliegan
argument-hint: [aclaración opcional]
---
Subí los cambios. $ARGUMENTS

Invocar este comando autoriza el **push**.

1. Mostrá qué se sube: `git status` y `git log origin/main..HEAD --oneline`. No toques archivos sin commitear que no sean parte del cambio.
2. `git push origin main`.
3. **Confirmá que llegó:** `git log origin/main..HEAD --oneline` debe quedar vacío. Este repo **no tiene CI en `main`** (el workflow `ci-cd.yml` corre en `master`, `develop` y `hotfix/*`), así que no hay checks que esperar.
4. **Despliegue:** el editor se despliega en Vercel con cada push a `main` (`vercel.json`, función `api/jugar.js`). Mirá el estado del commit con `gh api repos/RodrigoLoboDev/coders-academy-editor/commits/<sha>/status` y, si el despliegue falla, **leé su log antes de tocar código**. Recordá que los equipos del aula pueden tardar en ver la versión nueva (caché del navegador: sin hash en los nombres de archivo todavía) y que `jugar` y la vista previa de WhatsApp se cachean por días.
5. Si el cambio depende de la API de la plataforma, recordá que **la API debe estar desplegada primero** (API primero, editor después).

Informá el resultado en pocas líneas.
