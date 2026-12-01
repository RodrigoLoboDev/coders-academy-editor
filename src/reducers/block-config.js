const SET_BLOCK_CONFIG = 'scratch-gui/block-config/SET_BLOCK_CONFIG';
const SET_BLOCK_SHOW_ALL = 'scratch-gui/block-config/SET_BLOCK_SHOW_ALL';

// Config de bloques habilitados de la plantilla de origen del proyecto abierto (ver
// lib/filter-toolbox-xml.js). null = proyecto libre: todos los bloques.
const initialState = null;

const reducer = function (state, action) {
    if (typeof state === 'undefined') state = initialState;
    switch (action.type) {
    case SET_BLOCK_CONFIG:
        return action.blockConfig || null;
    default:
        return state;
    }
};

const setBlockConfig = function (blockConfig) {
    return {
        type: SET_BLOCK_CONFIG,
        blockConfig: blockConfig
    };
};

// Chip "Mostrar todos los bloques" del alumno: true si eligió ver la paleta completa. Es una elección de
// la sesión, no se guarda: vuelve a false cada vez que cambia el config (otro proyecto, otra plantilla,
// salir de la vista previa de la docente), así la restricción de la docente rige al abrir cualquier cosa.
const showAllInitialState = false;

const showAllReducer = function (state, action) {
    if (typeof state === 'undefined') state = showAllInitialState;
    switch (action.type) {
    case SET_BLOCK_SHOW_ALL:
        return Boolean(action.showAll);
    case SET_BLOCK_CONFIG:
        return false;
    default:
        return state;
    }
};

const setBlockShowAll = function (showAll) {
    return {
        type: SET_BLOCK_SHOW_ALL,
        showAll: showAll
    };
};

export {
    reducer as default,
    initialState as blockConfigInitialState,
    setBlockConfig,
    showAllReducer,
    showAllInitialState as blockShowAllInitialState,
    setBlockShowAll
};
