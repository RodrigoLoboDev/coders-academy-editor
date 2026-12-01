/*
 * Bloque B del roadmap (plantillas con bloques habilitados) — filtra el XML de la paleta según el
 * `blockConfig` de la plantilla. Función pura: recibe el XML que arma make-toolbox-xml.js y devuelve
 * otro XML, sin tocar el original.
 *
 * Forma del config (la guarda la API tal cual, ver docs/ROADMAP.md sección 3, bloque B):
 *   {version: 1, blocks: [opcodes], extensions: [ids], armedBlocks: [opcodes], allowShowAll: bool}
 * `null`/`undefined` = proyecto libre: todos los bloques. Es una lista de permitidos.
 *
 * Es una restricción de interfaz, no de seguridad: un .sb3 importado puede traer otros bloques.
 */

// Categorías propias de la paleta (ids de los <category> que arma make-toolbox-xml.js). Cualquier
// otra categoría es una extensión: el filtro de extensiones es del paso 4, por ahora no se toca.
const CORE_CATEGORY_IDS = [
    'motion', 'looks', 'sound', 'events', 'control', 'sensing', 'operators', 'variables', 'myBlocks'
];

// Variables y Mis bloques son categorías dinámicas (custom="VARIABLE"/"PROCEDURE"): no tienen
// <block> estáticos que filtrar, así que se muestran o se ocultan enteras. Para habilitarlas, el
// id de la categoría va dentro de `blocks` (ej. `blocks: ['motion_movesteps', 'variables']`).
const CUSTOM_CATEGORY_IDS = ['variables', 'myBlocks'];

/**
 * @param {?object} blockConfig - config de la plantilla, o null/undefined para proyecto libre.
 * @returns {boolean} - true si el config limita la paleta. Un config sin ningún bloque habilitado
 *   se ignora (mostraría una paleta vacía), igual que el no-config.
 */
const isRestrictive = function (blockConfig) {
    if (!blockConfig || typeof blockConfig !== 'object') return false;
    const blocks = Array.isArray(blockConfig.blocks) ? blockConfig.blocks : [];
    const armed = Array.isArray(blockConfig.armedBlocks) ? blockConfig.armedBlocks : [];
    return blocks.length + armed.length > 0;
};

// `.children` no existe en todos los navegadores/entornos para elementos XML: se usa childNodes.
const elementChildren = node => Array.from(node.childNodes).filter(child => child.nodeType === 1);

/**
 * Quita de la paleta los bloques que el config no habilita, los separadores que quedan sueltos y
 * las categorías que quedan sin bloques. Si algo falla al leer el XML devuelve el original: nunca
 * debe dejar al alumno sin paleta por un error de filtrado.
 * @param {string} toolboxXML - XML completo de make-toolbox-xml.js.
 * @param {?object} blockConfig - config de la plantilla (ver arriba).
 * @returns {string} - el XML filtrado.
 */
const filterToolboxXML = function (toolboxXML, blockConfig) {
    if (!isRestrictive(blockConfig)) return toolboxXML;
    try {
        const allowed = new Set([].concat(blockConfig.blocks || [], blockConfig.armedBlocks || []));
        const doc = new DOMParser().parseFromString(toolboxXML, 'text/xml');
        if (doc.getElementsByTagName('parsererror').length > 0) return toolboxXML;

        elementChildren(doc.documentElement)
            .filter(category => category.tagName === 'category')
            .forEach(category => {
                const id = category.getAttribute('id');
                if (CORE_CATEGORY_IDS.indexOf(id) === -1) return; // extensión: paso 4

                if (CUSTOM_CATEGORY_IDS.indexOf(id) !== -1) {
                    if (!allowed.has(id)) category.parentNode.removeChild(category);
                    return;
                }

                // Solo los <block> de primer nivel: los anidados (<shadow>, <value>) son parte del bloque.
                elementChildren(category).forEach(child => {
                    if (child.tagName === 'block' && !allowed.has(child.getAttribute('type'))) {
                        category.removeChild(child);
                    }
                });

                const children = elementChildren(category);
                if (!children.some(child => child.tagName === 'block')) {
                    category.parentNode.removeChild(category);
                    return;
                }
                // Separadores: ninguno al principio ni dos seguidos.
                let previous = null;
                children.forEach(child => {
                    if (child.tagName === 'sep' && (previous === null || previous.tagName === 'sep')) {
                        category.removeChild(child);
                    } else {
                        previous = child;
                    }
                });
            });

        return new XMLSerializer().serializeToString(doc);
    } catch (e) {
        return toolboxXML;
    }
};

/**
 * Config que realmente se aplica a la paleta. El alumno puede elegir "Mostrar todos los bloques" solo si
 * la docente lo permitió (`allowShowAll`): sin ese permiso el config rige siempre, aunque `showAll` llegue
 * en true por error.
 * @param {?object} blockConfig - config de la plantilla (null = proyecto libre).
 * @param {boolean} showAll - true si el alumno eligió ver todos los bloques.
 * @returns {?object} - el config a aplicar, o null para mostrar todo.
 */
const getEffectiveBlockConfig = function (blockConfig, showAll) {
    if (showAll && blockConfig && blockConfig.allowShowAll === true) return null;
    return blockConfig;
};

export {
    filterToolboxXML as default,
    getEffectiveBlockConfig,
    isRestrictive
};
