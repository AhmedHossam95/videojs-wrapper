export type Listener<T> = (payload: T) => void;

/** Minimal typed event emitter (no dependency on video.js events). */
export class Emitter<Events extends { [K in keyof Events]: unknown }> {
  private listeners: { [K in keyof Events]?: Array<Listener<Events[K]>> } = {};

  on<K extends keyof Events>(event: K, fn: Listener<Events[K]>): () => void {
    (this.listeners[event] ||= []).push(fn);
    return () => this.off(event, fn);
  }

  off<K extends keyof Events>(event: K, fn: Listener<Events[K]>): void {
    const list = this.listeners[event];
    if (list) this.listeners[event] = list.filter((l) => l !== fn);
  }

  protected emit<K extends keyof Events>(event: K, payload: Events[K]): void {
    (this.listeners[event] || []).slice().forEach((fn) => {
      try {
        fn(payload);
      } catch (e) {
        console.error('[videojs-wrapper] listener error', e);
      }
    });
  }

  protected clearListeners(): void {
    this.listeners = {};
  }
}
