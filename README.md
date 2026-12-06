# videojs-wrapper

Headless, framework-agnostic TypeScript wrapper around video.js v8 for VOD apps (Safari, Chrome, Tizen, WebOS, Foxxum, Toshiba/Tornado).

- `npm run build` → `dist/index.{js,cjs,d.ts}` (modern) and `dist/videojs-wrapper.tv.js` (single file, core-js bundled, downleveled for Chromium 38+).
- `demo/index.html` loads the TV bundle; open it on a TV browser/app to check boot and playback.
- Plan: see project plan document (phases 0-5).

## Styling
The wrapper is headless but video.js still needs its base CSS to lay out the video element. Include `dist/video-js.css` (or `video.js/dist/video-js.css`) and give the player element an explicit size. In the demo, the element id `v` is replaced by video.js' wrapper div, so size `#v`.
