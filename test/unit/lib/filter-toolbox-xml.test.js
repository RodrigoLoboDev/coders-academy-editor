/* eslint-env jest */
import filterToolboxXML, {getEffectiveBlockConfig, isRestrictive} from '../../../src/lib/filter-toolbox-xml';

// El jsdom de jest 21 no trae XMLSerializer (los navegadores sí): se simula con outerHTML, que
// alcanza porque los tests miran qué bloques y categorías quedan, no el formato exacto.
beforeAll(() => {
    global.XMLSerializer = class {
        serializeToString (doc) {
            return doc.documentElement.outerHTML;
        }
    };
});

// Paleta mínima con la misma forma que arma make-toolbox-xml.js.
const XML = `<xml style="display: none">
<category name="Motion" id="motion" colour="#4C97FF" secondaryColour="#3373CC">
    <block type="motion_movesteps">
        <value name="STEPS"><shadow type="math_number"><field name="NUM">10</field></shadow></value>
    </block>
    <block type="motion_turnright"/>
    <sep gap="36"/>
    <block type="motion_gotoxy"/>
    <sep gap="36"/>
</category>
<sep gap="36"/>
<category name="Events" id="events" colour="#FFBF00" secondaryColour="#CC9900">
    <block type="event_whenflagclicked"/>
    <block type="event_broadcast"/>
    <sep gap="36"/>
</category>
<sep gap="36"/>
<category name="Variables" id="variables" colour="#FF8C1A" secondaryColour="#DB6E00" custom="VARIABLE"></category>
<sep gap="36"/>
<category name="Pen" id="pen" colour="#0fBD8C" secondaryColour="#0DA57A">
    <block type="pen_clear"/>
</category>
</xml>`;

const parse = xml => new DOMParser().parseFromString(xml, 'text/xml');
const ids = xml => Array.from(parse(xml).getElementsByTagName('category')).map(c => c.getAttribute('id'));
const types = xml => Array.from(parse(xml).getElementsByTagName('block')).map(b => b.getAttribute('type'));

describe('isRestrictive', () => {
    test('null, undefined y config vacío no limitan', () => {
        expect(isRestrictive(null)).toBe(false);
        expect(isRestrictive(undefined)).toBe(false);
        expect(isRestrictive({version: 1, blocks: [], armedBlocks: []})).toBe(false);
    });
    test('con bloques o bloques armados limita', () => {
        expect(isRestrictive({blocks: ['motion_movesteps']})).toBe(true);
        expect(isRestrictive({blocks: [], armedBlocks: ['control_forever']})).toBe(true);
    });
});

describe('filterToolboxXML', () => {
    test('sin config devuelve el XML idéntico (proyecto libre)', () => {
        expect(filterToolboxXML(XML, null)).toBe(XML);
        expect(filterToolboxXML(XML, {blocks: []})).toBe(XML);
    });

    test('deja solo los bloques habilitados y descarta categorías vacías', () => {
        const out = filterToolboxXML(XML, {blocks: ['motion_movesteps', 'event_whenflagclicked']});
        expect(types(out)).toEqual(['motion_movesteps', 'event_whenflagclicked', 'pen_clear']);
        expect(ids(out)).toEqual(['motion', 'events', 'pen']);
    });

    test('conserva los valores anidados (shadow) del bloque habilitado', () => {
        const out = filterToolboxXML(XML, {blocks: ['motion_movesteps']});
        expect(out).toContain('<field name="NUM">10</field>');
    });

    test('una categoría sin ningún bloque habilitado desaparece', () => {
        const out = filterToolboxXML(XML, {blocks: ['motion_movesteps']});
        expect(ids(out)).not.toContain('events');
    });

    test('armedBlocks se ven aunque no estén en blocks', () => {
        const out = filterToolboxXML(XML, {blocks: ['motion_movesteps'], armedBlocks: ['event_broadcast']});
        expect(types(out)).toContain('event_broadcast');
        expect(types(out)).not.toContain('event_whenflagclicked');
    });

    test('no quedan separadores al principio ni dos seguidos dentro de una categoría', () => {
        const out = filterToolboxXML(XML, {blocks: ['motion_gotoxy', 'motion_turnright']});
        const motion = parse(out).getElementsByTagName('category')[0];
        const tags = Array.from(motion.childNodes).filter(n => n.nodeType === 1).map(n => n.tagName);
        expect(tags[0]).toBe('block');
        tags.forEach((tag, i) => {
            if (tag === 'sep') expect(tags[i - 1]).toBe('block');
        });
    });

    test('Variables solo aparece si su id está en blocks', () => {
        expect(ids(filterToolboxXML(XML, {blocks: ['motion_movesteps']}))).not.toContain('variables');
        expect(ids(filterToolboxXML(XML, {blocks: ['motion_movesteps', 'variables']}))).toContain('variables');
    });

    test('las extensiones no se tocan hasta el paso 4', () => {
        const out = filterToolboxXML(XML, {blocks: ['motion_movesteps']});
        expect(types(out)).toContain('pen_clear');
    });

    test('si el XML no se puede leer devuelve el original', () => {
        expect(filterToolboxXML('<xml><category', {blocks: ['motion_movesteps']})).toBe('<xml><category');
    });
});

describe('getEffectiveBlockConfig', () => {
    const allowed = {blocks: ['motion_movesteps'], allowShowAll: true};
    const notAllowed = {blocks: ['motion_movesteps'], allowShowAll: false};

    test('sin elegir ver todo, rige el config', () => {
        expect(getEffectiveBlockConfig(allowed, false)).toBe(allowed);
    });

    test('con permiso de la docente y elegido, muestra todo (null)', () => {
        expect(getEffectiveBlockConfig(allowed, true)).toBeNull();
    });

    test('sin permiso, el config rige aunque showAll llegue en true', () => {
        expect(getEffectiveBlockConfig(notAllowed, true)).toBe(notAllowed);
        expect(getEffectiveBlockConfig({blocks: ['a']}, true)).toEqual({blocks: ['a']});
    });

    test('proyecto libre (config null) sigue en null', () => {
        expect(getEffectiveBlockConfig(null, true)).toBeNull();
        expect(getEffectiveBlockConfig(null, false)).toBeNull();
    });
});
