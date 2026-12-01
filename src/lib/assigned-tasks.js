/*
 * Tareas asignadas del alumno — lógica pura del botón "Tareas" de la barra y del distintivo de la pestaña
 * "Tareas asignadas" (components/project-picker). No existe un estado "terminada": una tarea está
 * "en progreso" si el alumno ya tiene un proyecto clonado de esa plantilla (`sourceTemplateId`), y si no,
 * "sin empezar". El número que se muestra es el de las sin empezar.
 */

const getTaskId = task => (task && task.template ? task.template.id : task && task.id);

/**
 * @param {?Array} tasks - respuesta de GET /scratch-templates/assigned/:studentId (cada una con `template`).
 * @param {?Array} projects - respuesta de GET /scratch-projects/:studentId (cada una con `sourceTemplateId`).
 * @returns {number} - cuántas tareas asignadas todavía no tienen un proyecto del alumno. 0 si falta alguna
 *   de las dos listas (todavía no cargaron o fallaron): sin datos no se muestra ningún número.
 */
const countPendingTasks = function (tasks, projects) {
    if (!Array.isArray(tasks) || !Array.isArray(projects)) return 0;
    const started = new Set(projects.map(project => project && project.sourceTemplateId).filter(Boolean));
    return tasks.filter(task => {
        const id = getTaskId(task);
        return Boolean(id) && !started.has(id);
    }).length;
};

export {
    countPendingTasks as default
};
