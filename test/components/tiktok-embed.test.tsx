import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TikTokEmbed } from '../../src';
import { FRAME_TIMEOUT_MS } from '../../src/core/timing';
import { parseEmbed, type ParsedEmbed } from '../../src/parser';
import player from '../fixtures/tiktok/oembed-player.html?raw';
import { installObserver, lastObserver } from './helpers';

const URL = 'https://www.tiktok.com/@tiktok/video/7704834703446117662';

function parsed(html: string): ParsedEmbed {
  const embed = parseEmbed(html);
  if (!embed) throw new Error('fixture did not parse');
  return embed;
}

beforeEach(() => {
  installObserver();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('TikTokEmbed', () => {
  it('renders the Embed Player for a post URL, 9:16 and at most 325px wide', () => {
    const { container } = render(<TikTokEmbed url={URL} lazy={false} />);
    const wrapper = container.firstElementChild as HTMLElement;
    expect(wrapper.style.aspectRatio).toBe('9 / 16');
    expect(wrapper.style.maxWidth).toBe('325px');
    const iframe = container.querySelector('iframe');
    expect(iframe?.getAttribute('src')).toBe(
      'https://www.tiktok.com/player/v1/7704834703446117662',
    );
    expect(iframe?.getAttribute('title')).toBe('TikTok video player');
  });

  it('takes iframeTitle as the player title, and keeps its own in errors', () => {
    vi.useFakeTimers();
    const onError = vi.fn();
    const { container } = render(
      <TikTokEmbed url={URL} iframeTitle="Видео в TikTok" onError={onError} />,
    );
    lastObserver().enter();
    expect(container.querySelector('iframe')?.getAttribute('title')).toBe(
      'Видео в TikTok',
    );
    expect(container.firstElementChild?.getAttributeNames()).toEqual(['style']);
    act(() => {
      vi.advanceTimersByTime(FRAME_TIMEOUT_MS);
    });
    expect(onError).toHaveBeenCalledWith(
      new Error('social-embeds: TikTok video player did not load'),
    );
  });

  it('keeps the player title for a blank iframeTitle', () => {
    const { container } = render(
      <TikTokEmbed url={URL} iframeTitle="" lazy={false} />,
    );
    expect(container.querySelector('iframe')?.getAttribute('title')).toBe(
      'TikTok video player',
    );
  });

  it('takes the narrower of maxWidth and the width maxHeight allows', () => {
    // 9:16 at most 400px tall is 225px wide, under the default 325px.
    const { container } = render(<TikTokEmbed url={URL} maxHeight={400} />);
    expect((container.firstElementChild as HTMLElement).style.maxWidth).toBe(
      '225px',
    );
  });

  it('rebuilds the oEmbed player code with its size and parameters', () => {
    const { container } = render(
      <TikTokEmbed embed={parsed(player)} lazy={false} />,
    );
    expect((container.firstElementChild as HTMLElement).style.aspectRatio).toBe(
      '325 / 578',
    );
    expect(container.querySelector('iframe')?.getAttribute('src')).toBe(
      'https://www.tiktok.com/player/v1/7704834703446117662?embed_from=oembed&music_info=1&description=1&autoplay=1&muted=1',
    );
  });

  it('lets props override embed code parameters', () => {
    const { container } = render(
      <TikTokEmbed
        embed={parsed(player)}
        lazy={false}
        musicInfo={false}
        progressBar={false}
        maxWidth={400}
      />,
    );
    expect((container.firstElementChild as HTMLElement).style.maxWidth).toBe(
      '400px',
    );
    expect(container.querySelector('iframe')?.getAttribute('src')).toBe(
      'https://www.tiktok.com/player/v1/7704834703446117662?embed_from=oembed&music_info=0&description=1&autoplay=1&muted=1&progress_bar=0',
    );
  });

  it('renders legacy blockquote embed code through the player', () => {
    const embed = parsed(
      `<blockquote class="tiktok-embed" cite="${URL}" data-video-id="7704834703446117662"><section></section></blockquote>`,
    );
    const { container } = render(<TikTokEmbed embed={embed} lazy={false} />);
    expect(container.querySelector('iframe')?.getAttribute('src')).toBe(
      'https://www.tiktok.com/player/v1/7704834703446117662',
    );
  });

  it('reports a short link, which cannot be resolved', () => {
    const onError = vi.fn();
    const { container } = render(
      <TikTokEmbed url="https://vm.tiktok.com/ZMabcdef/" onError={onError} />,
    );
    expect(container.innerHTML).toBe('');
    expect(onError).toHaveBeenCalledWith(
      new Error(
        'social-embeds: not a TikTok post URL: https://vm.tiktok.com/ZMabcdef/',
      ),
    );
  });
});
