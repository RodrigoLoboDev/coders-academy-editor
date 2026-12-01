import PropTypes from 'prop-types';
import React from 'react';

import styles from './draft-banner.css';

const formatDate = savedAt => new Date(savedAt).toLocaleString('es-AR', {
    day: 'numeric',
    month: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
});

/*
 * Aviso de borrador sin guardar (A3, ver lib/draft-saver-hoc.jsx). Aparece al abrir un proyecto del
 * que quedó una copia local con cambios que no llegaron al servidor.
 */
const DraftBanner = ({busy, savedAt, onDiscard, onRecover}) => (
    <div
        className={styles.banner}
        role="alert"
    >
        <p className={styles.text}>
            {'Hay un borrador sin guardar de este proyecto ('}{formatDate(savedAt)}{').'}
        </p>
        <div className={styles.actions}>
            <button
                className={`${styles.button} ${styles.recover}`}
                disabled={busy}
                type="button"
                onClick={onRecover}
            >
                {'Recuperar borrador'}
            </button>
            <button
                className={`${styles.button} ${styles.discard}`}
                disabled={busy}
                type="button"
                onClick={onDiscard}
            >
                {'Descartar'}
            </button>
        </div>
    </div>
);

DraftBanner.propTypes = {
    busy: PropTypes.bool,
    onDiscard: PropTypes.func.isRequired,
    onRecover: PropTypes.func.isRequired,
    savedAt: PropTypes.number.isRequired
};

export default DraftBanner;
