import classNames from 'classnames';
import React from 'react';

import {BLOCK_SIZES, getBlocksSize, setBlocksSize} from '../../lib/blocks-scale';

import styles from './menu-bar.css';

/*
 * Tamaño de los bloques (chico / normal / grande) — tres "A" de tamaño creciente, la elegida
 * resaltada. Se guarda por equipo y se aplica en caliente, sin recargar (ver lib/blocks-scale.js).
 */
const LABELS = {
    small: 'Bloques chicos',
    normal: 'Bloques normales',
    large: 'Bloques grandes'
};
const FONT_SIZES = {small: 11, normal: 14, large: 18};

class BlocksSizeToggle extends React.Component {
    constructor (props) {
        super(props);
        this.state = {size: getBlocksSize()};
        this.handleClick = this.handleClick.bind(this);
    }
    handleClick (event) {
        const size = event.currentTarget.dataset.size;
        setBlocksSize(size);
        this.setState({size});
    }
    render () {
        return (
            <div
                aria-label="Tamaño de los bloques"
                className={classNames(styles.menuBarItem, styles.noOffset)}
                role="group"
                style={{display: 'flex', alignItems: 'center', gap: 2}}
            >
                {BLOCK_SIZES.map(size => (
                    <button
                        aria-label={LABELS[size]}
                        data-size={size}
                        aria-pressed={this.state.size === size}
                        key={size}
                        style={{
                            background: this.state.size === size ? 'rgba(255, 255, 255, 0.28)' : 'transparent',
                            border: 'none',
                            borderRadius: 4,
                            color: 'inherit',
                            cursor: 'pointer',
                            fontSize: FONT_SIZES[size],
                            fontWeight: 700,
                            lineHeight: 1,
                            minHeight: 28,
                            minWidth: 26,
                            padding: '0 4px'
                        }}
                        title={LABELS[size]}
                        type="button"
                        onClick={this.handleClick}
                    >
                        {'A'}
                    </button>
                ))}
            </div>
        );
    }
}

export default BlocksSizeToggle;
