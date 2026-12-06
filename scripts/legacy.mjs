// Downlevel the TV bundle to ES5-compatible syntax for old Chromium (LG WebOS 2017 ~ Chromium 38).
import { readFileSync, writeFileSync } from 'node:fs';
import { transformSync } from '@babel/core';

const file = 'dist/videojs-wrapper.tv.js';
const out = transformSync(readFileSync(file, 'utf8'), {
  configFile: './babel.config.json',
  compact: false,
  sourceType: 'script',
});
writeFileSync(file, out.code);
process.stdout.write('legacy bundle downleveled: ' + file + '\n');
