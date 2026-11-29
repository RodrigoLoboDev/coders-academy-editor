import React from 'react';
import {Provider} from 'react-redux';
import {createStore, combineReducers, compose} from 'redux';
import ConnectedIntlProvider from './connected-intl-provider.jsx';

import localesReducer, {initLocale, localesInitialState} from '../reducers/player-locales';
import guiReducer, {guiInitialState, guiMiddleware} from '../reducers/player-gui';

import locales from 'scratch-l10n';
import {detectLocale} from './detect-locale';

const composeEnhancers = window.__REDUX_DEVTOOLS_EXTENSION_COMPOSE__ || compose;

/*
 * 29/11/2026 — versión reducida de app-state-hoc.jsx para el reproductor de /jugar/:id (entrada
 * `jugar`, ver playground/jugar.jsx). Arma el mismo store del GUI en modo "solo reproductor" pero:
 *  - sin el reducer de scratch-paint (el editor de dibujo, ~1,2 MB que el reproductor no usa);
 *  - con un subconjunto de reducers (reducers/player-gui.js: sin toolbox ni tutoriales);
 *  - con las traducciones recortadas a en/es (reducers/player-locales.js).
 * No necesita el modo `localesOnly` ni el de pantalla completa inicial.
 */
const PlayerAppStateHOC = function (WrappedComponent) {
    class PlayerAppStateWrapper extends React.Component {
        constructor (props) {
            super(props);
            let initializedLocales = localesInitialState;
            const locale = detectLocale(Object.keys(locales));
            if (locale !== 'en') {
                initializedLocales = initLocale(initializedLocales, locale);
            }
            this.store = createStore(
                combineReducers({
                    locales: localesReducer,
                    scratchGui: guiReducer
                }),
                {
                    locales: initializedLocales,
                    scratchGui: guiInitialState
                },
                composeEnhancers(guiMiddleware)
            );
        }
        render () {
            return (
                <Provider store={this.store}>
                    <ConnectedIntlProvider>
                        <WrappedComponent {...this.props} />
                    </ConnectedIntlProvider>
                </Provider>
            );
        }
    }
    return PlayerAppStateWrapper;
};

export default PlayerAppStateHOC;
