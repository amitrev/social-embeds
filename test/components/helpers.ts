import { act } from '@testing-library/react';
import { vi } from 'vitest';

export class FakeIntersectionObserver {
  static instances: FakeIntersectionObserver[] = [];
  readonly targets: Element[] = [];

  constructor(
    private readonly callback: IntersectionObserverCallback,
    readonly options?: IntersectionObserverInit,
  ) {
    FakeIntersectionObserver.instances.push(this);
  }

  observe(target: Element) {
    this.targets.push(target);
  }

  unobserve() {}

  disconnect() {
    this.targets.length = 0;
  }

  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }

  enter() {
    this.report(true);
  }

  leave() {
    this.report(false);
  }

  private report(isIntersecting: boolean) {
    const entries = this.targets.map(
      (target) => ({ isIntersecting, target }) as IntersectionObserverEntry,
    );
    act(() => {
      this.callback(entries, this as unknown as IntersectionObserver);
    });
  }
}

export function installObserver() {
  FakeIntersectionObserver.instances = [];
  vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver);
}

export function lastObserver(): FakeIntersectionObserver {
  const observer = FakeIntersectionObserver.instances.at(-1);
  if (!observer) throw new Error('no IntersectionObserver was created');
  return observer;
}

/** The observer of the viewport itself, without the near-viewport margin. */
export function onScreenObserver(): FakeIntersectionObserver {
  const observer = [...FakeIntersectionObserver.instances]
    .reverse()
    .find((instance) => instance.options?.rootMargin === undefined);
  if (!observer) throw new Error('no on-screen IntersectionObserver');
  return observer;
}

/** Sets `document.visibilityState` and fires `visibilitychange`; `undefined` restores it. */
export function setVisibility(state: DocumentVisibilityState | undefined) {
  if (state === undefined) Reflect.deleteProperty(document, 'visibilityState');
  else
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      get: () => state,
    });
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
}

export class FakeResizeObserver {
  static instances: FakeResizeObserver[] = [];
  /** Reported at once on `observe`, as browsers report a laid-out element's first size. */
  static initialWidth: number | undefined;
  readonly targets: Element[] = [];

  constructor(private readonly callback: ResizeObserverCallback) {
    FakeResizeObserver.instances.push(this);
  }

  observe(target: Element) {
    this.targets.push(target);
    const width = FakeResizeObserver.initialWidth;
    if (width !== undefined) this.report(width);
  }

  unobserve() {}

  disconnect() {
    this.targets.length = 0;
  }

  resize(width: number) {
    act(() => {
      this.report(width);
    });
  }

  private report(width: number) {
    if (this.targets.length === 0) return;
    const entries = this.targets.map(
      (target) =>
        ({ target, contentRect: { width } }) as unknown as ResizeObserverEntry,
    );
    this.callback(entries, this);
  }
}

export function installResizeObserver(initialWidth?: number) {
  FakeResizeObserver.instances = [];
  FakeResizeObserver.initialWidth = initialWidth;
  vi.stubGlobal('ResizeObserver', FakeResizeObserver);
}

export function lastResizeObserver(): FakeResizeObserver {
  const observer = FakeResizeObserver.instances.at(-1);
  if (!observer) throw new Error('no ResizeObserver was created');
  return observer;
}
