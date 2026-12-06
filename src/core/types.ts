export type SourceType = 'application/x-mpegURL' | 'application/dash+xml' | 'video/mp4';

export interface PlayerSource {
  src: string;
  /** Defaults to guessing from the URL (.m3u8 / .mpd). */
  type?: SourceType;
  startTime?: number;
}

export interface PlayerConfig {
  autoplay?: boolean;
  muted?: boolean;
  poster?: string;
}

export type PlayerErrorCode = 'MEDIA' | 'NETWORK' | 'DECODE' | 'SRC_NOT_SUPPORTED' | 'UNKNOWN';

export interface PlayerError {
  code: PlayerErrorCode;
  message: string;
  nativeCode?: number;
}

export type PlayerState = 'idle' | 'loading' | 'ready' | 'playing' | 'paused' | 'ended' | 'error';

export interface PlayerEvents {
  ready: void;
  statechange: PlayerState;
  play: void;
  pause: void;
  ended: void;
  seeking: void;
  seeked: void;
  timeupdate: { currentTime: number; duration: number };
  volumechange: { volume: number; muted: boolean };
  pipchange: { active: boolean };
  error: PlayerError;
}
