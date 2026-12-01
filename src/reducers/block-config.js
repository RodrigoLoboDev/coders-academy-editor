const SET_BLOCK_CONFIG = 'scratch-gui/block-config/SET_BLOCK_CONFIG';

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

export {
    reducer as default,
    initialState as blockConfigInitialState,
    setBlockConfig
};
