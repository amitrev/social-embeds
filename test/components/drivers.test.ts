import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  facebookDriver,
  hasDrawnFrame,
  instagramDriver,
  pinterestDriver,
  threadsDriver,
  xDriver,
} from '../../src/core/drivers';

const page = window as unknown as Record<string, unknown>;
let container: HTMLDivElement;

beforeEach(() => {
  container = document.createElement('div');
  document.body.append(container);
});

afterEach(() => {
  for (const name of ['twttr', 'instgrm', 'FB', 'PinUtils'])
    Reflect.deleteProperty(window, name);
  document.body.replaceChildren();
});

describe('xDriver', () => {
  function fakeTwttr() {
    const handlers = new Set<(event: { target?: unknown }) => void>();
    const twttr = {
      widgets: { load: vi.fn() },
      events: {
        bind: (_: string, handler: (event: { target?: unknown }) => void) =>
          handlers.add(handler),
        unbind: (_: string, handler: (event: { target?: unknown }) => void) =>
          handlers.delete(handler),
      },
      fire: (target: unknown) => {
        for (const handler of handlers) handler({ target });
      },
      handlers,
    };
    page.twttr = twttr;
    return twttr;
  }

  it('loads the widgets in the container and finishes on its "rendered" event', () => {
    const twttr = fakeTwttr();
    const done = vi.fn();
    const stop = xDriver.render(container, done);
    expect(twttr.widgets.load).toHaveBeenCalledWith(container);

    twttr.fire(document.body);
    expect(done).not.toHaveBeenCalled();
    const widget = document.createElement('div');
    container.append(widget);
    twttr.fire(widget);
    expect(done).toHaveBeenCalled();

    stop();
    expect(twttr.handlers.size).toBe(0);
  });

  it('adds the twitter-tweet class just before loading the widgets (D39)', () => {
    const twttr = fakeTwttr();
    const blockquote = document.createElement('blockquote');
    container.append(blockquote);
    twttr.widgets.load.mockImplementation(() => {
      expect(blockquote.className).toBe('twitter-tweet');
    });
    xDriver.render(container, vi.fn());
    expect(twttr.widgets.load).toHaveBeenCalled();
  });

  it('also finishes when an iframe in the container gets a height', async () => {
    fakeTwttr();
    const done = vi.fn();
    xDriver.render(container, done);
    const iframe = document.createElement('iframe');
    iframe.style.height = '0px';
    container.append(iframe);
    await Promise.resolve();
    expect(done).not.toHaveBeenCalled();
    iframe.style.height = '250px';
    await vi.waitFor(() => {
      expect(done).toHaveBeenCalled();
    });
  });
});

describe('instagramDriver and threadsDriver', () => {
  it('Instagram: processes embeds and finishes on instagram-media-rendered', async () => {
    const process = vi.fn();
    page.instgrm = { Embeds: { process } };
    const done = vi.fn();
    instagramDriver.render(container, done);
    expect(process).toHaveBeenCalled();

    const iframe = document.createElement('iframe');
    iframe.className = 'instagram-media';
    container.append(iframe);
    await Promise.resolve();
    expect(done).not.toHaveBeenCalled();
    iframe.classList.add('instagram-media-rendered');
    await vi.waitFor(() => {
      expect(done).toHaveBeenCalled();
    });
  });

  it('Threads: finishes once its blockquote has been replaced by the iframe', async () => {
    page.instgrm = { Embeds: { process: vi.fn() } };
    const blockquote = document.createElement('blockquote');
    container.append(blockquote);
    const done = vi.fn();
    threadsDriver.render(container, done);

    container.prepend(document.createElement('iframe'));
    await Promise.resolve();
    expect(done).not.toHaveBeenCalled();
    blockquote.remove();
    await vi.waitFor(() => {
      expect(done).toHaveBeenCalled();
    });
  });

  it('adds the class once, so a retry does not undo what embed.js registered (D39)', () => {
    const process = vi.fn();
    page.instgrm = { Embeds: { process } };
    const blockquote = document.createElement('blockquote');
    container.append(blockquote);
    process.mockImplementationOnce(() => {
      expect(blockquote.className).toBe('text-post-media');
      // What embed.js does when it takes the blockquote on.
      blockquote.className = 'text-post-media-registered';
    });
    threadsDriver.render(container, vi.fn());
    threadsDriver.render(container, vi.fn());
    expect(process).toHaveBeenCalledTimes(2);
    expect(blockquote.className).toBe('text-post-media-registered');
  });

  it('keeps a second copy of the post when the first one reports its height again', async () => {
    // What embed.js does: an iframe per blockquote, linked by the blockquote's id, and on
    // every height message it removes the element with that id.
    const frames: HTMLIFrameElement[] = [];
    page.instgrm = {
      Embeds: {
        process: () => {
          for (const blockquote of [
            ...document.getElementsByClassName('text-post-media'),
          ]) {
            const iframe = document.createElement('iframe');
            iframe.setAttribute('data-text-app-payload-id', blockquote.id);
            blockquote.before(iframe);
            blockquote.className = 'text-post-media-registered';
            frames.push(iframe);
          }
        },
      },
    };
    const reportHeight = (iframe: HTMLIFrameElement | undefined) => {
      const id = iframe?.getAttribute('data-text-app-payload-id') ?? '';
      document.getElementById(id)?.remove();
    };
    const markup = '<blockquote id="ig-tp-Df5MmLBm0O7"></blockquote>';
    const second = document.createElement('div');
    container.innerHTML = markup;
    second.innerHTML = markup;
    document.body.append(second);

    const first = vi.fn();
    threadsDriver.render(container, first);
    reportHeight(frames[0]);
    reportHeight(frames[0]);
    await vi.waitFor(() => {
      expect(first).toHaveBeenCalled();
    });
    expect(second.querySelector('blockquote')).not.toBeNull();

    const done = vi.fn();
    threadsDriver.render(second, done);
    reportHeight(frames[1]);
    await vi.waitFor(() => {
      expect(done).toHaveBeenCalled();
    });
  });

  it('gives the blockquote its own id once, so a retry keeps the one embed.js linked', () => {
    const process = vi.fn();
    page.instgrm = { Embeds: { process } };
    container.innerHTML = '<blockquote id="ig-tp-Df5MmLBm0O7"></blockquote>';
    const blockquote = container.querySelector('blockquote');
    process.mockImplementationOnce(() => {
      if (blockquote) blockquote.className = 'text-post-media-registered';
    });
    threadsDriver.render(container, vi.fn());
    const id = blockquote?.id;
    expect(id).toMatch(/^ig-tp-Df5MmLBm0O7-/);
    threadsDriver.render(container, vi.fn());
    expect(blockquote?.id).toBe(id);
  });

  it('throws when instgrm.Embeds.process is missing', () => {
    expect(() => threadsDriver.render(container, vi.fn())).toThrow(
      'social-embeds: instgrm.Embeds.process is missing',
    );
  });
});

describe('facebookDriver', () => {
  it('parses inside the container and finishes on the parse callback', () => {
    const parse = vi.fn((_: Element, callback?: () => void) => callback?.());
    page.FB = { XFBML: { parse } };
    const done = vi.fn();
    facebookDriver('en_US').render(container, done);
    expect(parse).toHaveBeenCalledWith(container, done);
    expect(done).toHaveBeenCalled();
  });

  it('initialises an SDK the host loaded without a version, then parses again', () => {
    let initialised = false;
    const parse = vi.fn(() => {
      if (!initialised) throw new Error('init not called with valid version');
    });
    const init = vi.fn(() => (initialised = true));
    page.FB = { init, XFBML: { parse } };
    facebookDriver('en_US').render(container, vi.fn());
    expect(init).toHaveBeenCalledWith({ xfbml: false, version: 'v26.0' });
    expect(parse).toHaveBeenCalledTimes(2);
  });

  it('rethrows other errors and reuses one driver per locale', () => {
    page.FB = {
      XFBML: {
        parse: () => {
          throw new Error('boom');
        },
      },
    };
    expect(() => facebookDriver('en_US').render(container, vi.fn())).toThrow(
      'boom',
    );
    expect(facebookDriver('bg_BG')).toBe(facebookDriver('bg_BG'));
  });
});

describe('pinterestDriver', () => {
  it('adds data-pin-do just before building the container, and finishes on the drawn pin (D39, D51)', async () => {
    const anchor = document.createElement('a');
    anchor.href = 'https://www.pinterest.com/pin/424605071145752542/';
    container.append(anchor);
    const build = vi.fn((element: Element) => {
      expect(element).toBe(container);
      expect(anchor.getAttribute('data-pin-do')).toBe('embedPin');
    });
    page.PinUtils = { build };
    const done = vi.fn();
    const stop = pinterestDriver.render(container, done);
    expect(build).toHaveBeenCalledTimes(1);
    expect(done).not.toHaveBeenCalled();

    const pin = document.createElement('span');
    pin.setAttribute('data-pin-id', '424605071145752542');
    anchor.replaceWith(pin);
    await vi.waitFor(() => {
      expect(done).toHaveBeenCalled();
    });
    stop();
  });

  it('throws when PinUtils.build is missing, so the embed retries', () => {
    expect(() => pinterestDriver.render(container, vi.fn())).toThrow(
      'social-embeds: PinUtils.build is missing',
    );
  });
});

describe('hasDrawnFrame', () => {
  function frame(rectHeight: number, clientHeight: number) {
    const iframe = document.createElement('iframe');
    iframe.getBoundingClientRect = () => ({ height: rectHeight }) as DOMRect;
    Object.defineProperty(iframe, 'clientHeight', { value: clientHeight });
    container.append(iframe);
  }

  it('counts a frame with a content height', () => {
    frame(300, 300);
    expect(hasDrawnFrame(container)).toBe(true);
  });

  it('ignores a 0 px frame whose height is only its border, as embed.js leaves a broken post', () => {
    frame(2, 0);
    expect(hasDrawnFrame(container)).toBe(false);
  });
});
