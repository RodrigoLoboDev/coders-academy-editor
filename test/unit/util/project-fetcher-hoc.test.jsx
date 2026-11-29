import React from 'react';
import configureStore from 'redux-mock-store';

import {mountWithIntl} from '../../helpers/intl-helpers.jsx';

import ProjectFetcherHOC from '../../../src/lib/project-fetcher-hoc.jsx';
import {LoadingState} from '../../../src/reducers/project-state';

jest.mock('react-ga');

describe('ProjectFetcherHOC', () => {
    const mockStore = configureStore();
    let store;

    beforeEach(() => {
        store = mockStore({
            scratchGui: {
                projectState: {}
            }
        });
    });

    test('when there is an id, it tries to update the store with that id', () => {
        const Component = ({projectId}) => <div>{projectId}</div>;
        const WrappedComponent = ProjectFetcherHOC(Component);
        const mockSetProjectIdFunc = jest.fn();
        mountWithIntl(
            <WrappedComponent
                projectId="100"
                setProjectId={mockSetProjectIdFunc}
                store={store}
            />
        );
        expect(mockSetProjectIdFunc.mock.calls[0][0]).toBe('100');
    });
    test('when there is a reduxProjectId and isFetchingWithProjectId is true, it loads the project', () => {
        const mockedOnFetchedProject = jest.fn();
        // El proyecto se trae de la API de Coders Academy con fetch (fetch-project-from-server.js),
        // no con storage.load: se simula la respuesta de esa API.
        const originalFetch = global.fetch;
        global.fetch = jest.fn(() => Promise.resolve({
            ok: true,
            json: () => Promise.resolve({title: 'Mi proyecto', projectJson: {targets: []}, assets: []})
        }));
        const Component = ({projectId}) => <div>{projectId}</div>;
        const WrappedComponent = ProjectFetcherHOC(Component);
        const mounted = mountWithIntl(
            <WrappedComponent
                store={store}
                onFetchedProjectData={mockedOnFetchedProject}
                onSetProjectTitle={jest.fn()}
            />
        );
        mounted.setProps({
            reduxProjectId: '100',
            isFetchingWithId: true,
            loadingState: LoadingState.FETCHING_WITH_ID
        });
        expect(global.fetch.mock.calls[0][0]).toMatch(/\/100$/);
        // fetch y onFetchedProjectData son asíncronos: se espera a que corran antes de verificar.
        return new Promise(resolve => setImmediate(resolve)).then(() => {
            global.fetch = originalFetch;
            expect(mockedOnFetchedProject)
                .toHaveBeenLastCalledWith(JSON.stringify({targets: []}), LoadingState.FETCHING_WITH_ID);
        });
    });
});
