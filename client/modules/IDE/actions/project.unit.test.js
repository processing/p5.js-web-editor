import configureStore from 'redux-mock-store';
import thunk from 'redux-thunk';

import * as ProjectActions from './project';
import * as ActionTypes from '../../../constants';
import { apiClient } from '../../../utils/apiClient';
import { initialTestState } from '../../../testData/testReduxStore';

const mockStore = configureStore([thunk]);

const existingProjectState = {
  ...initialTestState,
  project: {
    ...initialTestState.project,
    id: 'project123',
    owner: { id: initialTestState.user.id }
  }
};

const newProjectState = {
  ...initialTestState,
  project: {
    ...initialTestState.project,
    id: undefined,
    owner: undefined
  }
};

const httpError = (status, data) => ({
  response: { status, data }
});

const expectSaveFailureToast = (actions) => {
  expect(actions).toContainEqual(ProjectActions.startSavingProject());
  expect(actions).toContainEqual(ProjectActions.endSavingProject());
  expect(actions).toContainEqual({
    type: ActionTypes.SET_TOAST_TEXT,
    text: 'Toast.SketchFailedSave'
  });
  expect(actions).toContainEqual({ type: ActionTypes.SHOW_TOAST });
};

describe('saveProject', () => {
  let store;

  afterEach(() => {
    jest.restoreAllMocks();
    if (store) {
      store.clearActions();
    }
  });

  describe('updating an existing project (PUT)', () => {
    it('handles a network error without throwing when error.response is undefined', async () => {
      store = mockStore(existingProjectState);
      jest
        .spyOn(apiClient, 'put')
        .mockRejectedValueOnce(new Error('Network Error'));

      await expect(
        store.dispatch(ProjectActions.saveProject())
      ).resolves.toBeUndefined();

      const actions = store.getActions();
      expectSaveFailureToast(actions);
      expect(actions).toContainEqual(ProjectActions.projectSaveFail(undefined));
      expect(actions).not.toContainEqual(
        expect.objectContaining({ type: ActionTypes.SHOW_ERROR_MODAL })
      );
    });

    it('shows the staleSession modal on 403', async () => {
      store = mockStore(existingProjectState);
      jest
        .spyOn(apiClient, 'put')
        .mockRejectedValueOnce(httpError(403, { error: 'Forbidden' }));

      await store.dispatch(ProjectActions.saveProject());

      const actions = store.getActions();
      expectSaveFailureToast(actions);
      expect(actions).toContainEqual({
        type: ActionTypes.SHOW_ERROR_MODAL,
        modalType: 'staleSession'
      });
      expect(actions).not.toContainEqual(
        expect.objectContaining({ type: ActionTypes.PROJECT_SAVE_FAIL })
      );
    });

    it('shows the staleProject modal on 409', async () => {
      store = mockStore(existingProjectState);
      jest
        .spyOn(apiClient, 'put')
        .mockRejectedValueOnce(httpError(409, { error: 'Conflict' }));

      await store.dispatch(ProjectActions.saveProject());

      const actions = store.getActions();
      expectSaveFailureToast(actions);
      expect(actions).toContainEqual({
        type: ActionTypes.SHOW_ERROR_MODAL,
        modalType: 'staleProject'
      });
      expect(actions).not.toContainEqual(
        expect.objectContaining({ type: ActionTypes.PROJECT_SAVE_FAIL })
      );
    });
  });

  describe('creating a new project (POST)', () => {
    it('handles a network error without throwing when error.response is undefined', async () => {
      store = mockStore(newProjectState);
      jest
        .spyOn(apiClient, 'post')
        .mockRejectedValueOnce(new Error('Network Error'));

      await expect(
        store.dispatch(ProjectActions.saveProject())
      ).resolves.toBeUndefined();

      const actions = store.getActions();
      expectSaveFailureToast(actions);
      expect(actions).toContainEqual(ProjectActions.projectSaveFail(undefined));
      expect(actions).not.toContainEqual(
        expect.objectContaining({ type: ActionTypes.SHOW_ERROR_MODAL })
      );
    });

    it('shows the staleSession modal on 403', async () => {
      store = mockStore(newProjectState);
      jest
        .spyOn(apiClient, 'post')
        .mockRejectedValueOnce(httpError(403, { error: 'Forbidden' }));

      await store.dispatch(ProjectActions.saveProject());

      const actions = store.getActions();
      expectSaveFailureToast(actions);
      expect(actions).toContainEqual({
        type: ActionTypes.SHOW_ERROR_MODAL,
        modalType: 'staleSession'
      });
      expect(actions).not.toContainEqual(
        expect.objectContaining({ type: ActionTypes.PROJECT_SAVE_FAIL })
      );
    });
  });
});

describe('changeProjectName', () => {
  let store;

  afterEach(() => {
    jest.restoreAllMocks();
    if (store) {
      store.clearActions();
    }
  });

  it('updates saved time when renaming the currently open project', async () => {
    const updatedAt = '2026-12-31T12:00:00.000Z';
    store = mockStore(existingProjectState);
    jest.spyOn(apiClient, 'put').mockResolvedValueOnce({
      status: 200,
      data: { id: 'project123', name: 'Renamed Sketch', updatedAt }
    });

    store.dispatch(
      ProjectActions.changeProjectName('project123', 'Renamed Sketch')
    );
    await Promise.resolve();

    const actions = store.getActions();
    expect(actions).toContainEqual({
      type: ActionTypes.RENAME_PROJECT,
      payload: { id: 'project123', name: 'Renamed Sketch' }
    });
    expect(actions).toContainEqual({
      type: ActionTypes.SET_PROJECT_NAME,
      name: 'Renamed Sketch'
    });
    expect(actions).toContainEqual(
      ProjectActions.setProjectSavedTime(updatedAt)
    );
  });

  it('does not update open project state when renaming a different project', async () => {
    store = mockStore(existingProjectState);
    jest.spyOn(apiClient, 'put').mockResolvedValueOnce({
      status: 200,
      data: {
        id: 'otherProject',
        name: 'Other Sketch',
        updatedAt: '2026-12-31T12:00:00.000Z'
      }
    });

    store.dispatch(
      ProjectActions.changeProjectName('otherProject', 'Other Sketch')
    );
    await Promise.resolve();

    const actions = store.getActions();
    expect(actions).toEqual([
      {
        type: ActionTypes.RENAME_PROJECT,
        payload: { id: 'otherProject', name: 'Other Sketch' }
      }
    ]);
  });
});
