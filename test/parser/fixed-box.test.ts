import { describe, expect, it } from 'vitest';
import { planEmbed } from '../../src/core/plan-embed';
import { hasFixedBox, parseEmbed, type ParsedEmbed } from '../../src/parser';
import { platforms } from '../../src/parser/platforms';
import fbPostIframe from '../fixtures/facebook/post-iframe.html?raw';
import fbReel from '../fixtures/facebook/video-iframe-reel.html?raw';
import fbVideoSdk from '../fixtures/facebook/video-sdk-docs.html?raw';
import instagram from '../fixtures/instagram/post-captioned.html?raw';
import tiktok from '../fixtures/tiktok/webapp-share-player.html?raw';
import x from '../fixtures/x/oembed-basic.html?raw';
import youtube from '../fixtures/youtube/share.html?raw';

const fixtures = import.meta.glob<string>('../fixtures/**/*.html', {
  query: '?raw',
  import: 'default',
  eager: true,
});

// The hotnews.bg reel: Facebook's Embed dialog with "Include full post" off.
const fbReelWithoutText = fbReel
  .replace('show_text=true', 'show_text=false')
  .replace('height="591"', 'height="476"');

function parsed(html: string): ParsedEmbed {
  const embed = parseEmbed(html);
  if (!embed) throw new Error('not an embed');
  return embed;
}

/** An iframe that keeps the box it starts with, as the components render it. */
function planned(embed: ParsedEmbed): boolean {
  const plan = planEmbed(embed);
  return plan.kind === 'iframe' && plan.messageHeight === undefined;
}

// Embeds the components render: a plan error renders nothing, so it has no box.
const inputs = [
  ...Object.entries(fixtures),
  ['facebook reel without its text', fbReelWithoutText] as const,
].flatMap(([name, html]) => {
  const embed = parseEmbed(html);
  return embed && planEmbed(embed).kind !== 'error'
    ? [[name, embed] as const]
    : [];
});

describe('hasFixedBox', () => {
  it.each(inputs)('agrees with the plan for %s', (_, embed) => {
    expect(hasFixedBox(embed)).toBe(planned(embed));
  });

  it('is checked against embed code of every platform', () => {
    expect(new Set(inputs.map(([, embed]) => embed.platform))).toEqual(
      new Set(platforms.map((parser) => parser.platform)),
    );
  });

  it('is true for players sized by their aspect ratio', () => {
    expect(hasFixedBox(parsed(tiktok))).toBe(true);
    expect(hasFixedBox(parsed(youtube))).toBe(true);
    expect(hasFixedBox(parsed(fbReelWithoutText))).toBe(true);
  });

  it('is false for posts that size themselves once loaded', () => {
    expect(hasFixedBox(parsed(instagram))).toBe(false);
    expect(hasFixedBox(parsed(x))).toBe(false);
    expect(hasFixedBox(parsed(fbPostIframe))).toBe(false);
    expect(hasFixedBox(parsed(fbReel))).toBe(false);
    // Without a size, a video without its text still goes to the SDK (docs/decisions.md D45).
    expect(hasFixedBox(parsed(fbVideoSdk))).toBe(false);
  });
});
