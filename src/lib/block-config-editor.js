/*
 * Bloque B del roadmap (paso 3) — lógica pura de la ventana "Bloques habilitados" de la docente
 * (components/block-picker). Sin React ni red, para poder probarla sola.
 *
 * Contrato del config (la API lo valida estricto, ver block-config.utils.ts de la plataforma):
 *   {version: 1, blocks, extensions, armedBlocks, allowShowAll}
 * `extensions` son los ids de las extensiones que la docente habilita (paso 4).
 *
 * Una "selección" es un Set de ids: opcodes de bloques, más el id de Variables / Mis bloques
 * ('variables', 'myBlocks'), que son categorías dinámicas con un solo interruptor.
 */
import {MAX_ITEMS, MAX_ITEM_LENGTH} from './armed-blocks';

const CATEGORIES = [
    {id: 'motion', name: 'Movimiento', custom: false},
    {id: 'looks', name: 'Apariencia', custom: false},
    {id: 'sound', name: 'Sonido', custom: false},
    {id: 'events', name: 'Eventos', custom: false},
    {id: 'control', name: 'Control', custom: false},
    {id: 'sensing', name: 'Sensores', custom: false},
    {id: 'operators', name: 'Operadores', custom: false},
    {id: 'variables', name: 'Variables', custom: true},
    {id: 'myBlocks', name: 'Mis bloques', custom: true}
];

const elementChildren = node => Array.from(node.childNodes).filter(child => child.nodeType === 1);

/**
 * Arma el catálogo de bloques de la paleta a partir de uno o más XML de make-toolbox-xml.js
 * (el de un sprite y el del Escenario: cada uno tiene bloques que el otro no).
 * @param {Array.<string>} toolboxXMLs - XML de la paleta.
 * @returns {Array.<{id: string, name: string, custom: boolean, blocks: Array.<string>}>} - las
 *   categorías propias en el orden de la paleta, con los opcodes únicos de cada una.
 */
const buildCatalog = function (toolboxXMLs) {
    const catalog = CATEGORIES.map(category => Object.assign({}, category, {blocks: []}));
    toolboxXMLs.forEach(xml => {
        const doc = new DOMParser().parseFromString(xml, 'text/xml');
        if (doc.getElementsByTagName('parsererror').length > 0) return;
        elementChildren(doc.documentElement)
            .filter(node => node.tagName === 'category')
            .forEach(node => {
                const entry = catalog.find(category => category.id === node.getAttribute('id'));
                if (!entry || entry.custom) return;
                elementChildren(node)
                    .filter(child => child.tagName === 'block')
                    .forEach(child => {
                        const type = child.getAttribute('type');
                        if (type && entry.blocks.indexOf(type) === -1) entry.blocks.push(type);
                    });
            });
    });
    return catalog;
};

/**
 * @param {?object} blockConfig - config de la plantilla (o null si es libre).
 * @returns {Set.<string>} - la selección inicial de la ventana.
 */
const selectionFromConfig = function (blockConfig) {
    return new Set(blockConfig && Array.isArray(blockConfig.blocks) ? blockConfig.blocks : []);
};

/**
 * @param {?object} blockConfig - config de la plantilla (o null si es libre).
 * @returns {Set.<string>} - las extensiones tildadas al abrir la ventana.
 */
const extensionsFromConfig = function (blockConfig) {
    return new Set(blockConfig && Array.isArray(blockConfig.extensions) ? blockConfig.extensions : []);
};

/**
 * @param {string} presetId - uno de PRESETS.
 * @param {Array.<string>} extensionIds - ids de todas las extensiones de la biblioteca.
 * @returns {Set.<string>} - las extensiones que quedan tildadas con el atajo: "Todos" las marca todas, el
 *   resto ninguna.
 */
const presetExtensions = function (presetId, extensionIds) {
    return new Set(presetId === 'all' ? extensionIds : []);
};

const toggleItem = function (selected, id) {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return next;
};

/**
 * Marca o desmarca una categoría entera. Las dinámicas (Variables, Mis bloques) son su propio id.
 * @param {Set.<string>} selected - selección actual.
 * @param {object} category - categoría del catálogo.
 * @param {boolean} on - true para marcarla, false para desmarcarla.
 * @returns {Set.<string>} - la selección nueva.
 */
const setCategory = function (selected, category, on) {
    const next = new Set(selected);
    const ids = category.custom ? [category.id] : category.blocks;
    ids.forEach(id => (on ? next.add(id) : next.delete(id)));
    return next;
};

/**
 * @param {Set.<string>} selected - selección actual.
 * @param {object} category - categoría del catálogo.
 * @returns {{state: string, checked: number, total: number}} - state: 'all' | 'some' | 'none'.
 */
const categoryState = function (selected, category) {
    const ids = category.custom ? [category.id] : category.blocks;
    const checked = ids.filter(id => selected.has(id)).length;
    let state = 'some';
    if (checked === 0) state = 'none';
    else if (checked === ids.length) state = 'all';
    return {state, checked, total: ids.length};
};

const PRESETS = [
    {id: 'all', name: 'Todos'},
    {id: 'none', name: 'Ninguno'},
    {id: 'basic', name: 'Solo Movimiento y Eventos'}
];

/**
 * @param {Array} catalog - catálogo de buildCatalog.
 * @param {string} presetId - uno de PRESETS.
 * @returns {Set.<string>} - la selección que resulta de aplicar el atajo.
 */
const applyPreset = function (catalog, presetId) {
    let selected = new Set();
    catalog.forEach(category => {
        const include = presetId === 'all' ||
            (presetId === 'basic' && (category.id === 'motion' || category.id === 'events'));
        if (include) selected = setCategory(selected, category, true);
    });
    return selected;
};

/**
 * @param {object} options - opciones.
 * @param {Set.<string>} options.selected - selección de la ventana.
 * @param {Set.<string>} options.extensions - extensiones tildadas.
 * @param {Array.<string>} options.armedBlocks - opcodes del proyecto (ver armed-blocks.js).
 * @param {boolean} options.allowShowAll - si el alumno puede mostrar todos los bloques.
 * @returns {object} - el blockConfig completo, listo para el PATCH.
 */
const buildBlockConfig = function ({selected, extensions, armedBlocks, allowShowAll}) {
    return {
        version: 1,
        blocks: Array.from(selected).sort(),
        extensions: Array.from(extensions || []).sort(),
        armedBlocks: Array.from(armedBlocks || []),
        allowShowAll: Boolean(allowShowAll)
    };
};

/**
 * Mismas reglas que la API (la API sigue siendo la que decide): da un mensaje legible en vez de
 * esperar el 400.
 * @param {object} config - blockConfig a mandar.
 * @returns {?string} - el problema encontrado, o null si está bien.
 */
const validateBlockConfig = function (config) {
    if (!config || config.version !== 1) return 'La versión de la configuración no es válida.';
    const lists = ['blocks', 'extensions', 'armedBlocks'];
    for (let i = 0; i < lists.length; i++) {
        const list = config[lists[i]];
        if (!Array.isArray(list)) return 'La configuración de bloques está incompleta.';
        if (list.length > MAX_ITEMS) return 'Hay demasiados bloques en la configuración.';
        if (list.some(item => typeof item !== 'string' || item.trim() === '' || item.length > MAX_ITEM_LENGTH)) {
            return 'La configuración tiene un bloque con un nombre no válido.';
        }
    }
    if (typeof config.allowShowAll !== 'boolean') return 'La configuración de bloques está incompleta.';
    return null;
};

/**
 * @param {object} config - blockConfig a mandar.
 * @returns {boolean} - true si no deja ningún bloque ni extensión disponible: el editor lo ignora y
 *   muestra todo (ver lib/filter-toolbox-xml.js), así que conviene avisar antes de aplicar.
 */
const isEmptyConfig = function (config) {
    return config.blocks.length + config.armedBlocks.length + config.extensions.length === 0;
};

export {
    CATEGORIES,
    PRESETS,
    applyPreset,
    buildBlockConfig,
    buildCatalog,
    categoryState,
    extensionsFromConfig,
    isEmptyConfig,
    presetExtensions,
    selectionFromConfig,
    setCategory,
    toggleItem,
    validateBlockConfig
};
