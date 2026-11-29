import PropTypes from 'prop-types';
import React from 'react';
import {compose} from 'redux';
import {connect} from 'react-redux';
import VM from 'scratch-vm';
import Renderer from 'scratch-render';

import ErrorBoundaryHOC from '../lib/error-boundary-hoc.jsx';
import {getIsError} from '../reducers/project-state';
import FontLoaderHOC from '../lib/font-loader-hoc.jsx';
import LocalizationHOC from '../lib/localization-hoc.jsx';
import ProjectFetcherHOC from '../lib/project-fetcher-hoc.jsx';
import TitledHOC from '../lib/titled-hoc.jsx';
import storage from '../lib/storage';
import vmListenerHOC from '../lib/vm-listener-hoc.jsx';
import vmManagerHOC from '../lib/vm-manager-hoc.jsx';

import Alerts from './alerts.jsx';
import StageWrapper from './stage-wrapper.jsx';
import {STAGE_DISPLAY_SIZES} from '../lib/layout-constants';
import alertStyles from '../components/gui/gui.css';

const {RequestMetadata, setMetadata, unsetMetadata} = storage.scratchFetch;

const setProjectIdMetadata = projectId => {
    if (projectId && projectId !== '0') {
        setMetadata(RequestMetadata.ProjectId, projectId);
    } else {
        unsetMetadata(RequestMetadata.ProjectId);
    }
};

let isRendererSupported = null;

/*
 * 29/11/2026 — GUI reducido para el reproductor de /jugar/:id (entrada `jugar`). Equivale a
 * containers/gui.jsx + components/gui/gui.jsx en modo `isPlayerOnly`, pero SIN importar nada del
 * editor (bloques, disfraces, sonidos, bibliotecas, menús, mochila, tutoriales), que era lo que
 * hacía bajar ~5 MB para jugar. Si cambia el modo `isPlayerOnly` de components/gui/gui.jsx
 * (la rama que devuelve <StageWrapper>), replicarlo acá.
 */
class PlayerGUI extends React.Component {
    componentDidMount () {
        this.props.onStorageInit(storage);
        setProjectIdMetadata(this.props.projectId);
    }
    componentDidUpdate (prevProps) {
        if (this.props.projectId !== prevProps.projectId) {
            setProjectIdMetadata(this.props.projectId);
        }
    }
    render () {
        if (this.props.isError) {
            throw new Error(
                `Error in Scratch GUI [location=${window.location}]: ${this.props.error}`);
        }
        if (isRendererSupported === null) {
            isRendererSupported = Renderer.isSupported();
        }
        const {
            alertsVisible,
            fetchingProject,
            isFullScreen,
            isLoading,
            isRtl,
            loadingStateVisible,
            playerExtras,
            vm
        } = this.props;
        return (
            <StageWrapper
                isFullScreen={isFullScreen}
                isPlayerOnly
                isRendererSupported={isRendererSupported}
                isRtl={isRtl}
                loading={fetchingProject || isLoading || loadingStateVisible}
                stageSize={STAGE_DISPLAY_SIZES.playerLarge}
                vm={vm}
            >
                {alertsVisible ? (
                    <Alerts className={alertStyles.alertsContainer} />
                ) : null}
                {playerExtras}
            </StageWrapper>
        );
    }
}

PlayerGUI.propTypes = {
    alertsVisible: PropTypes.bool,
    error: PropTypes.oneOfType([PropTypes.object, PropTypes.string]),
    fetchingProject: PropTypes.bool,
    isError: PropTypes.bool,
    isFullScreen: PropTypes.bool,
    isLoading: PropTypes.bool,
    isRtl: PropTypes.bool,
    loadingStateVisible: PropTypes.bool,
    onStorageInit: PropTypes.func,
    playerExtras: PropTypes.node,
    projectId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    vm: PropTypes.instanceOf(VM).isRequired
};

PlayerGUI.defaultProps = {
    onStorageInit: storageInstance => storageInstance.addOfficialScratchWebStores()
};

const mapStateToProps = state => ({
    alertsVisible: state.scratchGui.alerts.visible,
    error: state.scratchGui.projectState.error,
    isError: getIsError(state.scratchGui.projectState.loadingState),
    isFullScreen: state.scratchGui.mode.isFullScreen,
    isRtl: state.locales.isRtl,
    loadingStateVisible: state.scratchGui.modals.loadingProject,
    projectId: state.scratchGui.projectState.projectId,
    vm: state.scratchGui.vm
});

const ConnectedPlayerGUI = connect(mapStateToProps)(PlayerGUI);

// Mismos HOCs que containers/gui.jsx, menos los que solo sirven para editar: guardado en el
// servidor, subida de archivos .sb3, nube, tema del sistema y la URL de tutoriales.
export default compose(
    LocalizationHOC,
    ErrorBoundaryHOC('Player'),
    FontLoaderHOC,
    ProjectFetcherHOC,
    TitledHOC,
    vmListenerHOC,
    vmManagerHOC
)(ConnectedPlayerGUI);
