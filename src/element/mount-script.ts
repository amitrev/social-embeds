import { FinalError, hasDrawnFrame } from '../core/drivers';
import { titleFrames, titleOr } from '../core/frame-title';
import type { FrameLayout } from '../core/layout';
import type { ScriptPlan } from '../core/plan';
import {
  holdingStyle,
  reserveOf,
  SKELETON_BEHIND_STYLE,
} from '../core/reserve';
import { type ScreenTimer, screenTimer } from '../core/screen-timer';
import {
  RENDER_ATTEMPTS,
  RENDER_TIMEOUT_MS,
  RETRY_DELAY_MS,
} from '../core/timing';
import { applyStyle, type Mounted, type MountOptions, restyle } from './dom';
import { whenNear } from './near';

function toError(error: unknown): Error {
  return error instanceof Error ? error : new Error(String(error));
}

/** Appends `wrapper` to `host`; `cleanup` removes it. */
export function mountScript(
  host: HTMLElement,
  plan: ScriptPlan,
  options: MountOptions,
): Mounted {
  const { driver, label } = plan;
  const { eager, placeholder, onLoad, onError } = options;
  const wrapper = document.createElement('div');
  // docs/decisions.md D90
  const box = document.createElement('div');
  let reserve = reserveOf(options.placeholderHeight, plan);
  let done = false;
  let own: HTMLElement | undefined;
  if (!plan.hasFallback && placeholder.length === 0) {
    own = document.createElement('div');
    own.setAttribute('aria-hidden', 'true');
    applyStyle(own, SKELETON_BEHIND_STYLE);
  }
  // Fallback content stands in for the skeleton, and keeps its height (docs/decisions.md D127).
  const styleBox = () => {
    restyle(box, {
      width: '100%',
      ...(done
        ? {}
        : plan.hasFallback
          ? reserve
          : own
            ? holdingStyle(reserve)
            : {}),
    });
  };
  const style = (layout: FrameLayout) => {
    restyle(wrapper, {
      width: layout.width ?? '100%',
      maxWidth: layout.maxWidth ?? plan.maxWidth,
    });
    reserve = reserveOf(layout.placeholderHeight, plan);
    styleBox();
  };
  style(options);
  const container = document.createElement('div');
  container.innerHTML = plan.markup;
  box.append(container);
  let shown: readonly Node[] = plan.hasFallback
    ? []
    : own
      ? [own]
      : placeholder;
  box.append(...shown);
  wrapper.append(box);
  host.append(wrapper);
  let untitle = titleFrames(
    container,
    titleOr(options.iframeTitle, plan.title),
  );

  const show = (nodes: readonly Node[]) => {
    for (const node of shown) node.parentNode?.removeChild(node);
    shown = nodes;
    box.append(...nodes);
  };

  let cancelled = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stop = () => {};
  let screen: ScreenTimer | undefined;

  // Any attempt's render signal counts, even one that arrives after a retry began.
  const finish = () => {
    if (cancelled || done) return;
    done = true;
    clearTimeout(timer);
    screen?.stop();
    stop();
    show([]);
    styleBox();
    onLoad();
  };
  const fail = (error: Error) => {
    if (hasDrawnFrame(container)) {
      done = true;
      screen?.stop();
      show([]);
      styleBox();
    } else cleanup();
    onError(error);
  };
  const retryOrFail = (number: number, error: Error) => {
    if (cancelled || done) return;
    stop();
    stop = () => {};
    if (number >= RENDER_ATTEMPTS || error instanceof FinalError) {
      fail(error);
      return;
    }
    timer = setTimeout(
      () => {
        attempt(number + 1);
      },
      RETRY_DELAY_MS * 2 ** (number - 1),
    );
  };
  const attempt = (number: number) => {
    if (cancelled || done) return;
    // Started first: a render signal inside render() clears it.
    screen?.start(RENDER_TIMEOUT_MS, () => {
      retryOrFail(
        number,
        new Error(`social-embeds: the ${label} embed did not render`),
      );
    });
    try {
      stop = driver.render(container, finish);
    } catch (error) {
      screen?.clear();
      retryOrFail(number, toError(error));
    }
  };

  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    // Off screen or in a hidden page, a platform frame may not paint, so it cannot render.
    screen = screenTimer(container);
    driver.load().then(
      () => {
        attempt(1);
      },
      (error: unknown) => {
        if (!cancelled) fail(toError(error));
      },
    );
  };
  const cancelNear = whenNear(container, eager, start, options.rootMargin);

  // Platforms offer no API to tear an embed down; removing the wrapper is the cleanup.
  const cleanup = () => {
    cancelled = true;
    cancelNear();
    clearTimeout(timer);
    screen?.stop();
    stop();
    untitle();
    wrapper.remove();
  };
  return {
    wrapper,
    cleanup,
    update(layout, eager, iframeTitle) {
      if (cancelled) return;
      style(layout);
      untitle();
      untitle = titleFrames(container, titleOr(iframeTitle, plan.title));
      if (eager) start();
    },
  };
}
