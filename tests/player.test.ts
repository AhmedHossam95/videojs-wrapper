import { describe, expect, it } from 'vitest';
import { getPipSupport, guessType } from '../src/core/player';
import { Emitter } from '../src/core/emitter';

describe('guessType', () => {
  it('detects DASH and HLS', () => {
    expect(guessType('https://x/y.mpd?a=1')).toBe('application/dash+xml');
    expect(guessType('https://x/y.m3u8')).toBe('application/x-mpegURL');
    expect(guessType('https://x/y.mp4')).toBe('video/mp4');
  });
});

describe('Emitter', () => {
  it('delivers and unsubscribes', () => {
    class E extends Emitter<{ a: number }> {
      fire(n: number) {
        this.emit('a', n);
      }
    }
    const e = new E();
    const got: number[] = [];
    const off = e.on('a', (n) => got.push(n));
    e.fire(1);
    off();
    e.fire(2);
    expect(got).toEqual([1]);
  });
});

describe('getPipSupport', () => {
  it('reports none when the platform has no PiP (e.g. TVs)', () => {
    const v = document.createElement('video');
    expect(getPipSupport(v, document)).toBe('none');
  });
  it('detects webkit presentation mode (Safari)', () => {
    const v = document.createElement('video') as HTMLVideoElement & Record<string, unknown>;
    v.webkitSetPresentationMode = () => {};
    v.webkitSupportsPresentationMode = () => true;
    expect(getPipSupport(v, document)).toBe('webkit');
  });
});
