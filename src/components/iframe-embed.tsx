import {
  type CSSProperties,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { titleOr } from '../core/frame-title';
import { FRAME_TIMEOUT_MS } from '../core/timing';
import { frameStyle } from '../core/layout';
import type { IframePlan, MessageHeight, Play, SizeInSrc } from '../core/plan';
import { Facade } from './facade';
import { useNearViewport, useOnScreen } from './hooks';
import type { FrameProps } from './shared';

export type { MessageHeight };

type IframeEmbedProps = FrameProps & {
  src: string;
  title: string;
  /** The platform's name in error messages. */
  label: string;
  allow: string;
  allowFullscreen?: boolean;
  referrerPolicy?: Exclude<ReferrerPolicy, ''>;
  scrolling?: 'no';
  sandbox?: string;
  /** Used when the input carries no size. */
  ratio: { width: number; height: number };
  size?: { width?: number; height?: number };
  /** Height from the frame's messages instead of an aspect ratio. */
  messageHeight?: MessageHeight;
  /** With `messageHeight`: the height until the first message. */
  startHeight?: number;
  /** Rewrites `src` when the iframe is created (Twitch's `parent`). */
  clientSrc?: (src: string) => string;
  borderRadius?: number;
  /** `src` gets the box's pixel size, rebuilt when the box's width changes (Flickr). */
  sizeInSrc?: SizeInSrc;
  /** What a tap on the facade loads; without it, `facade` is ignored. */
  play?: Play;
};

/** The plan's fields as `IframeEmbed` props. */
export function planProps(
  plan: IframePlan,
): Omit<IframePlan, 'kind' | 'fallbackHtml' | 'fallbackImage'> {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { kind, fallbackHtml, fallbackImage, ...props } = plan;
  return props;
}

/** The plan's verified fallback content as the placeholder, if it has any. */
export function fallbackPlaceholder(plan: IframePlan): ReactNode {
  const { fallbackHtml, fallbackImage } = plan;
  if (fallbackHtml === undefined) return undefined;
  // Verified by resolveEmbed: only what the parser's whitelist rebuilds.
  return fallbackImage ? (
    <div
      style={{ height: '100%' }}
      dangerouslySetInnerHTML={{ __html: fallbackHtml }}
    />
  ) : (
    <blockquote dangerouslySetInnerHTML={{ __html: fallbackHtml }} />
  );
}

/**
 * A platform component's frame: the host's `maxWidth` and `height` win over the plan's.
 * Platforms with fallback content pass `fallbackPlaceholder`, which the others never bundle.
 */
export function frameOf(
  plan: IframePlan,
  props: FrameProps,
  fallback?: (plan: IframePlan) => ReactNode,
): ReactNode {
  const { maxWidth, height, placeholder, ...rest } = props;
  return (
    <IframeEmbed
      {...rest}
      {...planProps(plan)}
      maxWidth={maxWidth ?? plan.maxWidth}
      height={height ?? plan.height}
      placeholder={placeholder ?? fallback?.(plan)}
    />
  );
}

const FILL: CSSProperties = { position: 'absolute', inset: 0 };

export function IframeEmbed(props: IframeEmbedProps) {
  // A new post starts over in a new frame: placeholder, height, onLoad and timeout.
  return <Frame key={props.src} {...props} />;
}

// The iframe is created on the client only: one in the server HTML can load before
// hydration, and React then never sees its load event (docs/decisions.md D28).
function Frame({
  src,
  title,
  label,
  allow,
  allowFullscreen = true,
  referrerPolicy,
  scrolling,
  sandbox,
  ratio,
  size,
  messageHeight,
  startHeight,
  clientSrc,
  borderRadius,
  sizeInSrc,
  play,
  facade = false,
  poster,
  iframeTitle,
  width,
  maxWidth,
  height,
  maxHeight,
  placeholder,
  placeholderHeight,
  lazy = true,
  rootMargin,
  onLoad,
  onError,
  style,
  ...rest
}: IframeEmbedProps) {
  const frame = useRef<HTMLDivElement>(null);
  const iframe = useRef<HTMLIFrameElement>(null);
  const [tapped, setTapped] = useState(false);
  const waiting = facade && play !== undefined && !tapped;
  const nearViewport = useNearViewport(frame, lazy, rootMargin);
  // Once tapped, the facade's player loads wherever it is (docs/decisions.md D126).
  const near = tapped || (!waiting && nearViewport);
  const [loaded, setLoaded] = useState(false);
  // With lazy off the load timeout still waits for the frame to be near (docs/decisions.md D81, D91).
  const inView = useNearViewport(frame, !lazy && !messageHeight);
  // Chrome paints a cross-origin frame only on screen, and these post once painted (D120).
  const onScreen = useOnScreen(
    frame,
    near && !loaded ? messageHeight?.onScreen : undefined,
  );
  const [reportedHeight, setReportedHeight] = useState<number>();
  const [boxWidth, setBoxWidth] = useState<number>();
  const reported = useRef(false);
  const callbacks = useRef({ onLoad, onError });
  useEffect(() => {
    callbacks.current = { onLoad, onError };
  });

  const report = useCallback(() => {
    setLoaded(true);
    if (reported.current) return;
    reported.current = true;
    callbacks.current.onLoad?.();
  }, []);

  useEffect(() => {
    if (!near || !messageHeight) return;
    return messageHeight.listen(
      () => iframe.current,
      (value) => {
        setReportedHeight(value);
        report();
      },
    );
  }, [near, messageHeight, report]);

  // The plan, and so `sizeInSrc`, is rebuilt on every render: watch once per frame.
  const sizing = useRef(sizeInSrc);
  useEffect(() => {
    sizing.current = sizeInSrc;
  });
  const sized = sizeInSrc !== undefined;
  useEffect(() => {
    const element = frame.current;
    if (!near || !sized || !element) return;
    return sizing.current?.watch(element, setBoxWidth);
  }, [near, sized]);

  const counting = messageHeight ? onScreen : inView;
  useEffect(() => {
    if (!near || !counting) return;
    const failure = messageHeight
      ? 'did not report its height'
      : 'did not load';
    const timer = setTimeout(() => {
      if (reported.current) return;
      setLoaded(true);
      callbacks.current.onError?.(
        new Error(`social-embeds: the ${label} embed ${failure}`),
      );
    }, FRAME_TIMEOUT_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [near, counting, messageHeight, label]);

  const wrapper: CSSProperties = {
    ...frameStyle(
      {
        kind: 'iframe',
        src,
        title,
        label,
        allow,
        ratio,
        size,
        messageHeight,
        startHeight,
        borderRadius,
      },
      { width, maxWidth, height, maxHeight, placeholderHeight },
      reportedHeight,
    ),
    ...style,
  };
  const frameSrc =
    tapped && play
      ? play.src
      : !sizeInSrc
        ? src
        : boxWidth === undefined
          ? undefined
          : sizeInSrc.src(boxWidth);
  const frameTitle = titleOr(iframeTitle, title);

  useEffect(() => {
    if (tapped) iframe.current?.focus();
  }, [tapped]);

  return (
    <div {...rest} style={wrapper}>
      <div ref={frame} style={FILL}>
        {near && frameSrc !== undefined && (
          <iframe
            // A new src on a loaded frame would add a history entry; a new frame adds none.
            key={sizeInSrc ? frameSrc : undefined}
            ref={iframe}
            src={clientSrc ? clientSrc(frameSrc) : frameSrc}
            title={frameTitle}
            allow={allow}
            allowFullScreen={allowFullscreen}
            referrerPolicy={referrerPolicy}
            // eslint-disable-next-line @typescript-eslint/no-deprecated -- Facebook's own embed code sets it
            scrolling={scrolling}
            sandbox={sandbox}
            style={{
              display: 'block',
              width: '100%',
              height: '100%',
              border: 0,
            }}
            onLoad={() => {
              // A frame sized by messages has rendered only once it reports a height.
              if (!messageHeight) report();
            }}
          />
        )}
        {!loaded && (
          <div style={FILL}>
            {facade && play ? (
              <Facade
                title={frameTitle}
                label={label}
                poster={poster ?? play.poster}
                onPlay={
                  waiting
                    ? () => {
                        setTapped(true);
                      }
                    : undefined
                }
              />
            ) : (
              (placeholder ?? <Skeleton />)
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function Skeleton({ minHeight }: { minHeight?: number }) {
  return (
    <div
      aria-hidden="true"
      style={{
        width: '100%',
        height: '100%',
        minHeight,
        background: 'rgba(128, 128, 128, 0.12)', // visible on light and dark pages
      }}
    />
  );
}
