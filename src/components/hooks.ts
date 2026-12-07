import { type RefObject, useEffect, useRef, useState } from 'react';

import type { MessageHeight } from '../core/plan';
import { ROOT_MARGIN } from '../core/timing';

/** False on the server and in the first client render, so the markup matches on hydration. */
export function useNearViewport(
  ref: RefObject<Element | null>,
  lazy: boolean,
  rootMargin = ROOT_MARGIN,
): boolean {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!lazy || !element || typeof IntersectionObserver === 'undefined') {
      setNear(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setNear(true);
          observer.disconnect();
        }
      },
      { rootMargin },
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, [ref, lazy, rootMargin]);
  return near;
}

/** Whether `watch` reports the element on screen; false while `watch` is undefined. */
export function useOnScreen(
  ref: RefObject<Element | null>,
  watch: MessageHeight['onScreen'] | undefined,
): boolean {
  const [onScreen, setOnScreen] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!watch || !element) return;
    return watch(element, setOnScreen);
  }, [ref, watch]);
  return watch !== undefined && onScreen;
}

/** Calls `onError` from an effect, once per distinct message. */
export function useReportError(
  message: string | undefined,
  onError: ((error: Error) => void) | undefined,
): void {
  const latest = useRef(onError);
  const reported = useRef<string>(undefined);
  useEffect(() => {
    latest.current = onError;
  });
  useEffect(() => {
    // StrictMode and <Activity> run this again for a message already reported.
    if (message !== undefined && message !== reported.current)
      latest.current?.(new Error(message));
    reported.current = message;
  }, [message]);
}
