import { currentP5Version } from '../../common/p5Versions';
import {
  p5SoundURLOldTemplate,
  p5SoundURL,
  p5PreloadAddonURL,
  p5ShapesAddonURL,
  p5DataAddonURL,
  p5WebGPUAddonURLTemplate,
  p5URLTemplate
} from '../../common/p5URLs';

export const defaultSketch = `function setup() {
  createCanvas(400, 400);
  // Help blind or low-vision users understand your sketch
  describe("A 400 by 400 pixel gray canvas.");
}

function draw() {
  background(220);
}`;

// WebGPU mode creates its canvas asynchronously, so it has to be awaited
export const defaultWebGPUSketch = `async function setup() {
  await createCanvas(400, 400, WEBGPU);
  // Help blind or low-vision users understand your sketch
  describe("A 400 by 400 pixel gray canvas.");
}

function draw() {
  background(220);
}`;

const majorVersion = (version) => version.split('.')[0];

export function defaultHTML({
  version = currentP5Version,
  sound = true,
  preload = false,
  shapes = false,
  data = false,
  webgpu = false
} = {}) {
  const p5URL = p5URLTemplate.replace('$VERSION', version);
  const webgpuURL = p5WebGPUAddonURLTemplate.replace('$VERSION', version);

  const soundURL =
    majorVersion(version) === '2'
      ? p5SoundURL
      : p5SoundURLOldTemplate.replace('$VERSION', version);

  const libraries = [
    `<script src="${p5URL}"></script>`,
    sound ? `<script src="${soundURL}"></script>` : '',
    preload ? `<script src="${p5PreloadAddonURL}"></script>` : '',
    shapes ? `<script src="${p5ShapesAddonURL}"></script>` : '',
    data ? `<script src="${p5DataAddonURL}"></script>` : '',
    webgpu ? `<script src="${webgpuURL}"></script>` : ''
  ].join('\n    ');

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    ${libraries}
    <link rel="stylesheet" type="text/css" href="style.css">
    <meta charset="utf-8" />

  </head>
  <body>
    <main>
    </main>
    <script src="sketch.js"></script>
  </body>
</html>
`;
}

export const defaultCSS = `html, body {
  margin: 0;
  padding: 0;
}
canvas {
  display: block;
}
`;

export default function createDefaultFiles() {
  return {
    'index.html': {
      content: defaultHTML()
    },
    'style.css': {
      content: defaultCSS
    },
    'sketch.js': {
      content: defaultSketch
    }
  };
}
