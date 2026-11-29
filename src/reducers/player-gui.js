import {applyMiddleware, compose, combineReducers} from 'redux';
import throttle from 'redux-throttle';
import alertsReducer, {alertsInitialState} from './alerts';
import colorPickerReducer, {colorPickerInitialState} from './color-picker';
import fontsLoadedReducer, {fontsLoadedInitialState} from './fonts-loaded';
import hoveredTargetReducer, {hoveredTargetInitialState} from './hovered-target';
import menuReducer, {menuInitialState} from './menus';
import micIndicatorReducer, {micIndicatorInitialState} from './mic-indicator';
import modalReducer, {modalsInitialState} from './modals';
import modeReducer from './mode';
import monitorReducer, {monitorsInitialState} from './monitors';
import monitorLayoutReducer, {monitorLayoutInitialState} from './monitor-layout';
import projectChangedReducer, {projectChangedInitialState} from './project-changed';
import projectStateReducer, {projectStateInitialState} from './project-state';
import projectTitleReducer, {projectTitleInitialState} from './project-title';
import stageSizeReducer, {stageSizeInitialState} from './stage-size';
import targetReducer, {targetsInitialState} from './targets';
import themeReducer, {themeInitialState} from './theme';
import timeoutReducer, {timeoutInitialState} from './timeout';
import vmReducer, {vmInitialState} from './vm';
import vmStatusReducer, {vmStatusInitialState} from './vm-status';

/*
 * 29/11/2026 — subconjunto de reducers/gui.js para el reproductor de /jugar/:id (ver
 * lib/player-app-state-hoc.jsx). Deja afuera los reducers que solo usa el editor y que arrastran
 * código pesado: `toolbox` (importa scratch-blocks entero, ~2 MB, para armar el XML de la paleta) y
 * `cards` (importa los tutoriales con sus imágenes). Los componentes del reproductor no leen ninguno
 * de los dos (monitor.jsx recibe `toolboxXML` pero no lo usa), así que el toolbox queda como un
 * valor vacío por si algún componente lo lee. Si el reproductor empieza a leer otro estado
 * (`state.scratchGui.<algo>`), agregarlo acá.
 */
const guiMiddleware = compose(applyMiddleware(throttle(300, {leading: true, trailing: true})));

const guiInitialState = {
    alerts: alertsInitialState,
    colorPicker: colorPickerInitialState,
    fontsLoaded: fontsLoadedInitialState,
    hoveredTarget: hoveredTargetInitialState,
    menus: menuInitialState,
    micIndicator: micIndicatorInitialState,
    modals: modalsInitialState,
    // Modo "solo reproductor": igual que initPlayer() de reducers/gui.js.
    mode: {isFullScreen: false, isPlayerOnly: true, hasEverEnteredEditor: false},
    monitors: monitorsInitialState,
    monitorLayout: monitorLayoutInitialState,
    projectChanged: projectChangedInitialState,
    projectState: projectStateInitialState,
    projectTitle: projectTitleInitialState,
    stageSize: stageSizeInitialState,
    targets: targetsInitialState,
    theme: themeInitialState,
    timeout: timeoutInitialState,
    toolbox: {toolboxXML: ''},
    vm: vmInitialState,
    vmStatus: vmStatusInitialState
};

const guiReducer = combineReducers({
    alerts: alertsReducer,
    colorPicker: colorPickerReducer,
    fontsLoaded: fontsLoadedReducer,
    hoveredTarget: hoveredTargetReducer,
    menus: menuReducer,
    micIndicator: micIndicatorReducer,
    modals: modalReducer,
    mode: modeReducer,
    monitors: monitorReducer,
    monitorLayout: monitorLayoutReducer,
    projectChanged: projectChangedReducer,
    projectState: projectStateReducer,
    projectTitle: projectTitleReducer,
    stageSize: stageSizeReducer,
    targets: targetReducer,
    theme: themeReducer,
    timeout: timeoutReducer,
    toolbox: (state = {toolboxXML: ''}) => state,
    vm: vmReducer,
    vmStatus: vmStatusReducer
});

export {guiReducer as default, guiInitialState, guiMiddleware};
