import mime from 'mime';
import isBefore from 'date-fns/isBefore';
import Project from '../models/project';
import {
  FileValidationError,
  validateFileName
} from '../domain-objects/Project';
import { resolvePathToFile } from '../utils/filePath';
import {
  deleteObjectsFromS3,
  getObjectKey,
  updateUserTotalSize
} from './aws.controller';

// Bug -> timestamps don't get created, but it seems like this will
// be fixed in mongoose soon
// https://github.com/Automattic/mongoose/issues/4049
export async function createFile(req, res) {
  try {
    validateFileName(req.body.name);
    const updatedProject = await Project.findOneAndUpdate(
      {
        _id: req.params.project_id,
        user: req.user._id
      },
      {
        $push: {
          files: req.body
        }
      },
      {
        new: true
      }
    ).exec();

    if (!updatedProject) {
      return res.status(403).send({
        success: false,
        message: 'Project does not exist, or user does not match owner.'
      });
    }

    const newFile = updatedProject.files[updatedProject.files.length - 1];
    updatedProject.files.id(req.body.parentId).children.push(newFile.id);

    const savedProject = await updatedProject.save();
    const populatedProject = await savedProject.populate({
      path: 'user',
      select: 'username'
    });

    let totalSize = null;
    if (req.body.url) {
      const userId = req.user?.id || req.user?._id?.toString();
      totalSize = await updateUserTotalSize(userId);
    }

    return res.json({
      updatedFile: newFile,
      project: populatedProject,
      ...(typeof totalSize === 'number' ? { totalSize } : {})
    });
  } catch (err) {
    if (err instanceof FileValidationError) {
      return res.status(400).json({
        success: false,
        message: 'File Validation Failed',
        detail: err.message,
        errors: err.files
      });
    }
    console.error(err);
    return res.status(500).json({ success: false });
  }
}

function getAllDescendantIds(files, nodeId) {
  const parentFile = files.find((file) => file.id === nodeId);
  if (!parentFile) return [];
  return parentFile.children.reduce(
    (acc, childId) => [...acc, childId, ...getAllDescendantIds(files, childId)],
    []
  );
}

async function deleteMany(files, ids) {
  const objectKeys = [];

  ids.forEach((id) => {
    const file = files.id(id);
    if (!file) return;
    if (file.url) {
      if (
        !process.env.S3_DATE ||
        (process.env.S3_DATE &&
          isBefore(new Date(process.env.S3_DATE), new Date(file.createdAt)))
      ) {
        const objectKey = getObjectKey(file.url);
        objectKeys.push(objectKey);
      }
    }
    file.deleteOne();
  });

  if (objectKeys.length > 0) {
    try {
      await deleteObjectsFromS3(objectKeys);
    } catch (error) {
      console.error('Failed to delete files from S3: ', error);
    }
  }

  return objectKeys;
}

function deleteChild(files, parentId, id) {
  return files.map((file) => {
    if (file.id === parentId) {
      file.children = file.children.filter((child) => child !== id);
      return file;
    }
    return file;
  });
}

export async function deleteFile(req, res) {
  try {
    const project = await Project.findById(req.params.project_id);
    if (!project) {
      return res.status(404).send({
        success: false,
        message: 'Project does not exist.'
      });
    }

    if (!project.user.equals(req.user._id)) {
      return res.status(403).send({
        success: false,
        message: 'Session does not match owner of project.'
      });
    }

    const fileToDelete = project.files.find(
      (file) => file.id === req.params.file_id
    );

    if (!fileToDelete) {
      return res.status(404).send({
        success: false,
        message: 'File does not exist in project.'
      });
    }

    const idsToDelete = getAllDescendantIds(project.files, req.params.file_id);
    const deletedObjectKeys = await deleteMany(project.files, [
      req.params.file_id,
      ...idsToDelete
    ]);

    project.files = deleteChild(
      project.files,
      req.query.parentId,
      req.params.file_id
    );

    const savedProject = await project.save();
    let totalSize = null;
    if (deletedObjectKeys.length > 0) {
      const userId = req.user?.id || req.user?._id?.toString();
      totalSize = await updateUserTotalSize(userId);
    }

    return res.json({
      project: savedProject,
      ...(typeof totalSize === 'number' ? { totalSize } : {})
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Failed to process deletion' });
  }
}

export function getFileContent(req, res) {
  const projectId = req.params.project_id;

  Project.findOne({ $or: [{ _id: projectId }, { slug: projectId }] })
    .then((project) => {
      if (!project) {
        res.status(404).send({
          success: false,
          message: 'Project with that id does not exist.'
        });
        return;
      }

      if (
        project.visibility === 'Private' &&
        (!req.user || !project.user.equals(req.user._id))
      ) {
        res.status(403).send({ message: 'Project is private' });
        return;
      }

      const filePath = req.params[0];
      const resolvedFile = resolvePathToFile(filePath, project.files);

      if (!resolvedFile) {
        res.status(404).send({
          success: false,
          message: 'File with that name and path does not exist.'
        });
        return;
      }

      const contentType =
        mime.getType(resolvedFile.name) || 'application/octet-stream';
      res.set('Content-Type', contentType);
      res.send(resolvedFile.content);
    })
    .catch((err) => {
      console.error(err);
      res
        .status(500)
        .send({ success: false, message: 'Internal server error' });
    });
}
