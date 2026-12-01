import bindAll from 'lodash.bindall';
import PropTypes from 'prop-types';
import React from 'react';
import {connect} from 'react-redux';
import VM from 'scratch-vm';

import DraftBanner from '../components/draft-banner/draft-banner.jsx';
import log from './log';
import {deleteDraft, draftKey, getDraft, saveDraft} from './draft-store';
import {setProjectChanged} from '../reducers/project-changed';
import {setProjectTitle} from '../reducers/project-title';
import {
    getIsAnyCreatingNewState,
    getIsLoading,
    getIsShowingWithId,
    getIsUpdating
} from '../reducers/project-state';

// Cuánto se espera sin cambios nuevos antes de copiar el borrador, y el tope máximo de espera si el
// alumno no para de editar (así un borrador nunca queda más viejo que esto).
const DEBOUNCE_MS = 5000;
const MAX_WAIT_MS = 30000;

/**
 * Borrador local (A3 de docs/ROADMAP.md). Copia el proyecto en la propia netbook mientras tiene
 * cambios sin guardar y, al volver a abrir ese proyecto, ofrece "Recuperar borrador". No reactiva el
 * autoguardado al servidor: el borrador vive solo en este equipo (lib/draft-store.js).
 *
 * - Escribe tras 5 s sin cambios (máx. 30 s seguidos) y al ocultar/cerrar la pestaña.
 * - Se borra cuando el proyecto se guarda en el servidor.
 * - Mientras el aviso está pendiente NO se escribe otro borrador encima del recuperable.
 * @param {React.Component} WrappedComponent componente al que se le agrega el borrador local
 * @returns {React.Component} WrappedComponent con borrador local
 */
const DraftSaverHOC = function (WrappedComponent) {
    class DraftSaverComponent extends React.Component {
        constructor (props) {
            super(props);
            bindAll(this, [
                'flushDraft',
                'handleDiscard',
                'handleProjectChanged',
                'handleRecover',
                'handleVisibilityChange',
                'writeDraft'
            ]);
            this.timer = null;
            this.firstDirtyAt = null;
            this.saveEpoch = 0;
            this.writing = false;
            this.state = {pendingDraft: null, recovering: false};
        }
        componentDidMount () {
            this.props.vm.on('PROJECT_CHANGED', this.handleProjectChanged);
            document.addEventListener('visibilitychange', this.handleVisibilityChange);
            window.addEventListener('pagehide', this.flushDraft);
        }
        componentDidUpdate (prevProps) {
            // Terminó de cargar un proyecto (con id): ¿quedó un borrador sin guardar de él?
            if (prevProps.isLoading && !this.props.isLoading && this.props.isShowingWithId) {
                this.checkForDraft(this.props.projectId);
            }
            // Terminó de guardarse en el servidor (guardar, crear o copiar): el borrador ya no hace falta.
            const justSaved = (prevProps.isUpdating && !this.props.isUpdating && this.props.isShowingWithId) ||
                (prevProps.isAnyCreatingNewState && !this.props.isAnyCreatingNewState &&
                    this.props.isShowingWithId);
            if (justSaved) {
                this.saveEpoch++;
                this.clearTimer();
                deleteDraft(prevProps.projectId);
                deleteDraft(this.props.projectId);
                this.dismissBanner();
            }
        }
        componentWillUnmount () {
            this.props.vm.removeListener('PROJECT_CHANGED', this.handleProjectChanged);
            document.removeEventListener('visibilitychange', this.handleVisibilityChange);
            window.removeEventListener('pagehide', this.flushDraft);
            this.clearTimer();
        }
        dismissBanner () {
            if (this.state.pendingDraft) this.setState({pendingDraft: null});
        }
        clearTimer () {
            clearTimeout(this.timer);
            this.timer = null;
            this.firstDirtyAt = null;
        }
        checkForDraft (projectId) {
            getDraft(projectId).then(draft => {
                // Si mientras tanto se abrió otro proyecto, este resultado ya no corresponde.
                if (draft && draftKey(projectId) === draftKey(this.props.projectId)) {
                    this.setState({pendingDraft: draft});
                }
            });
        }
        handleProjectChanged () {
            if (this.props.isLoading || this.state.pendingDraft || this.state.recovering) return;
            const now = Date.now();
            if (this.firstDirtyAt === null) this.firstDirtyAt = now;
            // Pasado el tope no se reinicia la espera: el temporizador en curso dispara igual.
            if (this.timer !== null && now - this.firstDirtyAt > MAX_WAIT_MS) return;
            clearTimeout(this.timer);
            this.timer = setTimeout(this.writeDraft, DEBOUNCE_MS);
        }
        handleVisibilityChange () {
            if (document.visibilityState === 'hidden') this.flushDraft();
        }
        flushDraft () {
            if (this.timer === null) return;
            clearTimeout(this.timer);
            this.writeDraft();
        }
        writeDraft () {
            this.timer = null;
            this.firstDirtyAt = null;
            if (this.writing || this.state.pendingDraft || this.state.recovering) return;
            if (!this.props.projectChanged || this.props.isLoading) return;
            const epoch = this.saveEpoch;
            const projectId = this.props.projectId;
            const title = this.props.projectTitle;
            this.writing = true;
            this.props.vm.saveProjectSb3()
                .then(blob => {
                    // Si el proyecto se guardó en el servidor mientras se armaba la copia, ya es vieja.
                    if (epoch !== this.saveEpoch) return null;
                    return saveDraft(projectId, {blob, title});
                })
                .catch(err => log.warn('No se pudo guardar el borrador local', err))
                .then(() => {
                    this.writing = false;
                });
        }
        handleRecover () {
            const draft = this.state.pendingDraft;
            if (!draft) return;
            this.setState({recovering: true});
            draft.blob.arrayBuffer()
                .then(buffer => this.props.vm.loadProject(buffer))
                .then(() => {
                    if (draft.title) this.props.onSetProjectTitle(draft.title);
                    // Es trabajo que el servidor todavía no tiene: queda marcado como "sin guardar".
                    setTimeout(() => this.props.onSetProjectChanged());
                    this.setState({pendingDraft: null, recovering: false});
                })
                .catch(err => {
                    log.warn('No se pudo recuperar el borrador local', err);
                    this.setState({recovering: false});
                });
        }
        handleDiscard () {
            deleteDraft(this.props.projectId);
            this.setState({pendingDraft: null});
        }
        render () {
            const {
                /* eslint-disable no-unused-vars */
                isAnyCreatingNewState,
                isLoading,
                isShowingWithId,
                isUpdating,
                onSetProjectChanged,
                onSetProjectTitle,
                projectChanged,
                projectId,
                projectTitle,
                /* eslint-enable no-unused-vars */
                ...componentProps
            } = this.props;
            return (
                <React.Fragment>
                    {this.state.pendingDraft && (
                        <DraftBanner
                            busy={this.state.recovering}
                            savedAt={this.state.pendingDraft.savedAt}
                            onDiscard={this.handleDiscard}
                            onRecover={this.handleRecover}
                        />
                    )}
                    <WrappedComponent {...componentProps} />
                </React.Fragment>
            );
        }
    }

    DraftSaverComponent.propTypes = {
        isAnyCreatingNewState: PropTypes.bool,
        isLoading: PropTypes.bool,
        isShowingWithId: PropTypes.bool,
        isUpdating: PropTypes.bool,
        onSetProjectChanged: PropTypes.func.isRequired,
        onSetProjectTitle: PropTypes.func.isRequired,
        projectChanged: PropTypes.bool,
        projectId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
        projectTitle: PropTypes.string,
        vm: PropTypes.instanceOf(VM).isRequired
    };

    const mapStateToProps = state => {
        const loadingState = state.scratchGui.projectState.loadingState;
        return {
            isAnyCreatingNewState: getIsAnyCreatingNewState(loadingState),
            isLoading: getIsLoading(loadingState),
            isShowingWithId: getIsShowingWithId(loadingState),
            isUpdating: getIsUpdating(loadingState),
            projectChanged: state.scratchGui.projectChanged,
            projectId: state.scratchGui.projectState.projectId,
            projectTitle: state.scratchGui.projectTitle,
            vm: state.scratchGui.vm
        };
    };
    const mapDispatchToProps = dispatch => ({
        onSetProjectChanged: () => dispatch(setProjectChanged()),
        onSetProjectTitle: title => dispatch(setProjectTitle(title))
    });
    const mergeProps = (stateProps, dispatchProps, ownProps) => Object.assign(
        {}, stateProps, dispatchProps, ownProps
    );
    return connect(
        mapStateToProps,
        mapDispatchToProps,
        mergeProps
    )(DraftSaverComponent);
};

export {
    DraftSaverHOC as default
};
