/*
 * Bloque B del roadmap (paso 3) — opcodes que la plantilla ya trae armados en su proyecto. Van en
 * `blockConfig.armedBlocks` y se ven siempre en la paleta del alumno, estén o no habilitados
 * (ver lib/filter-toolbox-xml.js). Se recalculan en cada guardado de la plantilla.
 *
 * Mismos límites que valida la API (block-config.utils.ts de la plataforma): textos de 1 a 100
 * caracteres y listas de hasta 2000 elementos.
 */

const MAX_ITEMS = 2000;
const MAX_ITEM_LENGTH = 100;

/**
 * @param {string|object} projectJson - proyecto en formato sb3 (texto JSON u objeto ya leído).
 * @returns {Array.<string>} - opcodes únicos, ordenados. Sin los bloques `shadow` (menús y números
 *   que viajan dentro de otro bloque) ni los reporteros de variable (en el sb3 son arreglos).
 */
const getArmedBlocks = function (projectJson) {
    let project = projectJson;
    if (typeof project === 'string') {
        try {
            project = JSON.parse(project);
        } catch (e) {
            return [];
        }
    }
    if (!project || !Array.isArray(project.targets)) return [];

    const opcodes = new Set();
    project.targets.forEach(target => {
        const blocks = target && target.blocks;
        if (!blocks || typeof blocks !== 'object') return;
        Object.keys(blocks).forEach(id => {
            const block = blocks[id];
            if (!block || Array.isArray(block) || block.shadow) return;
            const opcode = block.opcode;
            if (typeof opcode === 'string' && opcode.length > 0 && opcode.length <= MAX_ITEM_LENGTH) {
                opcodes.add(opcode);
            }
        });
    });
    return Array.from(opcodes)
        .sort()
        .slice(0, MAX_ITEMS);
};

export {
    getArmedBlocks as default,
    MAX_ITEMS,
    MAX_ITEM_LENGTH
};
