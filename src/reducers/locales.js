import {addLocaleData} from 'react-intl';

import {localeData, isRtl} from 'scratch-l10n';
import editorMessages from 'scratch-l10n/locales/editor-msgs';

addLocaleData(localeData);

// Overrides puntuales de Coders Academy sobre las traducciones oficiales de scratch-l10n.
// react-intl resuelve el mensaje por locale ANTES de caer al defaultMessage del componente, así
// que un fix en el componente (ver titled-hoc.jsx, Paso 0.3) nunca alcanza para pisar una
// traducción real ya cargada acá — el override tiene que vivir en este mismo diccionario.
const messageOverrides = {
    es: {
        'gui.gui.defaultProjectTitle': 'Proyecto sin título'
    }
};

const localizedEditorMessages = Object.keys(messageOverrides).reduce((messages, locale) => {
    messages[locale] = Object.assign({}, messages[locale], messageOverrides[locale]);
    return messages;
}, Object.assign({}, editorMessages));

// Idiomas que realmente tienen traducciones (scratch-l10n lista ~60, pero webpack deja solo en/es,
// ver scripts/l10n-subset-loader.js). Los selectores de idioma y detectLocale usan ESTA lista, no
// las claves de scratch-l10n, para no ofrecer ni elegir un idioma sin mensajes.
const supportedLocales = Object.keys(editorMessages);

const UPDATE_LOCALES = 'scratch-gui/locales/UPDATE_LOCALES';
const SELECT_LOCALE = 'scratch-gui/locales/SELECT_LOCALE';

const initialState = {
    isRtl: false,
    locale: 'en',
    messagesByLocale: localizedEditorMessages,
    messages: localizedEditorMessages.en
};

const reducer = function (state, action) {
    if (typeof state === 'undefined') state = initialState;
    switch (action.type) {
    case SELECT_LOCALE:
        return Object.assign({}, state, {
            isRtl: isRtl(action.locale),
            locale: action.locale,
            messagesByLocale: state.messagesByLocale,
            messages: state.messagesByLocale[action.locale]
        });
    case UPDATE_LOCALES:
        return Object.assign({}, state, {
            isRtl: state.isRtl,
            locale: state.locale,
            messagesByLocale: action.messagesByLocale,
            messages: action.messagesByLocale[state.locale]
        });
    default:
        return state;
    }
};

const selectLocale = function (locale) {
    return {
        type: SELECT_LOCALE,
        locale: locale
    };
};

const setLocales = function (localesMessages) {
    return {
        type: UPDATE_LOCALES,
        messagesByLocale: localesMessages
    };
};
const initLocale = function (currentState, locale) {
    if (Object.prototype.hasOwnProperty.call(currentState.messagesByLocale, locale)) {
        return Object.assign(
            {},
            currentState,
            {
                isRtl: isRtl(locale),
                locale: locale,
                messagesByLocale: currentState.messagesByLocale,
                messages: currentState.messagesByLocale[locale]
            }
        );
    }
    // don't change locale if it's not in the current messages
    return currentState;
};
export {
    reducer as default,
    initialState as localesInitialState,
    initLocale,
    supportedLocales,
    selectLocale,
    setLocales
};
