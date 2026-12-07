import { describe, expect, it } from 'vitest';
import type { IframePlan, Plan, PlanError } from '../../src/core/plan';
import { planEmbed } from '../../src/core/plan-embed';
import { facebookPlan } from '../../src/core/plans/facebook';
import { kickPlan } from '../../src/core/plans/kick';
import { streamablePlan } from '../../src/core/plans/streamable';
import { tiktokPlan } from '../../src/core/plans/tiktok';
import { twitchPlan } from '../../src/core/plans/twitch';
import { vimeoPlan } from '../../src/core/plans/vimeo';
import { youtubePlan } from '../../src/core/plans/youtube';
import { resolveEmbed } from '../../src/core/resolve';
import { parseEmbed, type ParsedEmbed, type Platform } from '../../src/parser';
import { parserFor } from '../../src/parser/platforms';
import fbReel from '../fixtures/facebook/video-iframe-reel.html?raw';
import tiktokShare from '../fixtures/tiktok/webapp-share-player.html?raw';

function embedOf(input: string, platform: Platform): ParsedEmbed {
  const parser = parserFor(platform);
  if (!parser) throw new Error(`no parser for ${platform}`);
  const parsed = input.startsWith('<') ? parseEmbed(input) : null;
  const { embed } = parsed
    ? resolveEmbed(undefined, parsed, parser)
    : resolveEmbed(input, undefined, parser);
  if (!embed) throw new Error(`${input} did not resolve`);
  return embed;
}

function iframe(plan: Plan | PlanError): IframePlan {
  if (plan.kind !== 'iframe') throw new Error('not an iframe plan');
  return plan;
}

const YOUTUBE = 'https://www.youtube.com/watch?v=jNQXAC9IVRw';

describe('play: the src a tap on the facade loads', () => {
  it('turns autoplay on for YouTube and names its poster', () => {
    expect(iframe(youtubePlan(embedOf(YOUTUBE, 'youtube'), {})).play).toEqual({
      src: 'https://www.youtube.com/embed/jNQXAC9IVRw?autoplay=1',
      poster: 'https://i.ytimg.com/vi/jNQXAC9IVRw/hqdefault.jpg',
    });
  });

  it('keeps the other parameters, and replaces an autoplay that is off', () => {
    const plan = iframe(
      youtubePlan(embedOf(YOUTUBE, 'youtube'), { start: 30, autoplay: false }),
    );
    expect(plan.src).toBe(
      'https://www.youtube.com/embed/jNQXAC9IVRw?autoplay=0&start=30',
    );
    expect(plan.play?.src).toBe(
      'https://www.youtube.com/embed/jNQXAC9IVRw?autoplay=1&start=30',
    );
  });

  it('has no poster for a YouTube playlist', () => {
    const list = 'PL0123456789abcdefghijklmnopqrstuv';
    const plan = iframe(
      youtubePlan(
        embedOf(`https://www.youtube.com/playlist?list=${list}`, 'youtube'),
        {},
      ),
    );
    expect(plan.play).toEqual({
      src: `https://www.youtube.com/embed/videoseries?list=${list}&autoplay=1`,
    });
  });

  it('keeps TikTok share code, which already autoplays', () => {
    const plan = iframe(tiktokPlan(embedOf(tiktokShare, 'tiktok'), {}));
    expect(plan.play).toEqual({ src: plan.src });
    expect(plan.src).toContain('autoplay=1');
  });

  it('turns autoplay on for a TikTok URL', () => {
    const embed = embedOf(
      'https://www.tiktok.com/@tiktok/video/7704834703446117662',
      'tiktok',
    );
    expect(iframe(tiktokPlan(embed, {})).play).toEqual({
      src: 'https://www.tiktok.com/player/v1/7704834703446117662?autoplay=1',
    });
  });

  it('adds autoplay to a Facebook video iframe', () => {
    const code = fbReel
      .replace('show_text=true', 'show_text=false')
      .replace('height="591"', 'height="476"');
    const plan = iframe(facebookPlan(embedOf(code, 'facebook'), {}));
    expect(plan.play).toEqual({ src: `${plan.src}&autoplay=true` });
  });

  it('keeps Vimeo’s start time after the query', () => {
    const plan = iframe(
      vimeoPlan(embedOf('https://vimeo.com/76979871', 'vimeo'), { t: '11s' }),
    );
    expect(plan.play).toEqual({
      src: 'https://player.vimeo.com/video/76979871?autoplay=1#t=11s',
    });
  });

  it('writes true for Twitch and Kick, and 1 for Streamable', () => {
    expect(
      iframe(twitchPlan(embedOf('https://www.twitch.tv/twitch', 'twitch'), {}))
        .play,
    ).toEqual({
      src: 'https://player.twitch.tv/?channel=twitch&autoplay=true',
    });
    expect(
      iframe(kickPlan(embedOf('https://kick.com/kick', 'kick'), {})).play,
    ).toEqual({ src: 'https://player.kick.com/kick?autoplay=true' });
    expect(
      iframe(
        streamablePlan(
          embedOf('https://streamable.com/lttg48', 'streamable'),
          {},
        ),
      ).play,
    ).toEqual({ src: 'https://streamable.com/e/lttg48?autoplay=1' });
  });

  it('is left out where the URL cannot start playback', () => {
    for (const [url, platform] of [
      ['https://open.spotify.com/track/0LrHzQHk5gYGbMsoVbKDuS', 'spotify'],
      ['https://www.facebook.com/facebook/posts/1710463914458955', 'facebook'],
      ['https://x.com/jack/status/20', 'x'],
    ] as const) {
      const plan = planEmbed(embedOf(url, platform));
      expect(plan.kind === 'iframe' ? plan.play : undefined).toBeUndefined();
    }
  });
});
