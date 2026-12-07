import { type FrameLayout, frameStyle } from '../core/layout';
import type { IframePlan } from '../core/plan';
import { titleOr } from '../core/frame-title';
import { FRAME_TIMEOUT_MS } from '../core/timing';
import {
  applyStyle,
  type Mounted,
  type MountOptions,
  restyle,
  skeleton,
} from './dom';
import { facade } from './facade';
import { whenNear } from './near';

function fill(element: HTMLElement): HTMLElement {
  element.style.position = 'absolute';
  element.style.setProperty('inset', '0');
  return element;
}

/** Appends `wrapper` to `host`; `cleanup` removes it. */
export function mountIframe(
  host: HTMLElement,
  plan: IframePlan,
  options: MountOptions,
): Mounted {
  const { eager, placeholder, onLoad, onError, poster } = options;
  const { messageHeight } = plan;
  const play = options.facade ? plan.play : undefined;
  // Waiting for a tap on the facade (docs/decisions.md D126).
  let waiting = play !== undefined;
  let title = titleOr(options.iframeTitle, plan.title);
  const wrapper = document.createElement('div');
  let height: number | undefined;
  const style = (layout: FrameLayout) => {
    restyle(wrapper, frameStyle(plan, layout, height));
  };
  style(options);
  const frame = fill(document.createElement('div'));
  const layer = fill(document.createElement('div'));
  const content: readonly Node[] = play
    ? [
        facade(title, plan.label, poster ?? play.poster, () => {
          tap();
        }),
      ]
    : placeholder.length > 0
      ? placeholder
      : [
          plan.fallbackHtml === undefined
            ? skeleton()
            : fallback(plan.fallbackHtml, plan.fallbackImage === true),
        ];
  layer.append(...content);
  frame.append(layer);
  wrapper.append(frame);
  host.append(wrapper);

  let iframe: HTMLIFrameElement | undefined;
  let reported = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stopWatching = () => {};
  const cancels: (() => void)[] = [];

  const report = () => {
    layer.remove();
    stopWatching();
    if (reported) return;
    reported = true;
    onLoad();
  };

  const failure = messageHeight ? 'did not report its height' : 'did not load';
  const startTimer = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (reported) return;
      stopWatching();
      layer.remove();
      onError(new Error(`social-embeds: the ${plan.label} embed ${failure}`));
    }, FRAME_TIMEOUT_MS);
  };

  const create = (src: string) => {
    const element = document.createElement('iframe');
    element.src = plan.clientSrc ? plan.clientSrc(src) : src;
    element.title = title;
    element.setAttribute('allow', plan.allow);
    if (plan.allowFullscreen !== false)
      element.setAttribute('allowfullscreen', '');
    if (plan.referrerPolicy) element.referrerPolicy = plan.referrerPolicy;
    if (plan.scrolling) element.setAttribute('scrolling', plan.scrolling);
    if (plan.sandbox !== undefined)
      element.setAttribute('sandbox', plan.sandbox);
    applyStyle(element, {
      display: 'block',
      width: '100%',
      height: '100%',
      border: 0,
    });
    element.addEventListener('load', () => {
      if (!messageHeight) report();
    });
    // A new src on a loaded frame would add a history entry; a new frame adds none.
    if (iframe) iframe.replaceWith(element);
    else frame.prepend(element);
    iframe = element;
  };

  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    if (messageHeight)
      cancels.push(
        messageHeight.listen(
          () => iframe,
          (value) => {
            height = value;
            applyStyle(wrapper, { height });
            report();
          },
        ),
      );
    const { sizeInSrc } = plan;
    if (!sizeInSrc) {
      create(play ? play.src : plan.src);
      return;
    }
    cancels.push(
      sizeInSrc.watch(frame, (width) => {
        create(sizeInSrc.src(width));
      }),
    );
  };

  const tap = () => {
    if (!play || !waiting) return;
    waiting = false;
    layer.replaceChildren(facade(title, plan.label, poster ?? play.poster));
    start();
    startTimer();
    iframe?.focus();
  };

  if (eager && !waiting) start();
  // An eager frame starts at once; its timeout still waits for 200 px, as in React (D81, D91).
  const margin = eager ? undefined : options.rootMargin;
  if (!waiting)
    cancels.push(
      whenNear(
        frame,
        false,
        () => {
          start();
          if (!messageHeight) {
            startTimer();
            return;
          }
          // Chrome paints a cross-origin frame only on screen, and these post once painted (D120).
          if (!reported)
            stopWatching = messageHeight.onScreen(frame, (onScreen) => {
              if (onScreen) startTimer();
              else clearTimeout(timer);
            });
        },
        margin,
      ),
    );

  const cleanup = () => {
    for (const cancel of cancels) cancel();
    stopWatching();
    clearTimeout(timer);
    wrapper.remove();
  };
  return {
    wrapper,
    cleanup,
    update(layout, eager, iframeTitle) {
      style(layout);
      title = titleOr(iframeTitle, plan.title);
      if (iframe) iframe.title = title;
      if (waiting)
        layer.querySelector('button')?.setAttribute('aria-label', title);
      else if (eager) start();
    },
  };
}

function fallback(html: string, image: boolean): HTMLElement {
  const element = document.createElement(image ? 'div' : 'blockquote');
  if (image) element.style.height = '100%';
  element.innerHTML = html;
  return element;
}
