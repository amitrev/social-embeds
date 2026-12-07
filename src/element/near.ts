import { ROOT_MARGIN } from '../core/timing';

/** Calls `callback` once the element is within `rootMargin`, or at once when eager or without IntersectionObserver. */
export function whenNear(
  element: Element,
  eager: boolean,
  callback: () => void,
  rootMargin = ROOT_MARGIN,
): () => void {
  if (eager || typeof IntersectionObserver === 'undefined') {
    callback();
    return () => {};
  }
  const observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        observer.disconnect();
        callback();
      }
    },
    { rootMargin },
  );
  observer.observe(element);
  return () => {
    observer.disconnect();
  };
}
