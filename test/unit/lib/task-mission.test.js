/* eslint-env jest */
import {hasTaskContent, parseObjectiveSteps} from '../../../src/lib/task-mission';

describe('parseObjectiveSteps', () => {
    test('separa un paso por línea y limpia espacios y líneas vacías', () => {
        expect(parseObjectiveSteps('  Mové al gato \n\n Girá 15 grados\n   \nRepetí')).toEqual([
            'Mové al gato', 'Girá 15 grados', 'Repetí'
        ]);
    });

    test('un texto de un solo párrafo (plantillas viejas) es un paso', () => {
        expect(parseObjectiveSteps('Hacé que el gato salte')).toEqual(['Hacé que el gato salte']);
    });

    test('sin texto no hay pasos', () => {
        expect(parseObjectiveSteps('')).toEqual([]);
        expect(parseObjectiveSteps(null)).toEqual([]);
        expect(parseObjectiveSteps(undefined)).toEqual([]);
        expect(parseObjectiveSteps('  \n  ')).toEqual([]);
    });
});

describe('hasTaskContent', () => {
    test('hay contenido con relato, con misión o con ambos', () => {
        expect(hasTaskContent({story: 'Había una vez', objective: null})).toBe(true);
        expect(hasTaskContent({story: null, objective: 'Paso 1'})).toBe(true);
        expect(hasTaskContent({story: 'x', objective: 'y'})).toBe(true);
    });

    test('sin relato ni misión no hay contenido', () => {
        expect(hasTaskContent({story: '', objective: ''})).toBe(false);
        expect(hasTaskContent({story: '   ', objective: '\n'})).toBe(false);
        expect(hasTaskContent({story: null, objective: null})).toBe(false);
        expect(hasTaskContent(null)).toBe(false);
        expect(hasTaskContent(undefined)).toBe(false);
    });
});
