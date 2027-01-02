import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { loadRazorpayScript } from '../src/utils/loadRazorpay.js';

const scripts = [];

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('window', {});
  vi.stubGlobal('document', {
    createElement: () => ({ remove: vi.fn() }),
    head: { appendChild: (script) => scripts.push(script) },
  });
});

afterEach(() => {
  scripts.length = 0;
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it('shares a single in-flight download across checkout, payment and button clicks', async () => {
  const first = loadRazorpayScript();
  expect(loadRazorpayScript()).toBe(first);
  window.Razorpay = vi.fn();
  scripts[0].onload();
  expect(await first).toBe(true);
  expect(await loadRazorpayScript()).toBe(true);
  expect(scripts).toHaveLength(1);
});

it('allows a fresh attempt after a stalled or blocked download', async () => {
  const stalled = loadRazorpayScript();
  await vi.advanceTimersByTimeAsync(30000);
  expect(await stalled).toBe(false);
  expect(scripts[0].remove).toHaveBeenCalledOnce();
  const blocked = loadRazorpayScript();
  scripts[1].onerror();
  expect(await blocked).toBe(false);
  const retry = loadRazorpayScript();
  window.Razorpay = vi.fn();
  scripts[2].onload();
  expect(await retry).toBe(true);
});
