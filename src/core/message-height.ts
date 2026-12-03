import type { MessageHeight } from './plan';
import { MAX_REPORTED_HEIGHT } from './timing';

// Only the plans of frames that post their height, and script embeds' screen timer, import this (docs/decisions.md D115, D124).

/** `MessageHeight.listen`: the heights the frame itself posts, from the platform's origin only. */
export function listenForHeight(
  this: MessageHeight,
  frame: () => HTMLIFrameElement | null | undefined,
  onHeight: (height: number) => void,
): () => void {
  const { origin, read } = this;
  const listen = (event: MessageEvent) => {
    // Security: only the frame itself, from the platform's own origin.
    if (event.origin !== origin) return;
    const element = frame();
    if (!element || event.source !== element.contentWindow) return;
    let value: number | undefined;
    try {
      value = read(event.data);
    } catch {
      return;
    }
    if (
      typeof value !== 'number' ||
      !(value > 0 && value <= MAX_REPORTED_HEIGHT)
    )
      return;
    onHeight(Math.ceil(value));
  };
  window.addEventListener('message', listen);
  return () => {
    window.removeEventListener('message', listen);
  };
}

/**
 * `MessageHeight.onScreen`: whether the element is in the viewport of a visible page, once at the
 * first observation, then on each change. Without IntersectionObserver it is always on screen.
 */
export function watchOnScreen(
  element: Element,
  onChange: (onScreen: boolean) => void,
): () => void {
  if (typeof IntersectionObserver === 'undefined') {
    onChange(true);
    return () => {};
  }
  let intersecting = false;
  let last: boolean | undefined;
  const update = () => {
    const onScreen = intersecting && document.visibilityState !== 'hidden';
    if (onScreen === last) return;
    last = onScreen;
    onChange(onScreen);
  };
  const observer = new IntersectionObserver((entries) => {
    const entry = entries[entries.length - 1];
    if (!entry) return;
    intersecting = entry.isIntersecting;
    update();
  });
  observer.observe(element);
  document.addEventListener('visibilitychange', update);
  return () => {
    observer.disconnect();
    document.removeEventListener('visibilitychange', update);
  };
}
