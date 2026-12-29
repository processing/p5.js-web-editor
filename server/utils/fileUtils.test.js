import {
  CREATE_FILE_REGEX,
  MEDIA_FILE_QUOTED_REGEX,
  MEDIA_FILE_REGEX,
  PLAINTEXT_FILE_REGEX,
  TEXT_FILE_REGEX
} from './fileUtils';

it.each(['shader.glsl', 'shader.GLSL'])(
  'supports creating, uploading and previewing %s as text',
  (filename) => {
    expect(filename).toMatch(CREATE_FILE_REGEX);
    expect(filename).toMatch(MEDIA_FILE_REGEX);
    expect(`"${filename}"`).toMatch(MEDIA_FILE_QUOTED_REGEX);
    expect(filename).toMatch(TEXT_FILE_REGEX);
    expect(filename).toMatch(PLAINTEXT_FILE_REGEX);
  }
);
