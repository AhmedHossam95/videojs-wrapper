import videojs from 'video.js';
type VjsPlayer = ReturnType<typeof videojs>;
import { Emitter } from './emitter';
import type {
  PlayerConfig,
  PlayerError,
  PlayerErrorCode,
  PlayerEvents,
  PlayerSource,
  PlayerState,
  SourceType,
} from './types';

const ERROR_CODES: Record<number, PlayerErrorCode> = { 2: 'NETWORK', 3: 'DECODE', 4: 'SRC_NOT_SUPPORTED' };

type WebkitVideo = HTMLVideoElement & {
  webkitSupportsPresentationMode?: (mode: string) => boolean;
  webkitSetPresentationMode?: (mode: string) => void;
  webkitPresentationMode?: string;
};

export function getPipSupport(el: HTMLVideoElement, doc: Document): 'standard' | 'webkit' | 'none' {
  if (doc.pictureInPictureEnabled && !el.disablePictureInPicture && typeof el.requestPictureInPicture === 'function')
    return 'standard';
  const w = el as WebkitVideo;
  if (typeof w.webkitSetPresentationMode === 'function' && w.webkitSupportsPresentationMode?.('picture-in-picture'))
    return 'webkit';
  return 'none';
}

export function isPipActive(el: HTMLVideoElement, doc: Document): boolean {
  return doc.pictureInPictureElement === el || (el as WebkitVideo).webkitPresentationMode === 'picture-in-picture';
}

export function guessType(src: string): SourceType {
  if (/\.mpd(\?|$)/i.test(src)) return 'application/dash+xml';
  if (/\.(mp4|m4v)(\?|$)/i.test(src)) return 'video/mp4';
  return 'application/x-mpegURL';
}

/** Public facade. Consumers never see video.js types or events. */
export class Player extends Emitter<PlayerEvents> {
  private vjs: VjsPlayer;
  private _state: PlayerState = 'idle';

  constructor(video: HTMLVideoElement, config: PlayerConfig = {}) {
    super();
    // video.js' base CSS targets .video-js; without it the wrapper div is unsized and the video can be invisible.
    video.classList.add('video-js');
    this.vjs = videojs(video, {
      controls: false, // headless: the app renders its own UI
      autoplay: !!config.autoplay,
      muted: !!config.muted,
      poster: config.poster,
      preload: 'auto',
      html5: { vhs: { overrideNative: !videojs.browser.IS_SAFARI } },
    });
    this.bind();
  }

  get state(): PlayerState {
    return this._state;
  }
  get currentTime(): number {
    return this.vjs.currentTime() ?? 0;
  }
  get duration(): number {
    return this.vjs.duration() ?? 0;
  }
  get paused(): boolean {
    return !!this.vjs.paused();
  }

  load(source: PlayerSource): void {
    this.setState('loading');
    this.vjs.src({ src: source.src, type: source.type ?? guessType(source.src) });
    if (source.startTime) this.vjs.one('loadedmetadata', () => this.vjs.currentTime(source.startTime!));
  }

  play(): Promise<void> {
    const p = this.vjs.play();
    return p ? p.then(() => undefined) : Promise.resolve();
  }
  pause(): void {
    this.vjs.pause();
  }
  seek(time: number): void {
    this.vjs.currentTime(time);
  }
  setVolume(v: number): void {
    this.vjs.volume(Math.min(1, Math.max(0, v)));
  }
  setMuted(m: boolean): void {
    this.vjs.muted(m);
  }

  /** True where the platform offers PiP (desktop Chrome/Safari; usually false on smart TVs). */
  isPictureInPictureSupported(): boolean {
    const el = this.videoEl();
    return !!el && getPipSupport(el, document) !== 'none';
  }

  get isPictureInPictureActive(): boolean {
    const el = this.videoEl();
    return !!el && isPipActive(el, document);
  }

  /** Resolves false when unsupported or refused (e.g. no user gesture). Never throws. */
  async enterPictureInPicture(): Promise<boolean> {
    const el = this.videoEl();
    if (!el) return false;
    try {
      const kind = getPipSupport(el, document);
      if (kind === 'standard') await el.requestPictureInPicture();
      else if (kind === 'webkit') (el as WebkitVideo).webkitSetPresentationMode?.('picture-in-picture');
      else return false;
      return true;
    } catch {
      return false;
    }
  }

  async exitPictureInPicture(): Promise<void> {
    const el = this.videoEl();
    if (!el) return;
    try {
      if (document.pictureInPictureElement) await document.exitPictureInPicture();
      else (el as WebkitVideo).webkitSetPresentationMode?.('inline');
    } catch {
      /* ignore */
    }
  }

  private videoEl(): HTMLVideoElement | null {
    const tech = this.vjs.tech(true) as { el?: () => Element } | undefined;
    const el = tech?.el?.();
    return el instanceof HTMLVideoElement ? el : null;
  }

  destroy(): void {
    this.clearListeners();
    this.vjs.dispose();
  }

  private setState(s: PlayerState): void {
    if (s === this._state) return;
    this._state = s;
    this.emit('statechange', s);
  }

  private bind(): void {
    const v = this.vjs;
    v.ready(() => this.emit('ready', undefined));
    v.on('loadedmetadata', () => this.setState('ready'));
    v.on('play', () => this.emit('play', undefined));
    v.on('playing', () => this.setState('playing'));
    v.on('pause', () => {
      if (!v.ended()) {
        this.setState('paused');
        this.emit('pause', undefined);
      }
    });
    v.on('ended', () => {
      this.setState('ended');
      this.emit('ended', undefined);
    });
    v.on('seeking', () => this.emit('seeking', undefined));
    v.on('seeked', () => this.emit('seeked', undefined));
    v.on('timeupdate', () => this.emit('timeupdate', { currentTime: this.currentTime, duration: this.duration }));
    v.on('volumechange', () => this.emit('volumechange', { volume: v.volume() ?? 1, muted: !!v.muted() }));
    v.on('enterpictureinpicture', () => this.emit('pipchange', { active: true }));
    v.on('leavepictureinpicture', () => this.emit('pipchange', { active: false }));
    v.on('error', () => {
      const e = v.error();
      const err: PlayerError = {
        code: (e && ERROR_CODES[e.code]) || (e?.code === 1 ? 'MEDIA' : 'UNKNOWN'),
        message: e?.message ?? 'Unknown error',
        nativeCode: e?.code,
      };
      this.setState('error');
      this.emit('error', err);
    });
  }
}
