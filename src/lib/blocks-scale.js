import {BLOCKS_DEFAULT_SCALE} from './layout-constants';

/*
 * Tamaño de los bloques a elección (chico / normal / grande), guardado por equipo en localStorage
 * (como el modo oscuro, ver dark-mode.js). "Normal" es el 0.76 de siempre. Se aplica en caliente:
 * el toggle de la barra llama a `setBlocksSize`, que guarda y avisa por un evento de `window`;
 * `containers/blocks.jsx` escucha ese evento. No se recarga la página para no perder trabajo sin guardar.
 */
const STORAGE_KEY = 'ca_editor_blocks_size';
const CHANGE_EVENT = 'ca-blocks-size-change';

const BLOCK_SIZES = ['small', 'normal', 'large'];
const BLOCK_SCALES = {
    small: 0.6,
    normal: BLOCKS_DEFAULT_SCALE,
    large: 1
};

const getBlocksSize = () => {
    try {
        const value = localStorage.getItem(STORAGE_KEY);
        return BLOCK_SIZES.includes(value) ? value : 'normal';
    } catch (e) {
        return 'normal';
    }
};

// Escala fija que pisa a la elegida mientras dure (modo proyector, ver projector-mode.js). No se guarda.
let scaleOverride = null;

const getBlocksScale = () => scaleOverride || BLOCK_SCALES[getBlocksSize()];

const announceScale = () => {
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT, {
        detail: {size: getBlocksSize(), scale: getBlocksScale()}
    }));
};

/**
 * Fija (o quita, con null) una escala que pisa la elegida por el usuario y la aplica en caliente.
 * @param {?number} scale escala a usar, o null para volver a la elegida.
 */
const setBlocksScaleOverride = scale => {
    scaleOverride = scale;
    announceScale();
};

const setBlocksSize = size => {
    if (!BLOCK_SIZES.includes(size)) return;
    try {
        localStorage.setItem(STORAGE_KEY, size);
    } catch (e) {
        // sin localStorage el cambio vale solo para esta sesión
    }
    announceScale();
};

export {BLOCK_SIZES, BLOCK_SCALES, CHANGE_EVENT, getBlocksSize, getBlocksScale, setBlocksScaleOverride, setBlocksSize};
