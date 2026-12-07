import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  FacebookEmbed,
  SocialEmbed,
  SpotifyEmbed,
  TikTokEmbed,
  TwitchEmbed,
  XEmbed,
  YouTubeEmbed,
} from '../../src';
import fbPost from '../fixtures/facebook/post-iframe.html?raw';
import fbReel from '../fixtures/facebook/video-iframe-reel.html?raw';
import tiktokShare from '../fixtures/tiktok/webapp-share-player.html?raw';
import xBasic from '../fixtures/x/oembed-basic.html?raw';
import { parseEmbed, type ParsedEmbed } from '../../src/parser';
import { installObserver, lastObserver } from './helpers';

const YOUTUBE = 'https://www.youtube.com/watch?v=jNQXAC9IVRw';
const POSTER = 'https://i.ytimg.com/vi/jNQXAC9IVRw/hqdefault.jpg';
const FB_REEL = fbReel
  .replace('show_text=true', 'show_text=false')
  .replace('height="591"', 'height="476"');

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
  vi.unstubAllGlobals();
});

describe('facade', () => {
  it('shows a play button over the poster and loads nothing, even near the viewport', () => {
    const { container } = render(<YouTubeEmbed url={YOUTUBE} facade />);
    lastObserver().enter();
    expect(container.querySelector('iframe')).toBeNull();
    const button = screen.getByRole('button', { name: 'YouTube video player' });
    expect(button.querySelector('img')?.getAttribute('src')).toBe(POSTER);
    expect(button.querySelector('img')?.getAttribute('loading')).toBe('lazy');
    const wrapper = container.firstElementChild as HTMLElement;
    expect(wrapper.style.aspectRatio).toBe('16 / 9');
  });

  it('loads the playing player on a tap, focuses it, and keeps the poster until it loads', () => {
    const onLoad = vi.fn();
    const { container } = render(
      <YouTubeEmbed url={YOUTUBE} facade onLoad={onLoad} />,
    );
    fireEvent.click(screen.getByRole('button'));
    const iframe = container.querySelector('iframe');
    expect(iframe?.getAttribute('src')).toBe(
      'https://www.youtube.com/embed/jNQXAC9IVRw?autoplay=1',
    );
    expect(document.activeElement).toBe(iframe);
    expect(screen.queryByRole('button')).toBeNull();
    expect(container.querySelector(`img[src="${POSTER}"]`)).not.toBeNull();
    expect(onLoad).not.toHaveBeenCalled();

    if (iframe) fireEvent.load(iframe);
    expect(onLoad).toHaveBeenCalledOnce();
    expect(container.querySelector('img')).toBeNull();
  });

  it('names the button with iframeTitle and uses the host poster', () => {
    render(
      <YouTubeEmbed
        url={YOUTUBE}
        facade
        poster="https://example.com/p.jpg"
        iframeTitle="Видео"
      />,
    );
    const button = screen.getByRole('button', { name: 'Видео' });
    expect(button.querySelector('img')?.getAttribute('src')).toBe(
      'https://example.com/p.jpg',
    );
  });

  it("shows the platform's name where there is no poster", () => {
    render(
      <TikTokEmbed
        url="https://www.tiktok.com/@tiktok/video/7704834703446117662"
        facade
      />,
    );
    const button = screen.getByRole('button', { name: 'TikTok video player' });
    expect(button.querySelector('img')).toBeNull();
    expect(button.textContent).toBe('TikTok');
  });

  it('applies the client src rewrite after the tap', () => {
    const { container } = render(
      <TwitchEmbed url="https://www.twitch.tv/twitch" facade />,
    );
    fireEvent.click(screen.getByRole('button'));
    expect(container.querySelector('iframe')?.getAttribute('src')).toBe(
      'https://player.twitch.tv/?channel=twitch&autoplay=true&parent=localhost',
    );
  });

  it('renders the button on the server', () => {
    const html = renderToString(<YouTubeEmbed url={YOUTUBE} facade />);
    expect(html).toContain('<button');
    expect(html).toContain(POSTER);
    expect(html).not.toContain('<iframe');
  });

  it('stands in for players from SocialEmbed and FacebookEmbed', () => {
    const { container } = render(
      <>
        <SocialEmbed html={tiktokShare} facade />
        <FacebookEmbed embed={parsed(FB_REEL)} facade />
      </>,
    );
    expect(screen.getAllByRole('button')).toHaveLength(2);
    expect(container.querySelector('iframe')).toBeNull();
  });

  it('is ignored by posts and players it cannot start', () => {
    const { container } = render(
      <>
        <SocialEmbed html={xBasic} facade poster="https://example.com/p.jpg" />
        <XEmbed url="https://x.com/jack/status/20" />
        <FacebookEmbed embed={parsed(fbPost)} facade />
        <SpotifyEmbed
          url="https://open.spotify.com/track/0LrHzQHk5gYGbMsoVbKDuS"
          facade
          lazy={false}
        />
      </>,
    );
    expect(screen.queryByRole('button')).toBeNull();
    expect(container.querySelector('[facade], [poster]')).toBeNull();
    expect(container.querySelector('iframe')).not.toBeNull();
  });
});

// Keeps the FB_REEL fixture honest: without facade it is the plain player iframe.
it('renders the Facebook reel fixture as an iframe without facade', () => {
  const { container } = render(
    <FacebookEmbed embed={parsed(FB_REEL)} lazy={false} />,
  );
  expect(container.querySelector('iframe')?.getAttribute('src')).toContain(
    'video.php',
  );
});
