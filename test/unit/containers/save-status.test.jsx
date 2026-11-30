import React from 'react';
import {Provider} from 'react-redux';
import configureStore from 'redux-mock-store';
import {mountWithIntl} from '../../helpers/intl-helpers.jsx';
import SaveStatus from '../../../src/components/menu-bar/save-status.jsx';
import InlineMessages from '../../../src/containers/inline-messages.jsx';
import {AlertTypes} from '../../../src/lib/alerts/index.jsx';

// Stub the manualUpdateProject action creator for later testing
jest.mock('../../../src/reducers/project-state', () => ({
    manualUpdateProject: jest.fn(() => ({type: 'stubbed'})),
    createProject: jest.fn(() => ({type: 'stubbed'})),
    getIsShowingWithoutId: jest.fn(() => false),
    getIsShowingWithId: jest.fn(() => true)
}));

describe('SaveStatus container', () => {
    const mockStore = configureStore();

    test('if there are inline messages, they are shown instead of save now', () => {
        const store = mockStore({
            scratchGui: {
                projectState: {loadingState: 'SHOWING_WITH_ID'},
                projectChanged: true,
                alerts: {
                    alertsList: [
                        {alertId: 'saveSuccess', alertType: AlertTypes.INLINE}
                    ]
                }
            }
        });
        const wrapper = mountWithIntl(
            <Provider store={store}>
                <SaveStatus />
            </Provider>
        );
        expect(wrapper.find(InlineMessages).exists()).toBe(true);
        expect(wrapper.contains('Save Now')).not.toBe(true);
    });

    test('save now is shown if there are project changes and no inline messages', () => {
        const store = mockStore({
            scratchGui: {
                projectState: {loadingState: 'SHOWING_WITH_ID'},
                projectChanged: true,
                alerts: {
                    alertsList: []
                }
            }
        });
        const wrapper = mountWithIntl(
            <Provider store={store}>
                <SaveStatus />
            </Provider>
        );
        expect(wrapper.find(InlineMessages).exists()).not.toBe(true);
        expect(wrapper.contains('Save Now')).toBe(true);

        // Clicking save now should dispatch the manualUpdateProject action (stubbed above)
        wrapper.find('button').simulate('click');
        expect(store.getActions()[0].type).toEqual('stubbed');
    });

    test('only the saved status is shown if there are no project changes or inline messages', () => {
        const store = mockStore({
            scratchGui: {
                projectState: {loadingState: 'SHOWING_WITH_ID'},
                projectChanged: false,
                alerts: {
                    alertsList: []
                }
            }
        });
        const wrapper = mountWithIntl(
            <Provider store={store}>
                <SaveStatus />
            </Provider>
        );
        expect(wrapper.find(InlineMessages).exists()).not.toBe(true);
        expect(wrapper.contains('Save Now')).not.toBe(true);
        // Sin cambios en un proyecto ya guardado queda fijo el estado "Guardado" (29/11/2026).
        expect(wrapper.text()).toContain('Guardado');
    });
});
