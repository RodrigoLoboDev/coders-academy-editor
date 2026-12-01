import React, {useEffect, useRef} from 'react';
import PropTypes from 'prop-types';

import {parseObjectiveSteps} from '../../lib/task-mission';

import styles from './task-mission.css';

/*
 * Botón "📋 Misión" de la barra del alumno + el panel con la historia y los pasos de la tarea abierta. Solo se
 * dibuja cuando el proyecto abierto viene de una plantilla con relato o misión (ver StudentEditorRoute en
 * render-gui.jsx, que decide cuándo y también lo abre solo la primera vez por tarea).
 *
 * Reemplaza a la franja fija de 44 px que había debajo de la barra (TaskBanner): el contenido es el mismo,
 * pero ya no le quita alto al editor, que en la netbook es lo que más falta. El panel es `position: fixed`
 * para que no lo recorte la barra ni empuje el layout; se cierra con Esc, con un clic afuera o con el botón.
 */
const TaskMission = ({title, story, objective, isOpen, onToggle, onClose}) => {
    const wrapRef = useRef(null);
    const steps = parseObjectiveSteps(objective);

    useEffect(() => {
        if (!isOpen) return;
        const handleOutsideClick = e => {
            if (wrapRef.current && !wrapRef.current.contains(e.target)) onClose();
        };
        const handleEscape = e => {
            if (e.key === 'Escape') onClose();
        };
        // Fase de captura (true): el área de código frena el mousedown antes de que llegue al documento y,
        // sin esto, tocar el código no cerraba el panel.
        document.addEventListener('mousedown', handleOutsideClick, true);
        document.addEventListener('keydown', handleEscape);
        return () => {
            document.removeEventListener('mousedown', handleOutsideClick, true);
            document.removeEventListener('keydown', handleEscape);
        };
    }, [isOpen, onClose]);

    return (
        <div
            className={styles.anchor}
            ref={wrapRef}
        >
            <button
                aria-expanded={isOpen}
                className={styles.button}
                title={'Ver la misión de esta tarea'}
                type="button"
                onClick={onToggle}
            >
                {'📋 Misión'}
            </button>
            {isOpen && (
                <div
                    aria-label={title}
                    className={styles.panel}
                    role="dialog"
                >
                    <h2 className={styles.panelTitle}>{title}</h2>
                    {story && (
                        <div className={styles.section}>
                            <h3 className={styles.label}>{'📖 La historia'}</h3>
                            <p className={styles.text}>{story}</p>
                        </div>
                    )}
                    {steps.length > 0 && (
                        <div className={styles.section}>
                            <h3 className={styles.label}>{'🎯 Tu misión'}</h3>
                            <ol className={styles.objectiveList}>
                                {steps.map((step, index) => (
                                    // eslint-disable-next-line react/no-array-index-key
                                    <li key={index}>{step}</li>
                                ))}
                            </ol>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

TaskMission.propTypes = {
    isOpen: PropTypes.bool,
    objective: PropTypes.string,
    onClose: PropTypes.func.isRequired,
    onToggle: PropTypes.func.isRequired,
    story: PropTypes.string,
    title: PropTypes.string.isRequired
};

export default TaskMission;
