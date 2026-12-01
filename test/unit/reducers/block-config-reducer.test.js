/* eslint-env jest */
import blockConfigReducer, {
    blockConfigInitialState,
    blockShowAllInitialState,
    setBlockConfig,
    setBlockShowAll,
    showAllReducer
} from '../../../src/reducers/block-config';

describe('reducer block-config', () => {
    test('arranca en null (proyecto libre)', () => {
        expect(blockConfigReducer(undefined, {type: 'cualquiera'})).toBe(blockConfigInitialState);
        expect(blockConfigInitialState).toBeNull();
    });

    test('guarda el config y vuelve a null con un valor vacío', () => {
        const config = {version: 1, blocks: ['a']};
        expect(blockConfigReducer(null, setBlockConfig(config))).toBe(config);
        expect(blockConfigReducer(config, setBlockConfig(undefined))).toBeNull();
    });
});

describe('reducer del chip "Mostrar todos los bloques"', () => {
    test('arranca apagado', () => {
        expect(showAllReducer(undefined, {type: 'cualquiera'})).toBe(blockShowAllInitialState);
        expect(blockShowAllInitialState).toBe(false);
    });

    test('se enciende y se apaga', () => {
        expect(showAllReducer(false, setBlockShowAll(true))).toBe(true);
        expect(showAllReducer(true, setBlockShowAll(false))).toBe(false);
    });

    test('vuelve a apagarse cuando cambia el config (otro proyecto, salir de la vista previa)', () => {
        expect(showAllReducer(true, setBlockConfig({version: 1}))).toBe(false);
        expect(showAllReducer(true, setBlockConfig(null))).toBe(false);
    });

    test('ignora otras acciones', () => {
        expect(showAllReducer(true, {type: 'otra'})).toBe(true);
    });
});
