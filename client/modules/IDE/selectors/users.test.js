import { getCanUploadMedia, getreachedTotalSizeLimit } from './users';
import { user as userReducer } from '../../User/reducers';
import { setUserTotalSize } from '../../User/actions';
import { deleteAssetRequest } from '../actions/assets';
import { apiClient } from '../../../utils/apiClient';

jest.mock('../../../utils/apiClient', () => ({
  apiClient: {
    get: jest.fn(),
    delete: jest.fn()
  }
}));

describe('storage usage selectors and state updates', () => {
  it('getreachedTotalSizeLimit uses user.totalSize=0 instead of stale assets.totalSize', () => {
    const state = {
      user: { authenticated: true, totalSize: 0 },
      assets: { totalSize: 250000000 },
      project: {}
    };

    expect(getreachedTotalSizeLimit(state)).toBe(false);
    expect(getCanUploadMedia(state)).toBe(true);
  });

  it('getreachedTotalSizeLimit and getCanUploadMedia reflect limit when exceeded', () => {
    const state = {
      user: { authenticated: true, totalSize: 250000000 },
      assets: { totalSize: 0 },
      project: {}
    };

    expect(getreachedTotalSizeLimit(state)).toBe(true);
    expect(getCanUploadMedia(state)).toBe(false);
  });

  it('user reducer updates totalSize on SET_USER_TOTAL_SIZE', () => {
    const initialState = { authenticated: true, totalSize: 250000000 };
    const nextState = userReducer(initialState, setUserTotalSize(1024));
    expect(nextState.totalSize).toBe(1024);
  });

  it('deleteAssetRequest preserves pending/ prefix and updates user.totalSize', async () => {
    apiClient.delete.mockResolvedValue({
      data: { success: true, totalSize: 0 }
    });
    const dispatch = jest.fn();

    await deleteAssetRequest('pending/user-1/file.csv')(dispatch);

    expect(apiClient.delete).toHaveBeenCalledWith(
      '/S3/delete?objectKey=pending%2Fuser-1%2Ffile.csv'
    );
    expect(dispatch).toHaveBeenCalledWith(setUserTotalSize(0));
  });
});
