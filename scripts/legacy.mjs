// Downlevel the TV bundle to ES5-compatible syntax for old Chromium (LG WebOS 2017 ~ Chromium 38).
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { transformSync, parseSync } from '@babel/core';

const file = 'dist/videojs-wrapper.tv.js';
const out = transformSync(readFileSync(file, 'utf8'), {
  configFile: './babel.config.json',
  compact: false,
  sourceType: 'script',
});
let code = out.code;

// video.js (VHS) builds its web workers by calling fn.toString() on transpiled functions, so Babel helpers
// (_inheritsLoose, _createClass, ...) defined at the top of the bundle do not exist inside the worker.
// Collect the top-level Babel helper functions and prepend their source to every worker script.
const ast = parseSync(code, { sourceType: 'script', configFile: false, babelrc: false });
const helpers = ast.program.body
  .filter((n) => n.type === 'FunctionDeclaration' && /^_/.test(n.id.name))
  .map((n) => code.slice(n.start, n.end))
  .join('\n');

const needle = 'return fn.toString().replace(/^function.+?{/, "").slice(0, -1);';
if (!code.includes(needle)) throw new Error('video.js worker string builder not found; update scripts/legacy.mjs');
code = code.replace(
  needle,
  () => 'return ' + JSON.stringify(helpers + '\n') + ' + fn.toString().replace(/^function.+?{/, "").slice(0, -1);',
);

writeFileSync(file, code);
// video.js core styles: a headless player still needs them for the video element to be laid out.
copyFileSync('node_modules/video.js/dist/video-js.min.css', 'dist/video-js.css');
process.stdout.write('legacy bundle downleveled: ' + file + '\n');
