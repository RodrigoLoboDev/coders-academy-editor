/* eslint-env jest */
import getArmedBlocks, {MAX_ITEMS, MAX_ITEM_LENGTH} from '../../../src/lib/armed-blocks';

const project = targets => ({targets});

describe('getArmedBlocks', () => {
    test('junta los opcodes únicos de todos los objetos, ordenados', () => {
        const result = getArmedBlocks(project([
            {blocks: {a: {opcode: 'motion_movesteps'}, b: {opcode: 'event_whenflagclicked'}}},
            {blocks: {c: {opcode: 'motion_movesteps'}, d: {opcode: 'control_forever'}}}
        ]));
        expect(result).toEqual(['control_forever', 'event_whenflagclicked', 'motion_movesteps']);
    });

    test('acepta el proyecto como texto JSON', () => {
        const text = JSON.stringify(project([{blocks: {a: {opcode: 'looks_say'}}}]));
        expect(getArmedBlocks(text)).toEqual(['looks_say']);
    });

    test('ignora los bloques shadow (menús y números dentro de otro bloque)', () => {
        const result = getArmedBlocks(project([
            {blocks: {a: {opcode: 'motion_goto'}, b: {opcode: 'motion_goto_menu', shadow: true}}}
        ]));
        expect(result).toEqual(['motion_goto']);
    });

    test('ignora los reporteros de variable, que en el sb3 son arreglos', () => {
        const result = getArmedBlocks(project([
            {blocks: {a: [12, 'mi variable', 'id1'], b: {opcode: 'data_setvariableto'}}}
        ]));
        expect(result).toEqual(['data_setvariableto']);
    });

    test('un objeto sin bloques o con datos raros no rompe', () => {
        expect(getArmedBlocks(project([{}, {blocks: null}, null, {blocks: {a: null, b: {}}}]))).toEqual([]);
    });

    test('proyecto ilegible o sin targets devuelve lista vacía', () => {
        expect(getArmedBlocks('no es json')).toEqual([]);
        expect(getArmedBlocks({})).toEqual([]);
        expect(getArmedBlocks(null)).toEqual([]);
    });

    test('descarta opcodes más largos que el límite de la API', () => {
        const long = 'a'.repeat(MAX_ITEM_LENGTH + 1);
        const ok = 'b'.repeat(MAX_ITEM_LENGTH);
        expect(getArmedBlocks(project([{blocks: {x: {opcode: long}, y: {opcode: ok}, z: {opcode: ''}}}])))
            .toEqual([ok]);
    });

    test('nunca pasa del tope de la API', () => {
        const blocks = {};
        for (let i = 0; i < MAX_ITEMS + 50; i++) blocks[`id${i}`] = {opcode: `op_${i}`};
        expect(getArmedBlocks(project([{blocks}])).length).toBe(MAX_ITEMS);
    });
});
