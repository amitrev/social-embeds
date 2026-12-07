import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  InstagramEmbed,
  SocialEmbed,
  TelegramEmbed,
  XEmbed,
  YouTubeEmbed,
} from '../../src';
import { parseEmbed, type ParsedEmbed } from '../../src/parser';
import instagramCode from '../fixtures/instagram/post-captioned.html?raw';
import xBasic from '../fixtures/x/oembed-basic.html?raw';
import type { LoadPlatformScript } from '../loader/helpers';
import { installObserver, lastObserver } from './helpers';

const load = vi.hoisted(() =>
  vi.fn<LoadPlatformScript>(() => Promise.resolve()),
);
vi.mock('../../src/loader/platform-scripts', async () =>
  (await import('../loader/helpers')).mockPlatformScripts(load),
);

const page = window as unknown as Record<string, unknown>;

function parsed(html: string): ParsedEmbed {
  const embed = parseEmbed(html);
  if (!embed) throw new Error('fixture did not parse');
  return embed;
}

/** The script embed's box inside its wrapper: the platform markup, then the skeleton. */
function layer(container: HTMLElement): HTMLElement {
  return container.firstElementChild?.firstElementChild as HTMLElement;
}

function fakeTwttr() {
  const handlers = new Set<(event: { target?: unknown }) => void>();
  page.twttr = {
    widgets: { load: vi.fn() },
    events: {
      bind: (_: string, handler: (event: { target?: unknown }) => void) =>
        handlers.add(handler),
      unbind: (_: string, handler: (event: { target?: unknown }) => void) =>
        handlers.delete(handler),
    },
  };
  return (target: unknown) => {
    act(() => {
      for (const handler of handlers) handler({ target });
    });
  };
}

beforeEach(() => {
  installObserver();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  delete page.twttr;
});

describe('placeholderHeight', () => {
  it("holds the platform's height around fallback content until the post renders", async () => {
    const fire = fakeTwttr();
    const { container } = render(<XEmbed embed={parsed(xBasic)} />);
    expect(layer(container).style.minHeight).toBe('250px');
    expect(container.textContent).toContain('just setting up my twttr');

    lastObserver().enter();
    await act(async () => {
      await Promise.resolve();
    });
    const widget = document.createElement('div');
    layer(container).firstElementChild?.append(widget);
    fire(widget);
    expect(layer(container).style.minHeight).toBe('');
  });

  it("takes the host's height for fallback content", () => {
    const { container } = render(
      <InstagramEmbed embed={parsed(instagramCode)} placeholderHeight={900} />,
    );
    expect(layer(container).style.minHeight).toBe('900px');
  });

  it("sets the skeleton's height without fallback content", () => {
    const { container } = render(
      <XEmbed url="https://x.com/jack/status/20" placeholderHeight={400} />,
    );
    expect(layer(container).style.minHeight).toBe('');
    expect(
      (layer(container).lastElementChild as HTMLElement).style.minHeight,
    ).toBe('400px');
  });

  it("replaces a frame's starting height until the frame reports one", () => {
    const { container } = render(
      <TelegramEmbed url="https://t.me/telegram/83" placeholderHeight={700} />,
    );
    expect((container.firstElementChild as HTMLElement).style.height).toBe(
      '700px',
    );
  });

  it('is ignored by a fixed box, and reaches no attribute', () => {
    const { container } = render(
      <YouTubeEmbed
        url="https://www.youtube.com/watch?v=jNQXAC9IVRw"
        placeholderHeight={700}
        rootMargin="1000px 0px"
      />,
    );
    const wrapper = container.firstElementChild as HTMLElement;
    expect(wrapper.style.height).toBe('');
    expect(wrapper.style.aspectRatio).toBe('16 / 9');
    expect(wrapper.getAttributeNames()).toEqual(['style']);
  });
});

describe('rootMargin', () => {
  it('sets how near the viewport a script embed starts', () => {
    render(
      <XEmbed url="https://x.com/jack/status/20" rootMargin="1000px 0px" />,
    );
    expect(lastObserver().options?.rootMargin).toBe('1000px 0px');
  });

  it('sets it for an iframe embed and through SocialEmbed', () => {
    render(
      <SocialEmbed
        url="https://www.youtube.com/watch?v=jNQXAC9IVRw"
        rootMargin="0px 0px 150% 0px"
      />,
    );
    expect(lastObserver().options?.rootMargin).toBe('0px 0px 150% 0px');
  });

  it('keeps 200 px by default', () => {
    render(<SocialEmbed html={instagramCode} placeholderHeight={800} />);
    expect(lastObserver().options?.rootMargin).toBe('200px 0px');
  });
});
