/*
 * Misión de la tarea asignada (components/task-mission) — lógica pura. La docente escribe la misión como una
 * lista de pasos que viaja como un solo texto, un paso por línea (ver ObjectiveListEditor en
 * components/template-picker): acá se vuelve a separar para mostrarla. Compatible con plantillas viejas con un
 * solo párrafo, que se ven como una lista de un paso.
 */

/**
 * @param {?string} objective - texto de la misión, un paso por línea.
 * @returns {Array.<string>} - los pasos, sin espacios sobrantes ni líneas vacías.
 */
const parseObjectiveSteps = function (objective) {
    if (!objective) return [];
    return objective.split('\n')
        .map(step => step.trim())
        .filter(Boolean);
};

/**
 * @param {?{story: ?string, objective: ?string}} task - datos de la tarea abierta.
 * @returns {boolean} - true si hay algo que mostrar (relato o al menos un paso de la misión).
 */
const hasTaskContent = function (task) {
    if (!task) return false;
    const story = typeof task.story === 'string' ? task.story.trim() : '';
    return story.length > 0 || parseObjectiveSteps(task.objective).length > 0;
};

export {
    hasTaskContent,
    parseObjectiveSteps
};
