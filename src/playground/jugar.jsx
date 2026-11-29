// Polyfills (mismos que index.jsx, sin `intl`: solo hacía falta en Safari 9)
import 'es6-object-assign/auto';
import 'core-js/fn/array/includes';
import 'core-js/fn/promise/finally';

import React from 'react';
import ReactDOM from 'react-dom';
import ReactModal from 'react-modal';

import PlayerAppStateHOC from '../lib/player-app-state-hoc.jsx';
import PlayerGUI from '../containers/player-gui.jsx';
import PublicPlayer from '../components/public-player/public-player.jsx';
import supportedBrowser from '../lib/supported-browser';
import fetchSharedScratchAssets from '../lib/fetch-shared-scratch-assets';
import {initDarkMode} from '../lib/dark-mode';

import styles from './index.css';

/*
 * 29/11/2026 — entrada propia del reproductor público `crear.codersacademy.com.ar/jugar/:id`
 * (se genera `jugar.html` + `jugar.js`; api/jugar.js sirve ese HTML). Antes /jugar/:id descargaba
 * el mismo `gui.js` del editor (~5 MB comprimido) aunque solo fuera a jugar. Esta entrada importa
 * únicamente lo necesario para ejecutar el proyecto (scratch-vm, render, audio, escenario) y deja
 * afuera bloques, disfraces, sonidos, bibliotecas, menús, tutoriales y el editor de dibujo.
 *
 * El editor (index.jsx / render-gui.jsx) NO cambia: sigue teniendo su propia ruta /jugar/:id
 * (por si alguien llega ahí navegando adentro del editor) con el mismo PublicPlayer.
 */

initDarkMode();

const appTarget = document.createElement('div');
appTarget.className = styles.app;
document.body.appendChild(appTarget);

// Quita la pantalla de carga de index.ejs (#boot-splash); dos requestAnimationFrame para que el
// primer cuadro de la app se pinte antes y no haya parpadeo (igual que index.jsx).
const removeBootSplash = () => {
    const splash = document.getElementById('boot-splash');
    if (splash && splash.parentNode) splash.parentNode.removeChild(splash);
};
const scheduleRemoveBootSplash = () => {
    if (typeof window.requestAnimationFrame === 'function') {
        window.requestAnimationFrame(() => window.requestAnimationFrame(removeBootSplash));
    } else {
        removeBootSplash();
    }
};

const showMessage = text => {
    const message = document.createElement('p');
    message.style.cssText = 'font-family:system-ui,sans-serif;padding:24px;text-align:center';
    message.textContent = text;
    appTarget.appendChild(message);
    scheduleRemoveBootSplash();
};

const match = window.location.pathname.match(/^\/jugar\/([^/]+)\/?$/);

if (!match) {
    // Abrieron /jugar.html a mano o una ruta rara: el reproductor siempre necesita un id.
    window.location.replace('/');
} else if (supportedBrowser()) {
    ReactModal.setAppElement(appTarget);
    // Los assets institucionales (biblioteca de la academia) tienen que estar listos antes de que
    // scratch-vm resuelva los sprites del proyecto — mismo motivo que en render-gui.jsx.
    fetchSharedScratchAssets();

    const WrappedGui = PlayerAppStateHOC(PlayerGUI);
    ReactDOM.render(
        <PublicPlayer
            WrappedGui={WrappedGui}
            projectId={decodeURIComponent(match[1])}
        />,
        appTarget
    );
    scheduleRemoveBootSplash();
} else {
    showMessage('Este navegador no es compatible. Probá con una versión actualizada de Chrome, Edge o Firefox.');
}
