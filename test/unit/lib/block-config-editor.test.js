/* eslint-env jest */
import {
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
} from '../../../src/lib/block-config-editor';
import fetchSaveBlockConfig, {fetchBlockConfig} from '../../../src/lib/save-block-config';

const SPRITE_XML = `<xml>
<category id="motion"><block type="motion_movesteps"/><sep gap="36"/><block type="motion_turnright"/></category>
<category id="events"><block type="event_whenflagclicked"/><block type="event_whenthisspriteclicked"/></category>
<category id="variables" custom="VARIABLE"></category>
<category id="pen"><block type="pen_clear"/></category>
</xml>`;
const STAGE_XML = `<xml>
<category id="motion"><label text="Escenario"/></category>
<category id="events"><block type="event_whenflagclicked"/><block type="event_whenstageclicked"/></category>
</xml>`;

const catalog = buildCatalog([SPRITE_XML, STAGE_XML]);
const byId = id => catalog.find(category => category.id === id);

describe('buildCatalog', () => {
    test('devuelve las 9 categorías propias en el orden de la paleta', () => {
        expect(catalog.map(category => category.id)).toEqual([
            'motion', 'looks', 'sound', 'events', 'control', 'sensing', 'operators', 'variables', 'myBlocks'
        ]);
    });

    test('une los bloques del sprite y del Escenario sin repetir', () => {
        expect(byId('events').blocks).toEqual([
            'event_whenflagclicked', 'event_whenthisspriteclicked', 'event_whenstageclicked'
        ]);
        expect(byId('motion').blocks).toEqual(['motion_movesteps', 'motion_turnright']);
    });

    test('Variables y Mis bloques son dinámicas y no traen lista de bloques', () => {
        expect(byId('variables')).toMatchObject({custom: true, blocks: []});
        expect(byId('myBlocks')).toMatchObject({custom: true, blocks: []});
    });

    test('las extensiones no entran al catálogo (paso 4)', () => {
        const all = catalog.reduce((list, category) => list.concat(category.blocks), []);
        expect(all).not.toContain('pen_clear');
    });

    test('un XML ilegible se ignora', () => {
        expect(buildCatalog(['<xml><category'])[0].blocks).toEqual([]);
    });
});

describe('selección', () => {
    test('selectionFromConfig lee blocks; sin config es vacía', () => {
        expect(Array.from(selectionFromConfig({blocks: ['a', 'b']}))).toEqual(['a', 'b']);
        expect(selectionFromConfig(null).size).toBe(0);
    });

    test('toggleItem no modifica el original', () => {
        const before = new Set(['a']);
        const after = toggleItem(before, 'b');
        expect(before.has('b')).toBe(false);
        expect(after.has('b')).toBe(true);
        expect(toggleItem(after, 'b').has('b')).toBe(false);
    });

    test('setCategory marca y desmarca todos los bloques de la categoría', () => {
        const on = setCategory(new Set(), byId('motion'), true);
        expect(Array.from(on).sort()).toEqual(['motion_movesteps', 'motion_turnright']);
        expect(setCategory(on, byId('motion'), false).size).toBe(0);
    });

    test('setCategory en una dinámica usa el id de la categoría', () => {
        expect(setCategory(new Set(), byId('variables'), true).has('variables')).toBe(true);
    });

    test('categoryState: none, some y all', () => {
        expect(categoryState(new Set(), byId('motion'))).toEqual({state: 'none', checked: 0, total: 2});
        expect(categoryState(new Set(['motion_movesteps']), byId('motion')).state).toBe('some');
        expect(categoryState(new Set(['motion_movesteps', 'motion_turnright']), byId('motion')).state).toBe('all');
        expect(categoryState(new Set(['variables']), byId('variables')).state).toBe('all');
    });
});

describe('atajos', () => {
    test('Todos marca todo, incluidas las categorías dinámicas', () => {
        const all = applyPreset(catalog, 'all');
        expect(all.has('motion_movesteps')).toBe(true);
        expect(all.has('variables')).toBe(true);
        expect(all.has('myBlocks')).toBe(true);
    });

    test('Ninguno deja la selección vacía', () => {
        expect(applyPreset(catalog, 'none').size).toBe(0);
    });

    test('Solo Movimiento y Eventos', () => {
        const basic = applyPreset(catalog, 'basic');
        expect(basic.has('motion_movesteps')).toBe(true);
        expect(basic.has('event_whenflagclicked')).toBe(true);
        expect(basic.has('variables')).toBe(false);
        expect(categoryState(basic, byId('control')).state).toBe('none');
    });
});

describe('extensiones en la selección', () => {
    test('extensionsFromConfig lee extensions; sin config es vacía', () => {
        expect(Array.from(extensionsFromConfig({extensions: ['pen', 'music']}))).toEqual(['pen', 'music']);
        expect(extensionsFromConfig(null).size).toBe(0);
        expect(extensionsFromConfig({}).size).toBe(0);
    });

    test('el atajo Todos marca todas las extensiones; Ninguno y el básico, ninguna', () => {
        const ids = ['music', 'pen', 'ev3'];
        expect(Array.from(presetExtensions('all', ids))).toEqual(ids);
        expect(presetExtensions('none', ids).size).toBe(0);
        expect(presetExtensions('basic', ids).size).toBe(0);
    });
});

describe('buildBlockConfig y validateBlockConfig', () => {
    const config = buildBlockConfig({
        selected: new Set(['motion_turnright', 'motion_movesteps']),
        armedBlocks: ['control_forever'],
        allowShowAll: true
    });

    test('arma el contrato completo con extensions vacío', () => {
        expect(config).toEqual({
            version: 1,
            blocks: ['motion_movesteps', 'motion_turnright'],
            extensions: [],
            armedBlocks: ['control_forever'],
            allowShowAll: true
        });
    });

    test('un config bien armado valida', () => {
        expect(validateBlockConfig(config)).toBeNull();
    });

    test('rechaza otra versión, textos vacíos o largos, listas gigantes y tipos mal', () => {
        expect(validateBlockConfig(Object.assign({}, config, {version: 2}))).not.toBeNull();
        expect(validateBlockConfig(Object.assign({}, config, {blocks: ['']}))).not.toBeNull();
        expect(validateBlockConfig(Object.assign({}, config, {blocks: ['a'.repeat(101)]}))).not.toBeNull();
        expect(validateBlockConfig(Object.assign({}, config, {blocks: new Array(2001).fill('a')}))).not.toBeNull();
        expect(validateBlockConfig(Object.assign({}, config, {allowShowAll: 'si'}))).not.toBeNull();
        expect(validateBlockConfig(null)).not.toBeNull();
    });

    test('arma las extensiones tildadas, ordenadas', () => {
        const withExt = buildBlockConfig({
            selected: new Set(['motion_movesteps']),
            extensions: new Set(['pen', 'music']),
            armedBlocks: [],
            allowShowAll: false
        });
        expect(withExt.extensions).toEqual(['music', 'pen']);
        expect(validateBlockConfig(withExt)).toBeNull();
    });

    test('un config con solo extensiones no está vacío', () => {
        const onlyExt = buildBlockConfig({selected: new Set(), extensions: new Set(['pen']), armedBlocks: [], allowShowAll: false});
        expect(isEmptyConfig(onlyExt)).toBe(false);
    });

    test('isEmptyConfig avisa cuando no queda ningún bloque disponible', () => {
        expect(isEmptyConfig(buildBlockConfig({selected: new Set(), armedBlocks: [], allowShowAll: false}))).toBe(true);
        expect(isEmptyConfig(config)).toBe(false);
    });
});

describe('save-block-config', () => {
    const originalFetch = global.fetch;
    afterEach(() => {
        global.fetch = originalFetch;
    });

    test('PATCH con el token en el header y el config en el cuerpo', () => {
        global.fetch = jest.fn(() => Promise.resolve({ok: true, json: () => Promise.resolve({id: 't1'})}));
        return fetchSaveBlockConfig('t1', {version: 1}, 'TOKEN-DE-PRUEBA').then(result => {
            expect(result).toEqual({id: 't1'});
            const [url, options] = global.fetch.mock.calls[0];
            expect(url).toMatch(/\/admin\/scratch-templates\/t1$/);
            expect(options.method).toBe('PATCH');
            expect(options.headers.Authorization).toBe('Bearer TOKEN-DE-PRUEBA');
            expect(JSON.parse(options.body)).toEqual({blockConfig: {version: 1}});
        });
    });

    test('null se manda tal cual (vuelve a todos los bloques)', () => {
        global.fetch = jest.fn(() => Promise.resolve({ok: true, json: () => Promise.resolve({})}));
        return fetchSaveBlockConfig('t1', null, 'x').then(() => {
            expect(JSON.parse(global.fetch.mock.calls[0][1].body)).toEqual({blockConfig: null});
        });
    });

    test('un 400 muestra el mensaje de la API', () => {
        global.fetch = jest.fn(() => Promise.resolve({
            ok: false,
            status: 400,
            json: () => Promise.resolve({message: 'blockConfig.version tiene que ser 1'})
        }));
        return fetchSaveBlockConfig('t1', {}, 'x').then(
            () => {
                throw new Error('debería haber fallado');
            },
            error => expect(error.message).toBe('blockConfig.version tiene que ser 1')
        );
    });

    test('un error sin cuerpo cae a un mensaje con el código', () => {
        global.fetch = jest.fn(() => Promise.resolve({ok: false, status: 500, json: () => Promise.reject(new Error('x'))}));
        return fetchSaveBlockConfig('t1', {}, 'x').then(
            () => {
                throw new Error('debería haber fallado');
            },
            error => expect(error.message).toContain('(500)')
        );
    });

    test('fetchBlockConfig devuelve el config o null', () => {
        global.fetch = jest.fn(() => Promise.resolve({ok: true, json: () => Promise.resolve({blockConfig: {version: 1}})}));
        return fetchBlockConfig('t1', 'x').then(config => {
            expect(config).toEqual({version: 1});
            global.fetch = jest.fn(() => Promise.resolve({ok: true, json: () => Promise.resolve({title: 'x'})}));
            return fetchBlockConfig('t1', 'x').then(none => expect(none).toBeNull());
        });
    });
});
