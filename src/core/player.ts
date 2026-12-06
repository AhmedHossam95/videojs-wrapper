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
