import { watchOnScreen } from './message-height';

export type ScreenTimer = {
  /** Calls `onTimeout` once `ms` have passed on screen; replaces a call still pending. */
  start: (ms: number, onTimeout: () => void) => void;
  clear: () => void;
  stop: () => void;
};

/**
 * A timeout that counts only while `element` is on screen in a visible page. Leaving either
 * stops the count, and coming back starts a full `ms` again (docs/decisions.md D120, D124).
 */
export function screenTimer(element: Element): ScreenTimer {
  let onScreen = false;
  let pending: { ms: number; onTimeout: () => void } | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const arm = () => {
    clearTimeout(timer);
    const current = pending;
    if (!current || !onScreen) return;
    timer = setTimeout(() => {
      pending = undefined;
      current.onTimeout();
    }, current.ms);
  };
  const unwatch = watchOnScreen(element, (value) => {
    onScreen = value;
    arm();
  });
  const clear = () => {
    pending = undefined;
    clearTimeout(timer);
  };
  return {
    start(ms, onTimeout) {
      pending = { ms, onTimeout };
      arm();
    },
    clear,
    stop() {
      clear();
      unwatch();
    },
  };
}
