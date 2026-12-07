import type { ParsedEmbed, Platform } from './types';

// Sized once loaded by the platform's script or the frame's height messages. A new platform is
// checked against its plan by test/parser/fixed-box.test.ts.
const SELF_SIZING: ReadonlySet<Platform> = /* @__PURE__ */ new Set<Platform>([
  'x',
  'instagram',
  'threads',
  'pinterest',
  'bluesky',
  'imgur',
  'reddit',
  'strava',
  'telegram',
  'truthsocial',
  'tumblr',
]);

/**
 * Whether the embed renders in a box whose size is known before it loads: an iframe sized by
 * its aspect ratio or a fixed height. Such an embed can load lazily, as it scrolls into view,
 * without shifting the page. False for posts that size themselves once loaded, with the
 * platform's script or the frame's height messages. Describes `<SocialEmbed>` with no host
 * options; a generic iframe (`parseIframe`) always has a fixed box.
 */
export function hasFixedBox(embed: ParsedEmbed): boolean {
  // Only these two inputs skip the SDK (facebookPlan, docs/decisions.md D45).
  if (embed.platform === 'facebook')
    return (
      embed.variant === 'iframe' ||
      (embed.kind === 'video' &&
        embed.options.showText === false &&
        embed.size?.width !== undefined &&
        embed.size.height !== undefined)
    );
  return !SELF_SIZING.has(embed.platform);
}
