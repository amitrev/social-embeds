import type { ComponentProps, ReactNode } from 'react';
import type { ParsedEmbed } from '../parser';

export type EmbedSource =
  { url: string; embed?: never } | { embed: ParsedEmbed; url?: never };

export type SharedProps = Omit<
  ComponentProps<'div'>,
  'children' | 'onLoad' | 'onError'
> & {
  /** Wrapper width. Default `'100%'`. */
  width?: number | string;
  /** The embed fills its container up to this width, in pixels. */
  maxWidth?: number;
  /** Rendered until the embed has loaded. Default: a neutral skeleton. */
  placeholder?: ReactNode;
  /** Load the embed only when it comes near the viewport. Default `true`. */
  lazy?: boolean;
  /** With `lazy`, how near: IntersectionObserver's `rootMargin`. Default `'200px 0px'`. */
  rootMargin?: string;
  /**
   * Posts that size themselves: the height, in pixels, held until the post has rendered, around
   * fallback content too. Default: per platform. Embeds with a fixed box ignore it.
   */
  placeholderHeight?: number;
  /** The iframe's `title`. Default: per platform. A title the platform's script sets is kept. */
  iframeTitle?: string;
  /** Fires once the platform has rendered the post. */
  onLoad?: () => void;
  /** Fires on invalid input, script load failure or init timeout. */
  onError?: (error: Error) => void;
};

export type FrameProps = SharedProps & {
  /** A fixed height in pixels, instead of the embed's aspect ratio. */
  height?: number;
  /** The embed is at most this tall, in pixels: it narrows to keep its aspect ratio. */
  maxHeight?: number;
  /**
   * A play button stands in for the player, which loads and plays only when it is tapped. For
   * YouTube, TikTok, Facebook video iframes, Vimeo, Twitch, Kick and Streamable; the other
   * embeds ignore it. Default `false`.
   */
  facade?: boolean;
  /** The facade's image. Default: YouTube's poster of the video; none for other platforms. */
  poster?: string;
};

export { lookupMessage, resolveEmbed } from '../core/resolve';
export { optionsWithout, playerParams, query } from '../core/params';
