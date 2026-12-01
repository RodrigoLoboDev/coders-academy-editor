/*
 * Bloque B del roadmap (paso 3) — pedidos a la API de Coders Academy para el config de bloques de
 * una plantilla. Van por separado del guardado del proyecto (save-project-to-server.js): es un
 * PATCH aparte a la misma plantilla. El token de la docente solo va en el header, no se registra.
 */

const templateUrl = templateId => `${process.env.API_URL}/admin/scratch-templates/${templateId}`;

// La API responde 400 con {message: "..."} (texto, o lista de textos) cuando el config no es válido.
const readErrorMessage = function (response) {
    return response.json()
        .catch(() => ({}))
        .then(body => {
            const message = Array.isArray(body.message) ? body.message.join(' ') : body.message;
            return new Error(message || `No se pudo guardar la configuración (${response.status})`);
        });
};

/**
 * @param {string} templateId - id de la plantilla (ya guardada).
 * @param {?object} blockConfig - config completo, o null para volver a todos los bloques.
 * @param {string} token - token de la docente/admin.
 * @returns {Promise<object>} - la plantilla actualizada.
 */
const saveBlockConfig = function (templateId, blockConfig, token) {
    return fetch(templateUrl(templateId), {
        method: 'PATCH',
        headers: {'Content-Type': 'application/json', 'Authorization': `Bearer ${token}`},
        body: JSON.stringify({blockConfig})
    }).then(response => {
        if (!response.ok) {
            return readErrorMessage(response).then(error => {
                throw error;
            });
        }
        return response.json();
    });
};

/**
 * @param {string} templateId - id de la plantilla.
 * @param {string} token - token de la docente/admin.
 * @returns {Promise<?object>} - el blockConfig guardado, o null si la plantilla es libre.
 */
const fetchBlockConfig = function (templateId, token) {
    return fetch(templateUrl(templateId), {headers: {Authorization: `Bearer ${token}`}})
        .then(response => {
            if (!response.ok) throw new Error(`No se pudo leer la plantilla (${response.status})`);
            return response.json();
        })
        .then(template => template.blockConfig || null);
};

export {
    fetchBlockConfig,
    saveBlockConfig as default
};
