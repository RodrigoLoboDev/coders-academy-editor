/* eslint-env jest */
import countPendingTasks from '../../../src/lib/assigned-tasks';

const task = id => ({id, template: {id, title: `Tarea ${id}`}});

describe('countPendingTasks', () => {
    test('todas sin empezar cuando el alumno no tiene proyectos de plantilla', () => {
        expect(countPendingTasks([task('a'), task('b')], [])).toBe(2);
    });

    test('no cuenta las tareas que ya tienen un proyecto del alumno', () => {
        const projects = [{id: 'p1', sourceTemplateId: 'a'}];
        expect(countPendingTasks([task('a'), task('b')], projects)).toBe(1);
    });

    test('con todas empezadas da 0', () => {
        const projects = [{sourceTemplateId: 'a'}, {sourceTemplateId: 'b'}];
        expect(countPendingTasks([task('a'), task('b')], projects)).toBe(0);
    });

    test('los proyectos libres (sin sourceTemplateId) no cuentan como empezados', () => {
        const projects = [{id: 'p1', sourceTemplateId: null}, {id: 'p2'}];
        expect(countPendingTasks([task('a')], projects)).toBe(1);
    });

    test('sin alguna de las dos listas no hay número (0)', () => {
        expect(countPendingTasks(null, [])).toBe(0);
        expect(countPendingTasks([task('a')], null)).toBe(0);
        expect(countPendingTasks(undefined, undefined)).toBe(0);
    });

    test('lista vacía de tareas da 0', () => {
        expect(countPendingTasks([], [{sourceTemplateId: 'a'}])).toBe(0);
    });

    test('acepta tareas con el id en la raíz y descarta las sin id', () => {
        expect(countPendingTasks([{id: 'a'}, {}, null], [])).toBe(1);
    });
});
