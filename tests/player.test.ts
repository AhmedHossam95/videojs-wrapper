import { describe, expect, it } from 'vitest';
import { guessType } from '../src/core/player';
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
