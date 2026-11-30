import { Request, Response } from 'jest-express';
import mime from 'mime';
import Project from '../../models/project';
import { createFile, deleteFile, getFileContent } from '../file.controller';
import { resolvePathToFile } from '../../utils/filePath';
import {
  deleteObjectsFromS3,
  getObjectKey,
  updateUserTotalSize
} from '../aws.controller';

jest.mock('../../models/project');
jest.mock('../../utils/filePath');
jest.mock('../aws.controller');
jest.mock('mime');

describe('file.controller > getFileContent', () => {
  let request;
  let response;

  beforeEach(() => {
    request = new Request();
    response = new Response();
    response.send = jest.fn();
    response.status = jest.fn().mockReturnThis();
    response.set = jest.fn().mockReturnThis();
    request.setParams({ project_id: 'project-123', 0: 'sketch.js' });
    Project.findOne = jest.fn();
  });

  afterEach(() => {
    request.resetMocked();
    response.resetMocked();
    jest.clearAllMocks();
  });

  function mockProject(project) {
    Project.findOne.mockResolvedValue(project);
  }

  it('returns 403 for an unauthenticated request to a private project', async () => {
    const project = {
      visibility: 'Private',
      user: { equals: jest.fn() },
      files: []
    };
    mockProject(project);

    await getFileContent(request, response);

    expect(response.status).toHaveBeenCalledWith(403);
    expect(response.send).toHaveBeenCalledWith({
      message: 'Project is private'
    });
    expect(resolvePathToFile).not.toHaveBeenCalled();
  });

  it('returns 403 for a non-owner request to a private project', async () => {
    const project = {
      visibility: 'Private',
      user: { equals: jest.fn().mockReturnValue(false) },
      files: []
    };
    request.user = { _id: 'other-user-id' };
    mockProject(project);

    await getFileContent(request, response);

    expect(response.status).toHaveBeenCalledWith(403);
    expect(response.send).toHaveBeenCalledWith({
      message: 'Project is private'
    });
    expect(project.user.equals).toHaveBeenCalledWith('other-user-id');
    expect(resolvePathToFile).not.toHaveBeenCalled();
  });

  it('returns a private project file to its owner', async () => {
    const project = {
      visibility: 'Private',
      user: { equals: jest.fn().mockReturnValue(true) },
      files: []
    };
    const resolvedFile = {
      name: 'sketch.js',
      content: 'sketch content'
    };
    request.user = { _id: 'owner-user-id' };
    mockProject(project);
    resolvePathToFile.mockReturnValue(resolvedFile);
    mime.getType.mockReturnValue('application/javascript');

    await getFileContent(request, response);

    expect(resolvePathToFile).toHaveBeenCalledWith('sketch.js', project.files);
    expect(response.set).toHaveBeenCalledWith(
      'Content-Type',
      'application/javascript'
    );
    expect(response.send).toHaveBeenCalledWith('sketch content');
  });

  it('returns a public project file to an unauthenticated user', async () => {
    const project = {
      visibility: 'Public',
      user: { equals: jest.fn() },
      files: []
    };
    const resolvedFile = {
      name: 'sketch.js',
      content: 'sketch content'
    };
    mockProject(project);
    resolvePathToFile.mockReturnValue(resolvedFile);
    mime.getType.mockReturnValue('application/javascript');

    await getFileContent(request, response);

    expect(resolvePathToFile).toHaveBeenCalledWith('sketch.js', project.files);
    expect(response.set).toHaveBeenCalledWith(
      'Content-Type',
      'application/javascript'
    );
    expect(response.send).toHaveBeenCalledWith('sketch content');
  });
});

describe('file.controller > createFile', () => {
  afterEach(() => jest.restoreAllMocks());

  it.each([
    '../bad.js',
    '..\\bad.js',
    '/bad.js',
    'mixed/..\\bad.js',
    'bad:name.js'
  ])('rejects unsafe file names before persistence: %s', async (name) => {
    const persistFile = jest.spyOn(Project, 'findOneAndUpdate');
    const request = { body: { name }, params: { project_id: 'project-123' } };
    const response = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    };

    await createFile(request, response);

    expect(response.status).toHaveBeenCalledWith(400);
    expect(response.json).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'File Validation Failed' })
    );
    expect(persistFile).not.toHaveBeenCalled();
  });
});

describe('file.controller > deleteFile', () => {
  let request;
  let response;

  beforeEach(() => {
    request = new Request();
    response = new Response();
    response.json = jest.fn();
    response.status = jest.fn().mockReturnThis();
    response.send = jest.fn();
    Project.findById = jest.fn();
    getObjectKey.mockReturnValue('user-1/data.csv');
    deleteObjectsFromS3.mockResolvedValue([]);
    updateUserTotalSize.mockResolvedValue(0);
  });

  afterEach(() => {
    request.resetMocked();
    response.resetMocked();
    jest.clearAllMocks();
  });

  it('awaits S3 deletion, recalculates user totalSize, and returns updated totalSize', async () => {
    const s3File = {
      id: 'file-1',
      url: 'https://s3.amazonaws.com/bucket/user-1/data.csv',
      createdAt: new Date().toISOString(),
      children: [],
      deleteOne: jest.fn()
    };
    const rootFolder = {
      id: 'root-1',
      children: ['file-1']
    };
    const files = [rootFolder, s3File];
    files.id = (id) => files.find((f) => f.id === id);

    const savedProject = { id: 'project-1', updatedAt: '2026-01-01T00:00:00Z' };
    const project = {
      user: { equals: jest.fn().mockReturnValue(true) },
      files,
      save: jest.fn().mockResolvedValue(savedProject)
    };

    request.setParams({ project_id: 'project-1', file_id: 'file-1' });
    request.setQuery({ parentId: 'root-1' });
    request.user = { _id: 'user-1', id: 'user-1' };

    Project.findById.mockResolvedValue(project);
    updateUserTotalSize.mockResolvedValue(128);

    await deleteFile(request, response);

    expect(deleteObjectsFromS3).toHaveBeenCalledTimes(1);
    expect(updateUserTotalSize).toHaveBeenCalledWith('user-1');
    expect(response.json).toHaveBeenCalledWith({
      project: savedProject,
      totalSize: 128
    });
  });

  it('does not recalculate totalSize when deleting a non-S3 file', async () => {
    const textFile = {
      id: 'file-2',
      children: [],
      deleteOne: jest.fn()
    };
    const rootFolder = {
      id: 'root-1',
      children: ['file-2']
    };
    const files = [rootFolder, textFile];
    files.id = (id) => files.find((f) => f.id === id);

    const savedProject = { id: 'project-1', updatedAt: '2026-01-01T00:00:00Z' };
    const project = {
      user: { equals: jest.fn().mockReturnValue(true) },
      files,
      save: jest.fn().mockResolvedValue(savedProject)
    };

    request.setParams({ project_id: 'project-1', file_id: 'file-2' });
    request.setQuery({ parentId: 'root-1' });
    request.user = { _id: 'user-1', id: 'user-1' };

    Project.findById.mockResolvedValue(project);

    await deleteFile(request, response);

    expect(deleteObjectsFromS3).not.toHaveBeenCalled();
    expect(updateUserTotalSize).not.toHaveBeenCalled();
    expect(response.json).toHaveBeenCalledWith({
      project: savedProject
    });
  });
});
