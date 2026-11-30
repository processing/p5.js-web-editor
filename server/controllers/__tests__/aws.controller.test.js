/**
 * @jest-environment node
 */
import { Request, Response } from 'jest-express';
import { DeleteObjectsCommand, ListObjectsCommand } from '@aws-sdk/client-s3';

import { User } from '../../models/user';
import Project from '../../models/project';
import {
  deleteObjectFromS3,
  listObjectsInS3ForUserRequestHandler,
  signS3,
  updateUserTotalSize
} from '../aws.controller';

const mockS3Send = jest.fn();

jest.mock('@aws-sdk/client-s3', () => ({
  S3Client: jest.fn(() => ({
    send: (...args) => mockS3Send(...args)
  })),
  HeadObjectCommand: jest.fn((input) => ({ input })),
  CopyObjectCommand: jest.fn((input) => ({ input })),
  ListObjectsCommand: jest.fn((input) => ({ input })),
  DeleteObjectsCommand: jest.fn((input) => ({ input }))
}));

jest.mock('../../models/user');
jest.mock('../../models/project');

describe('aws.controller > storage recalculation', () => {
  let request;
  let response;

  beforeEach(() => {
    request = new Request();
    response = new Response();
    mockS3Send.mockReset();
    User.findByIdAndUpdate = jest.fn().mockResolvedValue({});
    User.findByUsername = jest.fn();
    Project.getProjectsForUserId = jest.fn().mockResolvedValue([]);
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    request.resetMocked();
    response.resetMocked();
    console.error.mockRestore();
  });

  it('updateUserTotalSize recalculates from S3 and updates User.totalSize', async () => {
    mockS3Send
      .mockResolvedValueOnce({
        Contents: [{ Key: 'user-1/a.csv', Size: 120 }]
      })
      .mockResolvedValueOnce({
        Contents: [{ Key: 'pending/user-1/b.png', Size: 80 }]
      });

    const totalSize = await updateUserTotalSize('user-1');

    expect(ListObjectsCommand).toHaveBeenCalledTimes(2);
    expect(User.findByIdAndUpdate).toHaveBeenCalledWith('user-1', {
      $set: { totalSize: 200 }
    });
    expect(totalSize).toBe(200);
  });

  it('deleteObjectFromS3 deletes object, updates User.totalSize, and returns totalSize', async () => {
    request.user = { id: 'user-1' };
    request.setQuery({ objectKey: 'file.csv' });

    mockS3Send
      .mockResolvedValueOnce({}) // DeleteObjectsCommand
      .mockResolvedValueOnce({
        Contents: [{ Key: 'user-1/other.png', Size: 50 }]
      }) // savedData
      .mockResolvedValueOnce({ Contents: [] }); // pendingData

    await deleteObjectFromS3(request, response);

    expect(DeleteObjectsCommand).toHaveBeenCalledWith({
      Bucket: process.env.S3_BUCKET,
      Delete: { Objects: [{ Key: 'user-1/file.csv' }] }
    });
    expect(User.findByIdAndUpdate).toHaveBeenCalledWith('user-1', {
      $set: { totalSize: 50 }
    });
    expect(response.json).toHaveBeenCalledWith({
      success: true,
      message: 'Object deleted successfully.',
      totalSize: 50
    });
  });

  it('deleteObjectFromS3 preserves pending/ prefix when deleting pending assets', async () => {
    request.user = { id: 'user-1' };
    request.setQuery({ objectKey: 'pending/user-1/temp.csv' });

    mockS3Send
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce({ Contents: [] })
      .mockResolvedValueOnce({ Contents: [] });

    await deleteObjectFromS3(request, response);

    expect(DeleteObjectsCommand).toHaveBeenCalledWith({
      Bucket: process.env.S3_BUCKET,
      Delete: { Objects: [{ Key: 'pending/user-1/temp.csv' }] }
    });
    expect(User.findByIdAndUpdate).toHaveBeenCalledWith('user-1', {
      $set: { totalSize: 0 }
    });
    expect(response.json).toHaveBeenCalledWith({
      success: true,
      message: 'Object deleted successfully.',
      totalSize: 0
    });
  });

  it('listObjectsInS3ForUserRequestHandler syncs stale user.totalSize in MongoDB', async () => {
    request.user = { username: 'alice' };
    User.findByUsername.mockResolvedValue({
      id: 'user-1',
      username: 'alice',
      totalSize: 500
    });

    mockS3Send
      .mockResolvedValueOnce({ Contents: [{ Key: 'user-1/a.csv', Size: 100 }] })
      .mockResolvedValueOnce({ Contents: [] });

    await listObjectsInS3ForUserRequestHandler(request, response);

    expect(User.findByIdAndUpdate).toHaveBeenCalledWith('user-1', {
      $set: { totalSize: 100 }
    });
    expect(response.json).toHaveBeenCalledWith({
      assets: [],
      totalSize: 100
    });
  });

  it('signS3 allows upload when S3 totalSize is below limit', async () => {
    process.env.AWS_ACCESS_KEY = 'test-key';
    process.env.AWS_SECRET_KEY = 'test-secret';
    process.env.AWS_REGION = 'us-east-1';
    process.env.S3_BUCKET = 'test-bucket';

    request.user = { id: 'user-1', totalSize: 250000000 };
    request.setBody({ name: 'data.csv', type: 'text/csv', size: 1000 });

    mockS3Send
      .mockResolvedValueOnce({ Contents: [{ Key: 'user-1/a.csv', Size: 100 }] })
      .mockResolvedValueOnce({ Contents: [] });

    await signS3(request, response);

    expect(response.status).not.toHaveBeenCalledWith(403);
    expect(response.json).toHaveBeenCalledWith(
      expect.objectContaining({
        key: expect.stringMatching(/^pending\/user-1\/.+\.csv$/)
      })
    );
  });
});
