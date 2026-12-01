import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import PropTypes from 'prop-types';
import {connect} from 'react-redux';
import ScratchBlocks from 'scratch-blocks';

import makeToolboxXML from '../../lib/make-toolbox-xml';
import getArmedBlocks from '../../lib/armed-blocks';
import extensionLibraryContent from '../../lib/libraries/extensions/index.jsx';
import {
    PRESETS,
    applyPreset,
    buildBlockConfig,
    buildCatalog,
    categoryState,
    extensionsFromConfig,
    isEmptyConfig,
    presetExtensions,
    selectionFromConfig,
    setCategory,
    toggleItem,
    validateBlockConfig
} from '../../lib/block-config-editor';

import styles from './block-picker.css';

/*
 * Bloque B del roadmap (paso 3) — ventana "Bloques habilitados": la docente/admin elige qué bloques
 * ve el alumno en una plantilla. Solo se abre desde el editor en modo docente (render-gui.jsx,
 * TeacherEditorRoute). Casilla por bloque y por categoría; Variables y Mis bloques son un solo
 * interruptor (son categorías dinámicas, no tienen bloques fijos). Al final, una casilla por extensión
 * (paso 4): una extensión que la plantilla ya usa se ve igual aunque no se tilde.
 *
 * Es una ayuda para la clase, no una restricción de seguridad: un .sb3 importado puede traer otros
 * bloques. La ventana lo aclara.
 */

const EMPTY_TOKEN = '…';

// Texto legible de cada bloque (ej. "mover … pasos") tomado de las definiciones de scratch-blocks en
// el idioma actual. Con un workspace sin dibujar. Si algo falla, el opcode hace de texto.
const buildLabels = function (catalog) {
    const labels = {};
    let workspace = null;
    try {
        workspace = new ScratchBlocks.Workspace();
    } catch (e) {
        workspace = null;
    }
    catalog.forEach(category => {
        category.blocks.forEach(type => {
            labels[type] = type;
            if (!workspace) return;
            try {
                const block = workspace.newBlock(type);
                labels[type] = block.toString(0, EMPTY_TOKEN) || type;
                block.dispose(false);
            } catch (e) {
                labels[type] = type;
            }
        });
    });
    if (workspace) {
        try {
            workspace.dispose();
        } catch (e) {
            // sin nada que limpiar
        }
    }
    return labels;
};

const CategoryCheckbox = ({state, onChange, label}) => {
    const ref = useRef(null);
    useEffect(() => {
        if (ref.current) ref.current.indeterminate = state === 'some';
    }, [state]);
    return (
        <input
            aria-label={label}
            checked={state === 'all'}
            className={styles.checkbox}
            ref={ref}
            type="checkbox"
            onChange={onChange}
        />
    );
};

CategoryCheckbox.propTypes = {
    label: PropTypes.string.isRequired,
    onChange: PropTypes.func.isRequired,
    state: PropTypes.oneOf(['all', 'some', 'none']).isRequired
};

const PresetChip = ({preset, onPick}) => {
    const handleClick = useCallback(() => onPick(preset.id), [onPick, preset.id]);
    return (
        <button
            className={styles.chip}
            type="button"
            onClick={handleClick}
        >
            {preset.name}
        </button>
    );
};

PresetChip.propTypes = {
    onPick: PropTypes.func.isRequired,
    preset: PropTypes.shape({id: PropTypes.string, name: PropTypes.string}).isRequired
};

const BlockItem = ({type, label, checked, onToggle}) => {
    const handleChange = useCallback(() => onToggle(type), [onToggle, type]);
    return (
        <label className={styles.blockRow}>
            <input
                checked={checked}
                className={styles.checkbox}
                type="checkbox"
                onChange={handleChange}
            />
            <span>{label}</span>
        </label>
    );
};

BlockItem.propTypes = {
    checked: PropTypes.bool.isRequired,
    label: PropTypes.string.isRequired,
    onToggle: PropTypes.func.isRequired,
    type: PropTypes.string.isRequired
};

const CategoryRow = ({category, selected, isOpen, labels, onSetCategory, onToggleOpen, onToggleBlock}) => {
    const {state, checked, total} = categoryState(selected, category);
    const handleCheck = useCallback(
        () => onSetCategory(category, state !== 'all'),
        [onSetCategory, category, state]
    );
    const handleOpen = useCallback(() => onToggleOpen(category.id), [onToggleOpen, category.id]);
    return (
        <div className={styles.category}>
            <div className={styles.categoryRow}>
                <CategoryCheckbox
                    label={category.name}
                    state={state}
                    onChange={handleCheck}
                />
                <span className={styles.categoryName}>{category.name}</span>
                {category.custom ? (
                    <span className={styles.count}>{'categoría completa'}</span>
                ) : (
                    <button
                        aria-expanded={isOpen}
                        className={styles.expandButton}
                        type="button"
                        onClick={handleOpen}
                    >
                        {`${checked}/${total} ${isOpen ? '▲' : '▼'}`}
                    </button>
                )}
            </div>
            {isOpen && !category.custom && (
                <div className={styles.blockList}>
                    {category.blocks.map(type => (
                        <BlockItem
                            checked={selected.has(type)}
                            key={type}
                            label={labels[type]}
                            type={type}
                            onToggle={onToggleBlock}
                        />
                    ))}
                </div>
            )}
        </div>
    );
};

CategoryRow.propTypes = {
    category: PropTypes.shape({
        blocks: PropTypes.arrayOf(PropTypes.string),
        custom: PropTypes.bool,
        id: PropTypes.string,
        name: PropTypes.string
    }).isRequired,
    isOpen: PropTypes.bool.isRequired,
    labels: PropTypes.objectOf(PropTypes.string).isRequired,
    onSetCategory: PropTypes.func.isRequired,
    onToggleBlock: PropTypes.func.isRequired,
    onToggleOpen: PropTypes.func.isRequired,
    selected: PropTypes.instanceOf(Set).isRequired
};

// Extensiones de la biblioteca que la docente puede habilitar (las 11 del editor, en el orden de la biblioteca).
const EXTENSIONS = extensionLibraryContent.filter(extension => extension.extensionId);
const EXTENSION_IDS = EXTENSIONS.map(extension => extension.extensionId);

const ExtensionItem = ({extension, checked, onToggle}) => {
    const handleChange = useCallback(() => onToggle(extension.extensionId), [onToggle, extension.extensionId]);
    return (
        <label className={styles.extensionRow}>
            <input
                checked={checked}
                className={styles.checkbox}
                type="checkbox"
                onChange={handleChange}
            />
            <img
                alt=""
                className={styles.extensionIcon}
                src={extension.insetIconURL || extension.iconURL}
            />
            <span className={styles.extensionName}>{extension.name}</span>
            {extension.bluetoothRequired && (
                <span className={styles.extensionTag}>{'necesita dispositivo'}</span>
            )}
        </label>
    );
};

ExtensionItem.propTypes = {
    checked: PropTypes.bool.isRequired,
    extension: PropTypes.shape({
        bluetoothRequired: PropTypes.bool,
        extensionId: PropTypes.string,
        iconURL: PropTypes.string,
        insetIconURL: PropTypes.string,
        name: PropTypes.node
    }).isRequired,
    onToggle: PropTypes.func.isRequired
};

const BlockPicker = ({vm, initialConfig, onApply, onReset, onPreview, onClose}) => {
    const catalog = useMemo(() => buildCatalog([
        makeToolboxXML(false, false, '', [], '', '', ''),
        makeToolboxXML(false, true, '', [], '', '', '')
    ]), []);
    const labels = useMemo(() => buildLabels(catalog), [catalog]);

    const [selected, setSelected] = useState(() => selectionFromConfig(initialConfig));
    const [selectedExtensions, setSelectedExtensions] = useState(() => extensionsFromConfig(initialConfig));
    const [allowShowAll, setAllowShowAll] = useState(Boolean(initialConfig && initialConfig.allowShowAll));
    const [expanded, setExpanded] = useState({});
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(null);

    const buildConfig = useCallback(() => buildBlockConfig({
        selected,
        extensions: selectedExtensions,
        armedBlocks: getArmedBlocks(vm.toJSON()),
        allowShowAll
    }), [selected, selectedExtensions, vm, allowShowAll]);

    const handleApply = useCallback(() => {
        const config = buildConfig();
        const problem = validateBlockConfig(config);
        if (problem) {
            setError(problem);
            return;
        }
        if (isEmptyConfig(config)) {
            setError('Marcá al menos un bloque o una extensión, o usá "Volver a todos los bloques".');
            return;
        }
        setBusy(true);
        setError(null);
        onApply(config).then(onClose, err => {
            setError(err.message);
            setBusy(false);
        });
    }, [buildConfig, onApply, onClose]);

    const handleReset = useCallback(() => {
        setBusy(true);
        setError(null);
        onReset().then(onClose, err => {
            setError(err.message);
            setBusy(false);
        });
    }, [onReset, onClose]);

    const handlePreview = useCallback(() => {
        const config = buildConfig();
        if (isEmptyConfig(config)) {
            setError('Marcá al menos un bloque o una extensión para ver cómo lo ve el alumno.');
            return;
        }
        onPreview(config);
        onClose();
    }, [buildConfig, onPreview, onClose]);

    const handlePreset = useCallback(presetId => {
        setSelected(applyPreset(catalog, presetId));
        setSelectedExtensions(presetExtensions(presetId, EXTENSION_IDS));
    }, [catalog]);
    const handleToggleExtension = useCallback(
        extensionId => setSelectedExtensions(current => toggleItem(current, extensionId)),
        []
    );
    const handleSetCategory = useCallback(
        (category, on) => setSelected(current => setCategory(current, category, on)),
        []
    );
    const handleToggleBlock = useCallback(type => setSelected(current => toggleItem(current, type)), []);
    const handleToggleOpen = useCallback(
        categoryId => setExpanded(current => Object.assign({}, current, {[categoryId]: !current[categoryId]})),
        []
    );
    const handleAllowShowAll = useCallback(e => setAllowShowAll(e.target.checked), []);
    const stopPropagation = useCallback(e => e.stopPropagation(), []);

    return (
        <div
            className={styles.backdrop}
            onMouseDown={onClose}
        >
            <div
                aria-label={'Bloques habilitados'}
                className={styles.card}
                role="dialog"
                onMouseDown={stopPropagation}
            >
                <div className={styles.head}>
                    <h2 className={styles.title}>{'Bloques habilitados'}</h2>
                    <p className={styles.subtitle}>
                        {'Elegí qué bloques ve el alumno en esta plantilla. Los que la plantilla ya trae armados ' +
                            'se ven siempre. Es una ayuda para la clase: no impide cargar un proyecto con otros ' +
                            'bloques.'}
                    </p>
                    <div className={styles.toolbar}>
                        {PRESETS.map(preset => (
                            <PresetChip
                                key={preset.id}
                                preset={preset}
                                onPick={handlePreset}
                            />
                        ))}
                    </div>
                    <label className={styles.switchRow}>
                        <input
                            checked={allowShowAll}
                            className={styles.checkbox}
                            type="checkbox"
                            onChange={handleAllowShowAll}
                        />
                        <span>{'El alumno puede mostrar todos los bloques'}</span>
                    </label>
                </div>

                <div className={styles.body}>
                    {catalog.map(category => (
                        <CategoryRow
                            category={category}
                            isOpen={Boolean(expanded[category.id])}
                            key={category.id}
                            labels={labels}
                            selected={selected}
                            onSetCategory={handleSetCategory}
                            onToggleBlock={handleToggleBlock}
                            onToggleOpen={handleToggleOpen}
                        />
                    ))}
                    <div className={styles.extensionsSection}>
                        <h3 className={styles.extensionsTitle}>{'Extensiones'}</h3>
                        <p className={styles.extensionsHint}>
                            {'Las que la plantilla ya usa se ven siempre. Si no habilitás ninguna, el alumno no ' +
                                've el botón para agregar extensiones.'}
                        </p>
                        <div className={styles.extensionList}>
                            {EXTENSIONS.map(extension => (
                                <ExtensionItem
                                    checked={selectedExtensions.has(extension.extensionId)}
                                    extension={extension}
                                    key={extension.extensionId}
                                    onToggle={handleToggleExtension}
                                />
                            ))}
                        </div>
                    </div>
                </div>

                <div className={styles.footer}>
                    {error && <p className={styles.error}>{error}</p>}
                    <div className={styles.actions}>
                        <button
                            className={styles.primary}
                            disabled={busy}
                            type="button"
                            onClick={handleApply}
                        >
                            {busy ? 'Guardando…' : 'Aplicar'}
                        </button>
                        <button
                            className={styles.secondary}
                            disabled={busy}
                            type="button"
                            onClick={handlePreview}
                        >
                            {'Ver como alumno'}
                        </button>
                        {initialConfig && (
                            <button
                                className={styles.secondary}
                                disabled={busy}
                                type="button"
                                onClick={handleReset}
                            >
                                {'Volver a todos los bloques'}
                            </button>
                        )}
                        <button
                            className={styles.link}
                            type="button"
                            onClick={onClose}
                        >
                            {'Cancelar'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

BlockPicker.propTypes = {
    initialConfig: PropTypes.shape({
        allowShowAll: PropTypes.bool,
        blocks: PropTypes.arrayOf(PropTypes.string)
    }),
    onApply: PropTypes.func.isRequired,
    onClose: PropTypes.func.isRequired,
    onPreview: PropTypes.func.isRequired,
    onReset: PropTypes.func.isRequired,
    vm: PropTypes.shape({
        toJSON: PropTypes.func
    }).isRequired
};

const mapStateToProps = state => ({
    vm: state.scratchGui.vm
});

export default connect(mapStateToProps)(BlockPicker);
