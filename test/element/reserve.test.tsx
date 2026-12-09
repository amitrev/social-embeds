import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SocialEmbed } from '../../src';
import '../../src/element';
import facebookReel from '../fixtures/facebook/video-iframe-reel.html?raw';
import instagramCode from '../fixtures/instagram/post-captioned.html?raw';
import xBasic from '../fixtures/x/oembed-basic.html?raw';
import {
  FakeIntersectionObserver,
  installObserver,
  lastObserver,
} from '../components/helpers';
import type { LoadPlatformScript } from '../loader/helpers';

const load = vi.hoisted(() =>
  vi.fn<LoadPlatformScript>(() => Promise.resolve()),
);
vi.mock('../../src/loader/platform-scripts', async () =>
  (await import('../loader/helpers')).mockPlatformScripts(load),
);

const page = window as unknown as Record<string, unknown>;
const TELEGRAM = 'https://t.me/telegram/83';
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

function create(attributes: Record<string, string>, html?: string) {
  const element = document.createElement('social-embed');
  for (const [name, value] of Object.entries(attributes))
    element.setAttribute(name, value);
  if (html !== undefined) element.html = html;
  document.body.append(element);
  return element;
}

/** React's container and the element both hold the wrapper as their first child. */
function wrapperOf(root: Element): HTMLElement {
  return root.firstElementChild as HTMLElement;
}

function boxOf(root: Element): HTMLElement {
  return wrapperOf(root).firstElementChild as HTMLElement;
}

beforeEach(() => {
  installObserver();
});

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
  vi.unstubAllGlobals();
  delete page.twttr;
});

describe('<social-embed placeholder-height>', () => {
  it("holds the platform's height around fallback content until the post renders", async () => {
    const handlers = new Set<(event: { target?: unknown }) => void>();
    page.twttr = {
      widgets: { load: vi.fn() },
      events: {
        bind: (_: string, handler: (event: { target?: unknown }) => void) =>
          handlers.add(handler),
        unbind: () => {},
      },
    };
    const element = create({ eager: '' }, xBasic);
    expect(boxOf(element).style.minHeight).toBe('250px');
    await flush();
    const widget = document.createElement('div');
    boxOf(element).firstElementChild?.append(widget);
    for (const handler of handlers) handler({ target: widget });
    expect(boxOf(element).style.minHeight).toBe('');
  });

  it('takes the attribute, and follows a change in place', () => {
    const element = create({ 'placeholder-height': '900' }, instagramCode);
    const box = boxOf(element);
    expect(box.style.minHeight).toBe('900px');
    element.placeholderHeight = '700px';
    expect(element.getAttribute('placeholder-height')).toBe('700px');
    expect(boxOf(element)).toBe(box);
    expect(box.style.minHeight).toBe('700px');
  });

  it('holds the height without fallback content, with the skeleton behind the markup', () => {
    const element = create({
      url: 'https://x.com/jack/status/20',
      'placeholder-height': '400',
    });
    const box = boxOf(element);
    expect(box.style.minHeight).toBe('400px');
    expect(box.style.position).toBe('relative');
    expect(box.style.isolation).toBe('isolate');
    const skeleton = box.lastElementChild as HTMLElement;
    expect(skeleton.getAttribute('aria-hidden')).toBe('true');
    expect(skeleton.style.position).toBe('absolute');
    expect(skeleton.style.zIndex).toBe('-1');
  });

  it("replaces a frame's starting height", () => {
    const element = create({ url: TELEGRAM, 'placeholder-height': '700' });
    expect(wrapperOf(element).style.height).toBe('700px');
  });
});

describe('<social-embed root-margin>', () => {
  it('sets how near script and iframe embeds start', () => {
    create({ 'root-margin': '1000px 0px' }, xBasic);
    expect(lastObserver().options?.rootMargin).toBe('1000px 0px');
    create({
      url: 'https://www.youtube.com/watch?v=jNQXAC9IVRw',
      'root-margin': '0px 0px 150% 0px',
    });
    expect(lastObserver().options?.rootMargin).toBe('0px 0px 150% 0px');
  });

  it("keeps 200 px for an eager frame's timeout, as React does", () => {
    create({
      url: 'https://www.youtube.com/watch?v=jNQXAC9IVRw',
      eager: '',
      'root-margin': '1000px 0px',
    });
    expect(
      FakeIntersectionObserver.instances.map((o) => o.options?.rootMargin),
    ).toEqual(['200px 0px']);
  });
});

describe('reserve parity', () => {
  const cases = [
    ['Instagram with fallback', { html: instagramCode }, undefined],
    ['Instagram, host height', { html: instagramCode }, 900],
    ['X with fallback', { html: xBasic }, undefined],
    ['X URL, host height', { url: 'https://x.com/jack/status/20' }, 400],
    ['Telegram frame', { url: TELEGRAM }, 700],
    ['a Facebook reel', { html: facebookReel }, undefined],
    ['a Facebook reel, host height', { html: facebookReel }, 900],
  ] as const;

  it.each(cases)('matches React for %s', async (_, source, height) => {
    const { container } = render(
      <SocialEmbed
        {...source}
        placeholderHeight={height}
        rootMargin="1000px 0px"
      />,
    );
    await act(flush);
    const reactMargin = lastObserver().options?.rootMargin;
    const react = [
      wrapperOf(container).style.height,
      boxOf(container).getAttribute('style'),
      boxOf(container).lastElementChild?.getAttribute('style'),
    ];

    const element = create(
      {
        'root-margin': '1000px 0px',
        ...(height === undefined
          ? {}
          : { 'placeholder-height': String(height) }),
        ...('url' in source ? { url: source.url } : {}),
      },
      'html' in source ? source.html : undefined,
    );
    await flush();
    const own = [
      wrapperOf(element).style.height,
      boxOf(element).getAttribute('style'),
      boxOf(element).lastElementChild?.getAttribute('style'),
    ];
    expect(own).toEqual(react);
    expect(lastObserver().options?.rootMargin).toBe(reactMargin);
  });
});
