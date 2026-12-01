import classNames from 'classnames';
import React, {useCallback} from 'react';
import PropTypes from 'prop-types';
import {connect} from 'react-redux';

import {setBlockShowAll} from '../../reducers/block-config';

import styles from './menu-bar.css';

/*
 * Bloque B (paso 4a) — "Mostrar todos los bloques" del alumno, como ícono de la barra (junto al tamaño de
 * bloques, el modo proyector y el tema). Aparece solo si la docente activó `allowShowAll` en el config de
 * bloques de la plantilla (ventana "Bloques habilitados"); sin ese permiso no se dibuja nada. Ojo: al elegir
 * ver todos queda resaltado y con el ojo tachado; tocarlo de nuevo vuelve a los bloques de la tarea. La
 * elección es de la sesión y se reinicia al cambiar el config (ver reducers/block-config.js). También aparece
 * en la vista previa de la docente, que usa la misma prop `blockConfig`. Íconos "eye" / "eye-off" de Lucide,
 * con currentColor para seguir el color de la barra.
 */
const LABEL_SHOW = 'Mostrar todos los bloques';
const LABEL_HIDE = 'Solo los bloques de la tarea';

const ShowAllBlocksToggle = ({available, showAll, onSetShowAll}) => {
    const handleClick = useCallback(() => onSetShowAll(!showAll), [onSetShowAll, showAll]);
    const handleKeyDown = useCallback(e => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSetShowAll(!showAll);
        }
    }, [onSetShowAll, showAll]);
    if (!available) return null;
    const label = showAll ? LABEL_HIDE : LABEL_SHOW;
    return (
        <div
            aria-label={label}
            aria-pressed={showAll}
            className={classNames(styles.menuBarItem, styles.noOffset, styles.hoverable, {
                [styles.active]: showAll
            })}
            role="button"
            tabIndex={0}
            title={label}
            onClick={handleClick}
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
                {showAll ? (
                    <g>
                        <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
                        <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
                        <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
                        <line
                            x1="2"
                            x2="22"
                            y1="2"
                            y2="22"
                        />
                    </g>
                ) : (
                    <g>
                        <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                        <circle
                            cx="12"
                            cy="12"
                            r="3"
                        />
                    </g>
                )}
            </svg>
        </div>
    );
};

ShowAllBlocksToggle.propTypes = {
    available: PropTypes.bool,
    onSetShowAll: PropTypes.func.isRequired,
    showAll: PropTypes.bool
};

const mapStateToProps = state => ({
    available: Boolean(state.scratchGui.blockConfig && state.scratchGui.blockConfig.allowShowAll === true),
    showAll: state.scratchGui.blockShowAll
});

const mapDispatchToProps = dispatch => ({
    onSetShowAll: showAll => dispatch(setBlockShowAll(showAll))
});

export default connect(mapStateToProps, mapDispatchToProps)(ShowAllBlocksToggle);
