import React from 'react';

import {CHANGE_EVENT, exitProjectorMode, isProjectorMode} from '../../lib/projector-mode';

import styles from './projector-exit.css';

/*
 * Botón flotante "Salir del modo proyector (Esc)" (A4). Solo se muestra mientras el modo está
 * activo (lib/projector-mode.js); no recibe props ni toca Redux.
 */
class ProjectorExit extends React.Component {
    constructor (props) {
        super(props);
        this.state = {active: isProjectorMode()};
        this.handleChange = this.handleChange.bind(this);
    }
    componentDidMount () {
        window.addEventListener(CHANGE_EVENT, this.handleChange);
    }
    componentWillUnmount () {
        window.removeEventListener(CHANGE_EVENT, this.handleChange);
    }
    handleChange (event) {
        this.setState({active: event.detail.active});
    }
    render () {
        if (!this.state.active) return null;
        return (
            <button
                className={styles.exit}
                type="button"
                onClick={exitProjectorMode}
            >
                {'Salir del modo proyector (Esc)'}
            </button>
        );
    }
}

export default ProjectorExit;
