/*
 * Borrador local (A3 de docs/ROADMAP.md): copia del proyecto en la propia netbook, para no perder
 * trabajo si se cierra la pestaña, se corta internet o se apaga el equipo antes de apretar
 * "Guardar ahora". NO reactiva el autoguardado al servidor (decisión vigente desde 07/08/2026).
 *
 * IndexedDB y no localStorage por el peso: se guarda el .sb3 entero (con sus assets), que pasa
 * fácil el límite de ~5 MB de localStorage. Una entrada por proyecto, clave = id del proyecto en
 * la API (o 'nuevo' si todavía no tiene). Todo es "mejor esfuerzo": si IndexedDB no está (modo
 * privado, bloqueado) las funciones resuelven sin hacer nada, nunca rompen el editor.
 */
const DB_NAME = 'ca-editor-drafts';
const STORE = 'drafts';
const NEW_PROJECT_KEY = 'nuevo';

const openDb = () => new Promise((resolve, reject) => {
    try {
        const request = window.indexedDB.open(DB_NAME, 1);
        request.onupgradeneeded = () => request.result.createObjectStore(STORE, {keyPath: 'key'});
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    } catch (e) {
        reject(e);
    }
});

const withStore = (mode, fn) => openDb().then(db => new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const result = fn(tx.objectStore(STORE));
    tx.oncomplete = () => {
        db.close();
        resolve(result && result.result);
    };
    tx.onerror = () => {
        db.close();
        reject(tx.error);
    };
    tx.onabort = tx.onerror;
}));

const draftKey = projectId => (projectId ? String(projectId) : NEW_PROJECT_KEY);

/**
 * @param {?(string|number)} projectId id del proyecto (null si es nuevo).
 * @param {{blob: Blob, title: string}} draft contenido del borrador.
 * @returns {Promise} resuelve siempre (los errores se tragan).
 */
const saveDraft = (projectId, {blob, title}) =>
    withStore('readwrite', store => store.put({key: draftKey(projectId), blob, title, savedAt: Date.now()}))
        .catch(() => {});

/**
 * @param {?(string|number)} projectId id del proyecto.
 * @returns {Promise<?{blob: Blob, title: string, savedAt: number}>} el borrador o null.
 */
const getDraft = projectId =>
    withStore('readonly', store => store.get(draftKey(projectId)))
        .then(draft => draft || null)
        .catch(() => null);

const deleteDraft = projectId =>
    withStore('readwrite', store => store.delete(draftKey(projectId))).catch(() => {});

export {NEW_PROJECT_KEY, draftKey, saveDraft, getDraft, deleteDraft};
