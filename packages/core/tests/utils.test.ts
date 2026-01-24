import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import {
  throttle,
  debounce,
  generateId,
  generateClientId,
  isValidId,
  EventEmitter,
  createInterpolationState,
  updateTarget,
  interpolateStep,
  isAtTarget,
  lerp,
} from '../src/utils';

describe('throttle', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should call function immediately on first call (leading)', () => {
    const fn = vi.fn();
    const throttled = throttle(fn, 100);

    throttled(1);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledWith(1);
  });

  it('should throttle subsequent calls', () => {
    const fn = vi.fn();
    const throttled = throttle(fn, 100);

    throttled(1);
    throttled(2);
    throttled(3);

    expect(fn).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(100);
    expect(fn).toHaveBeenCalledTimes(2);
    expect(fn).toHaveBeenLastCalledWith(3);
  });

  it('should cancel pending calls', () => {
    const fn = vi.fn();
    const throttled = throttle(fn, 100);

    throttled(1);
    throttled(2);
    throttled.cancel();

    vi.advanceTimersByTime(100);
    expect(fn).toHaveBeenCalledTimes(1);
  });
});

describe('debounce', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should delay function call', () => {
    const fn = vi.fn();
    const debounced = debounce(fn, 100);

    debounced(1);
    expect(fn).not.toHaveBeenCalled();

    vi.advanceTimersByTime(100);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledWith(1);
  });

  it('should only call once for rapid invocations', () => {
    const fn = vi.fn();
    const debounced = debounce(fn, 100);

    debounced(1);
    debounced(2);
    debounced(3);

    vi.advanceTimersByTime(100);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledWith(3);
  });

  it('should report pending status', () => {
    const fn = vi.fn();
    const debounced = debounce(fn, 100);

    expect(debounced.pending()).toBe(false);
    debounced(1);
    expect(debounced.pending()).toBe(true);

    vi.advanceTimersByTime(100);
    expect(debounced.pending()).toBe(false);
  });
});

describe('ID generation', () => {
  it('should generate ID of default length', () => {
    const id = generateId();
    expect(id).toHaveLength(21);
  });

  it('should generate ID of custom length', () => {
    const id = generateId(10);
    expect(id).toHaveLength(10);
  });

  it('should generate unique IDs', () => {
    const ids = new Set<string>();
    for (let i = 0; i < 100; i++) {
      ids.add(generateId());
    }
    expect(ids.size).toBe(100);
  });

  it('should generate client ID with prefix', () => {
    const id = generateClientId();
    expect(id.startsWith('cl_')).toBe(true);
  });

  it('should validate ID format', () => {
    expect(isValidId('cl_abc123')).toBe(true);
    expect(isValidId('abc123')).toBe(true);
    expect(isValidId('cl_abc123', 'cl')).toBe(true);
    expect(isValidId('rm_abc123', 'cl')).toBe(false);
    expect(isValidId('')).toBe(false);
  });
});

describe('EventEmitter', () => {
  it('should emit and receive events', () => {
    const emitter = new EventEmitter<{ test: [number] }>();
    const handler = vi.fn();

    emitter.on('test', handler);
    emitter.emit('test', 42);

    expect(handler).toHaveBeenCalledWith(42);
  });

  it('should remove listener with unsubscribe', () => {
    const emitter = new EventEmitter<{ test: [number] }>();
    const handler = vi.fn();

    const unsubscribe = emitter.on('test', handler);
    unsubscribe();
    emitter.emit('test', 42);

    expect(handler).not.toHaveBeenCalled();
  });

  it('should handle once listeners', () => {
    const emitter = new EventEmitter<{ test: [number] }>();
    const handler = vi.fn();

    emitter.once('test', handler);
    emitter.emit('test', 1);
    emitter.emit('test', 2);

    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler).toHaveBeenCalledWith(1);
  });

  it('should count listeners', () => {
    const emitter = new EventEmitter<{ test: [number] }>();

    expect(emitter.listenerCount('test')).toBe(0);

    emitter.on('test', () => {});
    expect(emitter.listenerCount('test')).toBe(1);

    emitter.once('test', () => {});
    expect(emitter.listenerCount('test')).toBe(2);
  });

  it('should remove all listeners', () => {
    const emitter = new EventEmitter<{ test: [number]; other: [string] }>();

    emitter.on('test', () => {});
    emitter.on('other', () => {});

    emitter.removeAllListeners('test');
    expect(emitter.listenerCount('test')).toBe(0);
    expect(emitter.listenerCount('other')).toBe(1);

    emitter.removeAllListeners();
    expect(emitter.listenerCount('other')).toBe(0);
  });
});

describe('Interpolation', () => {
  it('should create interpolation state', () => {
    const state = createInterpolationState(10, 20);

    expect(state.x).toBe(10);
    expect(state.y).toBe(20);
    expect(state.targetX).toBe(10);
    expect(state.targetY).toBe(20);
    expect(state.velocityX).toBe(0);
    expect(state.velocityY).toBe(0);
  });

  it('should update target', () => {
    const state = createInterpolationState(10, 20);
    const updated = updateTarget(state, 100, 200);

    expect(updated.x).toBe(10);
    expect(updated.y).toBe(20);
    expect(updated.targetX).toBe(100);
    expect(updated.targetY).toBe(200);
  });

  it('should interpolate towards target', () => {
    const state = createInterpolationState(0, 0);
    const updated = updateTarget(state, 100, 100);
    const interpolated = interpolateStep(updated, { smoothing: 0.5 });

    expect(interpolated.x).toBeGreaterThan(0);
    expect(interpolated.y).toBeGreaterThan(0);
    expect(interpolated.x).toBeLessThan(100);
    expect(interpolated.y).toBeLessThan(100);
  });

  it('should detect when at target', () => {
    const state = createInterpolationState(10, 20);
    expect(isAtTarget(state)).toBe(true);

    const updated = updateTarget(state, 100, 200);
    expect(isAtTarget(updated)).toBe(false);
  });

  it('should lerp values', () => {
    expect(lerp(0, 100, 0)).toBe(0);
    expect(lerp(0, 100, 0.5)).toBe(50);
    expect(lerp(0, 100, 1)).toBe(100);
  });
});
