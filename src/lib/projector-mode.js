import {setBlocksScaleOverride} from './blocks-scale';

/*
 * Modo proyector (A4 de docs/ROADMAP.md), para la docente que muestra el editor en el proyector del
 * aula: pantalla completa, bloques grandes y sin la barra de arriba (ni la franja de tarea).
 *
 * Se maneja con un atributo `data-projector` en <html> (el CSS de gui.css y task-mission.css oculta las
 * barras con él, sin pasar por Redux) y un evento de `window` para el botón de salida. La escala de
 * bloques es un override temporal (blocks-scale.js): no pisa el tamaño que eligió el usuario.
 * Es un modo de visualización: no guarda nada y no toca el proyecto.
 */
const PROJECTOR_BLOCKS_SCALE = 1.25;
const CHANGE_EVENT = 'ca-projector-mode-change';
const ATTRIBUTE = 'data-projector';

const isProjectorMode = () => document.documentElement.hasAttribute(ATTRIBUTE);

const apply = active => {
    if (active === isProjectorMode()) return;
    if (active) {
        document.documentElement.setAttribute(ATTRIBUTE, '');
    } else {
        document.documentElement.removeAttribute(ATTRIBUTE);
    }
    setBlocksScaleOverride(active ? PROJECTOR_BLOCKS_SCALE : null);
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT, {detail: {active}}));
};

// Si el navegador cierra la pantalla completa (Esc), se sale también del modo.
const handleFullscreenChange = () => {
    if (!document.fullscreenElement) exitProjectorMode(); // eslint-disable-line no-use-before-define
};
const handleKeyDown = e => {
    if (e.key === 'Escape') exitProjectorMode(); // eslint-disable-line no-use-before-define
};

const enterProjectorMode = () => {
    apply(true);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('keydown', handleKeyDown);
    // La pantalla completa es "mejor esfuerzo": si el navegador la rechaza, el modo igual queda activo.
    try {
        const request = document.documentElement.requestFullscreen &&
            document.documentElement.requestFullscreen();
        if (request && request.catch) request.catch(() => {});
    } catch (e) {
        // sin pantalla completa
    }
};

const exitProjectorMode = () => {
    document.removeEventListener('fullscreenchange', handleFullscreenChange);
    document.removeEventListener('keydown', handleKeyDown);
    apply(false);
    try {
        if (document.fullscreenElement && document.exitFullscreen) {
            const exit = document.exitFullscreen();
            if (exit && exit.catch) exit.catch(() => {});
        }
    } catch (e) {
        // ya no estaba en pantalla completa
    }
};

export {
    CHANGE_EVENT,
    PROJECTOR_BLOCKS_SCALE,
    enterProjectorMode,
    exitProjectorMode,
    isProjectorMode
};
