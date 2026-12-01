import classNames from 'classnames';
import React from 'react';

import {enterProjectorMode} from '../../lib/projector-mode';

import styles from './menu-bar.css';

/*
 * Botón "Modo proyector" de la barra (A4): pantalla completa, bloques grandes y sin barras. Ícono
 * "monitor" de Lucide, con currentColor para que siga el color de la barra. La salida es el botón
 * flotante de components/projector-exit (o Esc).
 */
const handleKeyDown = e => {
    if (e.key === 'Enter' || e.key === ' ') enterProjectorMode();
};

const ProjectorModeToggle = () => (
    <div
        aria-label="Modo proyector"
        className={classNames(styles.menuBarItem, styles.noOffset, styles.hoverable)}
        role="button"
        tabIndex={0}
        title="Modo proyector (pantalla completa, bloques grandes)"
        onClick={enterProjectorMode}
        onKeyDown={handleKeyDown}
    >
        <svg
            aria-hidden="true"
            fill="none"
            height="20"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            viewBox="0 0 24 24"
            width="20"
        >
            <rect
                height="14"
                rx="2"
                width="20"
                x="2"
                y="3"
            />
            <line
                x1="8"
                x2="16"
                y1="21"
                y2="21"
            />
            <line
                x1="12"
                x2="12"
                y1="17"
                y2="21"
            />
        </svg>
    </div>
);

export default ProjectorModeToggle;
