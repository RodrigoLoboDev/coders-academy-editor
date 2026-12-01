import bindAll from 'lodash.bindall';
import PropTypes from 'prop-types';
import React from 'react';
import VM from 'scratch-vm';
import {connect} from 'react-redux';
import {defineMessages, injectIntl, intlShape} from 'react-intl';

import extensionLibraryContent from '../lib/libraries/extensions/index.jsx';
import {getEffectiveBlockConfig, getEnabledExtensionIds} from '../lib/filter-toolbox-xml';

import LibraryComponent from '../components/library/library.jsx';
import extensionIcon from '../components/action-menu/icon--sprite.svg';

const messages = defineMessages({
    extensionTitle: {
        defaultMessage: 'Choose an Extension',
        description: 'Heading for the extension library',
        id: 'gui.extensionLibrary.chooseAnExtension'
    },
    extensionUrl: {
        defaultMessage: 'Enter the URL of the extension',
        description: 'Prompt for unoffical extension url',
        id: 'gui.extensionLibrary.extensionUrl'
    }
});

class ExtensionLibrary extends React.PureComponent {
    constructor (props) {
        super(props);
        bindAll(this, [
            'handleItemSelect'
        ]);
    }
    handleItemSelect (item) {
        const id = item.extensionId;
        let url = item.extensionURL ? item.extensionURL : id;
        if (!item.disabled && !id) {
            // eslint-disable-next-line no-alert
            url = prompt(this.props.intl.formatMessage(messages.extensionUrl));
        }
        if (id && !item.disabled) {
            if (this.props.vm.extensionManager.isExtensionLoaded(url)) {
                this.props.onCategorySelected(id);
            } else {
                this.props.vm.extensionManager.loadExtensionURL(url).then(() => {
                    this.props.onCategorySelected(id);
                });
            }
        }
    }
    render () {
        // Bloque B (paso 4): con un config de bloques que restringe, la biblioteca lista solo las extensiones
        // habilitadas por la docente (o que la plantilla ya usa); sin restricción, todas.
        const enabledIds = getEnabledExtensionIds(
            this.props.blockConfig,
            extensionLibraryContent.map(extension => extension.extensionId).filter(Boolean)
        );
        const availableExtensions = enabledIds ?
            extensionLibraryContent.filter(extension => enabledIds.indexOf(extension.extensionId) !== -1) :
            extensionLibraryContent;
        const extensionLibraryThumbnailData = availableExtensions.map(extension => ({
            rawURL: extension.iconURL || extensionIcon,
            ...extension
        }));
        return (
            <LibraryComponent
                data={extensionLibraryThumbnailData}
                filterable={false}
                id="extensionLibrary"
                title={this.props.intl.formatMessage(messages.extensionTitle)}
                visible={this.props.visible}
                onItemSelected={this.handleItemSelect}
                onRequestClose={this.props.onRequestClose}
            />
        );
    }
}

ExtensionLibrary.propTypes = {
    blockConfig: PropTypes.shape({
        armedBlocks: PropTypes.arrayOf(PropTypes.string),
        blocks: PropTypes.arrayOf(PropTypes.string),
        extensions: PropTypes.arrayOf(PropTypes.string)
    }),
    intl: intlShape.isRequired,
    onCategorySelected: PropTypes.func,
    onRequestClose: PropTypes.func,
    visible: PropTypes.bool,
    vm: PropTypes.instanceOf(VM).isRequired // eslint-disable-line react/no-unused-prop-types
};

const mapStateToProps = state => ({
    // Config efectivo: con el ojo "Mostrar todos los bloques" (si la docente lo permite) es null y no filtra.
    blockConfig: getEffectiveBlockConfig(state.scratchGui.blockConfig, state.scratchGui.blockShowAll)
});

export default injectIntl(connect(mapStateToProps)(ExtensionLibrary));
