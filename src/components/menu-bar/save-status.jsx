import {connect} from 'react-redux';
import {defineMessages, FormattedMessage} from 'react-intl';
import PropTypes from 'prop-types';
import React from 'react';

import InlineMessages from '../../containers/inline-messages.jsx';

import {
    createProject,
    getIsShowingWithId,
    getIsShowingWithoutId,
    manualUpdateProject
} from '../../reducers/project-state';

import {
    filterInlineAlerts
} from '../../reducers/alerts';

import styles from './save-status.css';
import saveIcon from './icon--save.svg';

const messages = defineMessages({
    saved: {
        defaultMessage: 'Guardado',
        description: 'Estado fijo de la barra cuando el proyecto no tiene cambios sin guardar',
        id: 'gui.menuBar.savedStatus'
    }
});

// Wrapper for inline messages in the nav bar, which are all related to saving.
// Show any inline messages if present, else show the "Save Now" button if the
// project has changed.
// We decided to not use an inline message for "Save Now" because it is a reflection
// of the project state, rather than an event.
//
// 29/11/2026 — dos cambios de piel, la lógica de guardado no cambia:
//  - "Guardar ahora" era texto suelto y se confundía con un rótulo: ahora es un botón amarillo de la marca
//    con ícono de disquete.
//  - Sin cambios en un proyecto ya guardado no se mostraba nada (tras los segundos de "Proyecto guardado"),
//    así que no había forma de saber si el trabajo estaba a salvo: ahora queda fijo "✓ Guardado".
const SaveStatus = ({
    alertsList,
    projectChanged,
    isShowingWithId,
    isShowingWithoutId,
    onClickSave,
    onClickCreateNew
}) => {
    if (filterInlineAlerts(alertsList).length > 0) {
        return <InlineMessages />;
    }
    if (projectChanged) {
        return (
            <button
                className={styles.saveNow}
                type="button"
                onClick={isShowingWithoutId ? onClickCreateNew : onClickSave}
            >
                <img
                    alt=""
                    className={styles.saveIcon}
                    draggable={false}
                    src={saveIcon}
                />
                <FormattedMessage
                    defaultMessage="Save Now"
                    description="Title bar link for saving now"
                    id="gui.menuBar.saveNowLink"
                />
            </button>
        );
    }
    if (isShowingWithId) {
        return (
            <span className={styles.saved}>
                {'✓ '}
                <FormattedMessage {...messages.saved} />
            </span>
        );
    }
    return null;
};

SaveStatus.propTypes = {
    alertsList: PropTypes.arrayOf(PropTypes.object),
    isShowingWithId: PropTypes.bool,
    isShowingWithoutId: PropTypes.bool,
    onClickCreateNew: PropTypes.func,
    onClickSave: PropTypes.func,
    projectChanged: PropTypes.bool
};

const mapStateToProps = state => ({
    alertsList: state.scratchGui.alerts.alertsList,
    projectChanged: state.scratchGui.projectChanged,
    // manualUpdateProject solo transiciona desde SHOWING_WITH_ID — un proyecto en blanco recién
    // abierto está en SHOWING_WITHOUT_ID y necesita createProject en su lugar (bug encontrado
    // probando en local: el click no hacía nada, ni error ni request de red).
    isShowingWithoutId: getIsShowingWithoutId(state.scratchGui.projectState.loadingState),
    isShowingWithId: getIsShowingWithId(state.scratchGui.projectState.loadingState)
});

const mapDispatchToProps = dispatch => ({
    onClickSave: () => dispatch(manualUpdateProject()),
    onClickCreateNew: () => dispatch(createProject())
});

export default connect(
    mapStateToProps,
    mapDispatchToProps
)(SaveStatus);
