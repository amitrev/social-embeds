import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SocialEmbed } from '../../src';
import { planEmbed } from '../../src/core/plan-embed';
import { SocialEmbedElement } from '../../src/element';
import { parseEmbed } from '../../src/parser';
import fbReel from '../fixtures/facebook/video-iframe-reel.html?raw';
import xCode from '../fixtures/x/oembed-basic.html?raw';
import { installObserver, lastObserver } from '../components/helpers';
import type { LoadPlatformScript } from '../loader/helpers';

const loadPlatformScript = vi.hoisted(() =>
  vi.fn<LoadPlatformScript>(() => new Promise(() => {})),
);
vi.mock('../../src/loader/platform-scripts', async () =>
  (await import('../loader/helpers')).mockPlatformScripts(loadPlatformScript),
);

const fixtures = import.meta.glob<string>('../fixtures/**/*.html', {
  query: '?raw',
  import: 'default',
  eager: true,
});

const YOUTUBE = 'https://www.youtube.com/watch?v=jNQXAC9IVRw';
const POSTER = 'https://i.ytimg.com/vi/jNQXAC9IVRw/hqdefault.jpg';
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

function create(attributes: Record<string, string>): SocialEmbedElement {
  const element = document.createElement('social-embed');
  for (const [name, value] of Object.entries(attributes))
    element.setAttribute(name, value);
  document.body.append(element);
  return element;
}

beforeEach(() => {
  installObserver();
});

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
  vi.unstubAllGlobals();
});

describe('<social-embed facade>', () => {
  it('shows a play button over the poster and loads nothing, even eager', () => {
    const element = create({ url: YOUTUBE, facade: '', eager: '' });
    expect(FakeObserverCount()).toBe(0);
    expect(element.querySelector('iframe')).toBeNull();
    const button = element.querySelector('button');
    expect(button?.getAttribute('aria-label')).toBe('YouTube video player');
    expect(button?.querySelector('img')?.getAttribute('src')).toBe(POSTER);
  });

  it('loads the playing player on a tap, focuses it, and keeps the poster until it loads', async () => {
    const element = create({ url: YOUTUBE, facade: '' });
    const loads = vi.fn();
    element.addEventListener('load', loads);
    element.querySelector('button')?.click();
    const iframe = element.querySelector('iframe');
    expect(iframe?.getAttribute('src')).toBe(
      'https://www.youtube.com/embed/jNQXAC9IVRw?autoplay=1',
    );
    expect(document.activeElement).toBe(iframe);
    expect(element.querySelector('button')).toBeNull();
    expect(element.querySelector(`img[src="${POSTER}"]`)).not.toBeNull();

    iframe?.dispatchEvent(new Event('load'));
    await flush();
    expect(loads).toHaveBeenCalledOnce();
    expect(element.querySelector('img')).toBeNull();
  });

  it('renames the button with iframe-title, and starts over for a new poster', () => {
    const element = create({ url: YOUTUBE, facade: '' });
    const first = element.querySelector('button');
    element.setAttribute('iframe-title', 'Видео');
    expect(first?.getAttribute('aria-label')).toBe('Видео');
    expect(element.querySelector('button')).toBe(first);

    element.poster = 'https://example.com/p.jpg';
    expect(element.getAttribute('poster')).toBe('https://example.com/p.jpg');
    expect(element.querySelector('img')?.getAttribute('src')).toBe(
      'https://example.com/p.jpg',
    );
  });

  it('reflects the facade property as a boolean attribute', () => {
    const element = create({ url: YOUTUBE });
    expect(element.facade).toBe(false);
    element.facade = true;
    expect(element.getAttribute('facade')).toBe('');
    expect(element.querySelector('button')).not.toBeNull();
    element.setAttribute('facade', 'false');
    expect(element.facade).toBe(false);
    expect(element.querySelector('button')).toBeNull();
  });

  it('is ignored by script embeds', () => {
    const element = create({ facade: '', eager: '' });
    element.html = xCode;
    expect(element.querySelector('button')).toBeNull();
    expect(element.querySelector('blockquote')).not.toBeNull();
  });

  it('loads as usual near the viewport without facade', () => {
    const element = create({ url: YOUTUBE });
    lastObserver().enter();
    expect(element.querySelector('iframe')).not.toBeNull();
  });
});

function FakeObserverCount(): number {
  return (
    globalThis.IntersectionObserver as unknown as { instances: unknown[] }
  ).instances.length;
}

type Facade = {
  name: string | null;
  poster: string | null;
  text: string | null;
  iframe: null | { src: string | null; title: string | null };
};

function describeFacade(root: Element): Facade {
  const button = root.querySelector('button');
  return {
    name: button?.getAttribute('aria-label') ?? null,
    poster: button?.querySelector('img')?.getAttribute('src') ?? null,
    text: button?.textContent ?? null,
    iframe: null,
  };
}

function tapped(root: Element): Facade['iframe'] {
  const iframe = root.querySelector('iframe');
  return iframe
    ? { src: iframe.getAttribute('src'), title: iframe.getAttribute('title') }
    : null;
}

// The hotnews.bg reel: Facebook's Embed dialog with "Include full post" off.
const fbReelWithoutText = fbReel
  .replace('show_text=true', 'show_text=false')
  .replace('height="591"', 'height="476"');

const players = [
  ...Object.entries(fixtures),
  ['facebook reel without its text', fbReelWithoutText] as const,
].filter(([, html]) => {
  const embed = parseEmbed(html);
  if (!embed) return false;
  const plan = planEmbed(embed);
  return plan.kind === 'iframe' && plan.play !== undefined;
});

describe('facade parity', () => {
  it('covers each player platform', () => {
    expect(
      new Set(players.map(([, html]) => parseEmbed(html)?.platform)),
    ).toEqual(
      new Set([
        'youtube',
        'tiktok',
        'facebook',
        'vimeo',
        'twitch',
        'kick',
        'streamable',
      ]),
    );
  });

  it.each(players)('matches React for %s', async (_, html) => {
    const { container } = render(<SocialEmbed html={html} facade />);
    await act(flush);
    const react = describeFacade(container);
    fireEvent.click(container.querySelector('button') as Element);
    react.iframe = tapped(container);

    const element = create({ facade: '' });
    element.html = html;
    await flush();
    const own = describeFacade(element);
    element.querySelector('button')?.click();
    own.iframe = tapped(element);

    expect(react.name).not.toBeNull();
    expect(own).toEqual(react);
  });
});
