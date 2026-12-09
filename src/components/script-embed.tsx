import {
  type CSSProperties,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from 'react';
import { type Driver, FinalError, hasDrawnFrame } from '../core/drivers';
import { titleFrames, titleOr } from '../core/frame-title';
import type { ScriptPlan } from '../core/plan';
import {
  holdingStyle,
  reserveOf,
  SKELETON_BEHIND_STYLE,
} from '../core/reserve';
import { screenTimer } from '../core/screen-timer';
import {
  RENDER_ATTEMPTS,
  RENDER_TIMEOUT_MS,
  RETRY_DELAY_MS,
} from '../core/timing';
import { useNearViewport } from './hooks';
import type { FrameProps, SharedProps } from './shared';

type ScriptEmbedProps = SharedProps & {
  iframeTitle: string;
  driver: Driver;
  /** Reaches `dangerouslySetInnerHTML`: built only from a verified embed and escaped values. */
  markup: string;
  /** Fallback content stands in for the placeholder (docs/decisions.md D34). */
  hasFallback: boolean;
  /** Height held until the post renders, to limit layout shift. */
  minHeight: number;
  ratio?: ScriptPlan['ratio'];
  label: string;
};

const LAYER: CSSProperties = { width: '100%' };

/** A platform component's script embed: it sizes itself and has no facade, so those props are dropped. */
export function scriptOf(plan: ScriptPlan, props: FrameProps): ReactNode {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { maxWidth, height, maxHeight, iframeTitle, facade, poster, ...rest } =
    props;
  return (
    <ScriptEmbed
      key={plan.key}
      {...rest}
      iframeTitle={titleOr(iframeTitle, plan.title)}
      maxWidth={maxWidth ?? plan.maxWidth}
      driver={plan.driver}
      markup={plan.markup}
      hasFallback={plan.hasFallback}
      minHeight={plan.minHeight}
      ratio={plan.ratio}
      label={plan.label}
    />
  );
}

function toError(error: unknown): Error {
  return error instanceof Error ? error : new Error(String(error));
}

// React never updates the container after the first render, so the platform script can
// replace its content: callers key this component by `markup` (docs/decisions.md D35).
export function ScriptEmbed({
  driver,
  markup,
  hasFallback,
  minHeight,
  ratio,
  label,
  iframeTitle,
  width = '100%',
  maxWidth,
  placeholder,
  placeholderHeight,
  lazy = true,
  rootMargin,
  onLoad,
  onError,
  style,
  ...rest
}: ScriptEmbedProps) {
  const container = useRef<HTMLDivElement>(null);
  const near = useNearViewport(container, lazy, rootMargin);
  const [rendered, setRendered] = useState(false);
  const [failed, setFailed] = useState<'kept' | 'removed'>();
  const done = useRef(false);
  const callbacks = useRef({ onLoad, onError });
  useEffect(() => {
    callbacks.current = { onLoad, onError };
  });

  // Not tied to `near` or `done`: the script may add or replace its iframe at any time.
  useEffect(() => {
    const element = container.current;
    if (!element) return;
    return titleFrames(element, iframeTitle);
  }, [iframeTitle]);

  useEffect(() => {
    const element = container.current;
    // <Activity> runs this again on show, with the rendered embed still in the container.
    if (!near || !element || done.current) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stop = () => {};
    // Off screen or in a hidden page, a platform frame may not paint, so it cannot render.
    const screen = screenTimer(element);

    // Any attempt's render signal counts, even one that arrives after a retry began.
    const finish = () => {
      if (cancelled || done.current) return;
      done.current = true;
      clearTimeout(timer);
      screen.stop();
      stop();
      setRendered(true);
      callbacks.current.onLoad?.();
    };
    const fail = (error: Error) => {
      done.current = true;
      screen.stop();
      setFailed(hasDrawnFrame(element) ? 'kept' : 'removed');
      callbacks.current.onError?.(error);
    };
    const retryOrFail = (number: number, error: Error) => {
      if (cancelled || done.current) return;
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
      if (cancelled || done.current) return;
      // Started first: a render signal inside render() clears it.
      screen.start(RENDER_TIMEOUT_MS, () => {
        retryOrFail(
          number,
          new Error(`social-embeds: the ${label} embed did not render`),
        );
      });
      try {
        stop = driver.render(element, finish);
      } catch (error) {
        screen.clear();
        retryOrFail(number, toError(error));
      }
    };

    driver.load().then(
      () => {
        attempt(1);
      },
      (error: unknown) => {
        if (!cancelled) fail(toError(error));
      },
    );
    // Platforms offer no API to tear an embed down; removing the container is the cleanup.
    return () => {
      cancelled = true;
      clearTimeout(timer);
      screen.stop();
      stop();
    };
  }, [near, driver, label]);

  if (failed === 'removed') return null;
  const wrapper: CSSProperties = { width, maxWidth, ...style };
  const reserve = reserveOf(placeholderHeight, { minHeight, ratio });
  const waiting = !rendered && !failed;
  // Fallback content stands in for the skeleton, and keeps its height (docs/decisions.md D127).
  const layer: CSSProperties = !waiting
    ? LAYER
    : hasFallback
      ? { ...LAYER, ...reserve }
      : placeholder === undefined
        ? { ...LAYER, ...holdingStyle(reserve) }
        : LAYER;
  // Script-based embeds size themselves: the wrapper only limits the width.
  return (
    <div {...rest} style={wrapper}>
      {/* Keeps the host's layout classes off the container, which the scripts measure (docs/decisions.md D90). */}
      <div style={layer}>
        <div
          ref={container}
          // The platform script rewrites this subtree after hydration.
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: markup }}
        />
        {!hasFallback &&
          waiting &&
          (placeholder ?? (
            <div aria-hidden="true" style={SKELETON_BEHIND_STYLE} />
          ))}
      </div>
    </div>
  );
}
