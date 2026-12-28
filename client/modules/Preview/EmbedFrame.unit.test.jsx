import React from 'react';
import blobUtil from 'blob-util';
import { render, waitFor } from '../../test-utils';
import EmbedFrame from './EmbedFrame';

jest.mock('blob-util', () => {
  let count = 0;
  return {
    createBlob: jest.fn((parts, options) => ({ parts, options })),
    createObjectURL: jest.fn(() => {
      count += 1;
      return `blob:test-${count}`;
    }),
    revokeObjectURL: jest.fn()
  };
});

const files = [
  {
    id: 'html',
    name: 'index.html',
    filePath: '',
    content:
      '<!DOCTYPE html><html><head><script src="sketch.js"></script></head><body></body></html>'
  },
  {
    id: 'js',
    name: 'sketch.js',
    filePath: '',
    content: 'function setup() { createCanvas(400, 400); }'
  }
];

describe('EmbedFrame', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('revokes the previous preview blob URLs when the sketch changes', async () => {
    const { rerender, unmount } = render(
      <EmbedFrame
        files={files}
        isPlaying
        basePath="/"
        gridOutput={false}
        textOutput={false}
      />
    );

    await waitFor(() => {
      expect(blobUtil.createObjectURL).toHaveBeenCalled();
    });
    const firstUrls = blobUtil.createObjectURL.mock.results.map(
      (result) => result.value
    );

    const updatedFiles = files.map((file) =>
      file.name === 'sketch.js'
        ? { ...file, content: 'function setup() { createCanvas(200, 200); }' }
        : file
    );
    rerender(
      <EmbedFrame
        files={updatedFiles}
        isPlaying
        basePath="/"
        gridOutput={false}
        textOutput={false}
      />
    );

    await waitFor(() => {
      const revokedUrls = blobUtil.revokeObjectURL.mock.calls.map(
        (call) => call[0]
      );
      firstUrls.forEach((url) => expect(revokedUrls).toContain(url));
    });

    unmount();
  });

  it('revokes current preview blob URLs when playback stops', async () => {
    const { rerender, unmount } = render(
      <EmbedFrame
        files={files}
        isPlaying
        basePath="/"
        gridOutput={false}
        textOutput={false}
      />
    );

    const currentUrls = blobUtil.createObjectURL.mock.results.map(
      (result) => result.value
    );
    rerender(
      <EmbedFrame
        files={files}
        isPlaying={false}
        basePath="/"
        gridOutput={false}
        textOutput={false}
      />
    );

    await waitFor(() => {
      const revokedUrls = blobUtil.revokeObjectURL.mock.calls.map(
        (call) => call[0]
      );
      currentUrls.forEach((url) => expect(revokedUrls).toContain(url));
    });

    unmount();
  });

  it('revokes both previous batches when rerendered before the timeout fires', async () => {
    const { rerender, unmount } = render(
      <EmbedFrame
        files={files}
        isPlaying
        basePath="/"
        gridOutput={false}
        textOutput={false}
      />
    );
    const firstUrls = blobUtil.createObjectURL.mock.results.map(
      (result) => result.value
    );

    const secondFiles = files.map((file) =>
      file.name === 'sketch.js'
        ? { ...file, content: 'function setup() { createCanvas(200, 200); }' }
        : file
    );
    rerender(
      <EmbedFrame
        files={secondFiles}
        isPlaying
        basePath="/"
        gridOutput={false}
        textOutput={false}
      />
    );
    const secondUrls = blobUtil.createObjectURL.mock.results
      .slice(firstUrls.length)
      .map((result) => result.value);

    const thirdFiles = files.map((file) =>
      file.name === 'sketch.js'
        ? { ...file, content: 'function setup() { createCanvas(300, 300); }' }
        : file
    );
    rerender(
      <EmbedFrame
        files={thirdFiles}
        isPlaying
        basePath="/"
        gridOutput={false}
        textOutput={false}
      />
    );

    await waitFor(() => {
      const revokedUrls = blobUtil.revokeObjectURL.mock.calls.map(
        (call) => call[0]
      );
      [...firstUrls, ...secondUrls].forEach((url) =>
        expect(revokedUrls).toContain(url)
      );
    });

    unmount();
  });
});
