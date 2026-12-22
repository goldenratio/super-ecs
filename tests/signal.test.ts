import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { Signal } from '../src/index.js';

describe('Signal', () => {
  it('dispatches each event synchronously in registration order without replay', () => {
    const signal = new Signal<number>();
    const calls: string[] = [];
    signal.dispatch(0);
    signal.add(value => calls.push(`first:${value}`));
    signal.add(value => calls.push(`second:${value}`));
    signal.dispatch(1);
    signal.dispatch(1);
    assert.deepEqual(calls, ['first:1', 'second:1', 'first:1', 'second:1']);
  });

  it('allows duplicates and removes only the first matching listener', () => {
    const signal = new Signal<number>();
    const calls: number[] = [];
    const listener = (value: number) => calls.push(value);
    signal.add(listener);
    signal.add(listener);
    signal.dispatch(1);
    assert.equal(signal.remove(listener), true);
    signal.dispatch(2);
    assert.equal(signal.remove(listener), true);
    assert.equal(signal.remove(listener), false);
    signal.dispatch(3);
    assert.deepEqual(calls, [1, 1, 2]);
  });

  it('returns an idempotent cleanup function', () => {
    const signal = new Signal<number>();
    const calls: number[] = [];
    const listener = (value: number) => calls.push(value);
    const cleanup = signal.add(listener);
    signal.add(listener);
    cleanup();
    cleanup();
    signal.dispatch(1);
    assert.deepEqual(calls, [1]);
  });

  it('defers listeners appended during dispatch until the next dispatch', () => {
    const signal = new Signal<number>();
    const calls: string[] = [];
    signal.add(value => {
      calls.push(`first:${value}`);
      if (value === 1) signal.add(next => calls.push(`later:${next}`));
    });
    signal.dispatch(1);
    signal.dispatch(2);
    assert.deepEqual(calls, ['first:1', 'first:2', 'later:2']);
  });

  it('supports nested dispatch', () => {
    const signal = new Signal<number>();
    const calls: string[] = [];
    signal.add(value => {
      calls.push(`first:${value}`);
      if (value === 1) signal.dispatch(2);
    });
    signal.add(value => calls.push(`second:${value}`));
    signal.dispatch(1);
    assert.deepEqual(calls, ['first:1', 'first:2', 'second:2', 'second:1']);
  });

  it('uses the live array when listeners are removed during dispatch', () => {
    const signal = new Signal<number>();
    const calls: string[] = [];
    const first = (value: number) => {
      calls.push(`first:${value}`);
      signal.remove(first);
    };
    signal.add(first);
    signal.add(value => calls.push(`second:${value}`));
    signal.dispatch(1); // Removing the first listener shifts the second past the index.
    signal.dispatch(2);
    assert.deepEqual(calls, ['first:1', 'second:2']);
  });

  it('propagates listener errors and remains usable after cleanup', () => {
    const signal = new Signal<number>();
    const error = new Error('listener failed');
    const cleanup = signal.add(() => { throw error; });
    const calls: number[] = [];
    signal.add(value => calls.push(value));
    assert.throws(() => signal.dispatch(1), error);
    assert.deepEqual(calls, []);
    cleanup();
    signal.dispatch(2);
    assert.deepEqual(calls, [2]);
  });
});
