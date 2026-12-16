import {
  FACEBOOK_SDK_VERSION,
  loadFacebook,
  loadInstagram,
  loadPinterest,
  loadThreads,
  loadX,
} from '../loader/platform-scripts';

// How each platform renders an embed and signals that it has: docs/decisions.md D32.
export type Driver = {
  load: () => Promise<void>;
  /** Returns a cleanup. May throw: the caller retries. */
  render: (container: HTMLElement, done: () => void) => () => void;
};

type Globals = {
  twttr?: {
    widgets?: { load?: (element?: Element) => unknown };
    events?: {
      bind?: (
        event: string,
        handler: (event: { target?: unknown }) => void,
      ) => void;
      unbind?: (
        event: string,
        handler: (event: { target?: unknown }) => void,
      ) => void;
    };
  };
  instgrm?: { Embeds?: { process?: () => void } };
  FB?: {
    init?: (options: { xfbml: boolean; version: string }) => void;
    XFBML?: { parse?: (element: Element, callback?: () => void) => void };
  };
  PinUtils?: { build?: (element: Element) => void };
};

const globals = () => window as unknown as Globals;

/** Thrown by `render` when another attempt cannot succeed. */
export class FinalError extends Error {}

/** After the final failure a frame with a height stays: the platform drew it (docs/decisions.md D124). */
export function hasDrawnFrame(container: Element): boolean {
  // clientHeight leaves out the border, which gives embed.js's 0 px frame a 2 px box.
  return [...container.querySelectorAll('iframe')].some(
    (iframe) => iframe.clientHeight > 0,
  );
}

function watch(
  container: HTMLElement,
  rendered: (container: HTMLElement) => boolean,
  done: () => void,
): () => void {
  if (rendered(container)) {
    done();
    return () => {};
  }
  const observer = new MutationObserver(() => {
    if (!rendered(container)) return;
    observer.disconnect();
    done();
  });
  observer.observe(container, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['class', 'style', 'height'],
  });
  return () => {
    observer.disconnect();
  };
}

// widgets.js and embed.js render every blockquote that has their class, anywhere on the
// page: the class is added only when this embed renders (docs/decisions.md D39).
function reveal(container: HTMLElement, className: string): void {
  const blockquote = container.querySelector('blockquote');
  if (blockquote && !blockquote.hasAttribute('class'))
    blockquote.classList.add(className);
}

function hasSizedIframe(container: HTMLElement): boolean {
  return [...container.querySelectorAll('iframe')].some(
    (iframe) => Number.parseFloat(iframe.style.height) > 0,
  );
}

export const xDriver: Driver = {
  load: () => loadX(),
  render(container, done) {
    const twttr = globals().twttr;
    // widgets.js fires "rendered" per widget; a sized iframe is the fallback signal.
    const onRendered = (event: { target?: unknown }) => {
      if (event.target instanceof Node && container.contains(event.target))
        done();
    };
    twttr?.events?.bind?.('rendered', onRendered);
    const stop = watch(container, hasSizedIframe, done);
    reveal(container, 'twitter-tweet');
    twttr?.widgets?.load?.(container);
    return () => {
      twttr?.events?.unbind?.('rendered', onRendered);
      stop();
    };
  },
};

// process() takes no container: it scans the document, which cannot see into a shadow root.
function inDocument(container: HTMLElement, label: string): void {
  if (container.getRootNode() !== document)
    throw new FinalError(
      `social-embeds: the ${label} embed cannot render inside a shadow root`,
    );
}

/** Instagram and Threads share `instgrm.Embeds.process()`, which renders both. */
function processEmbeds() {
  const process = globals().instgrm?.Embeds?.process;
  if (!process)
    throw new Error('social-embeds: instgrm.Embeds.process is missing');
  process();
}

export const instagramDriver: Driver = {
  load: () => loadInstagram(),
  render(container, done) {
    inDocument(container, 'Instagram');
    // embed.js marks the iframe "instagram-media-rendered" when the post has mounted.
    const stop = watch(
      container,
      (element) =>
        element.querySelector('iframe.instagram-media-rendered') !== null,
      done,
    );
    reveal(container, 'instagram-media');
    processEmbeds();
    return stop;
  },
};

let threadsIds = 0;

// embed.js removes the element with the blockquote's id on every height message, so another
// copy of the post must not share it (docs/decisions.md D122). Set before embed.js links it.
function ownId(container: HTMLElement): void {
  const blockquote = container.querySelector('blockquote');
  if (!blockquote?.id || blockquote.hasAttribute('class')) return;
  threadsIds += 1;
  blockquote.id = `${blockquote.id}-${String(threadsIds)}`;
}

export const threadsDriver: Driver = {
  load: () => loadThreads(),
  render(container, done) {
    inDocument(container, 'Threads');
    // embed.js removes the blockquote when the post has mounted.
    const stop = watch(
      container,
      (element) =>
        element.querySelector('iframe') !== null &&
        element.querySelector('blockquote') === null,
      done,
    );
    ownId(container);
    reveal(container, 'text-post-media');
    processEmbeds();
    return stop;
  },
};

const facebookDrivers = /* @__PURE__ */ new Map<string, Driver>();

export function facebookDriver(locale: string): Driver {
  let driver = facebookDrivers.get(locale);
  if (!driver) {
    driver = {
      load: () => loadFacebook(locale),
      render(container, done) {
        const fb = globals().FB;
        const parse = fb?.XFBML?.parse;
        if (!fb || !parse)
          throw new Error('social-embeds: FB.XFBML.parse is missing');
        const run = () => {
          parse(container, done);
        };
        try {
          run();
        } catch (error) {
          // A host-loaded SDK may never have been initialised (docs/decisions.md D26).
          if (
            !(error instanceof Error) ||
            !/init not called/.test(error.message)
          )
            throw error;
          fb.init?.({ xfbml: false, version: FACEBOOK_SDK_VERSION });
          run();
        }
        return () => {};
      },
    };
    facebookDrivers.set(locale, driver);
  }
  return driver;
}

export const pinterestDriver: Driver = {
  load: () => loadPinterest(),
  render(container, done) {
    const build = globals().PinUtils?.build;
    if (!build) throw new Error('social-embeds: PinUtils.build is missing');
    // pinit_main.js replaces the link with a span that carries the pin id.
    const stop = watch(
      container,
      (element) => element.querySelector('span[data-pin-id]') !== null,
      done,
    );
    // pinit_main.js builds every link with data-pin-do on the page when it loads, so the
    // attribute is added only when this embed renders (docs/decisions.md D39, D51).
    const link = container.querySelector('a');
    if (link && !link.hasAttribute('data-pin-do'))
      link.setAttribute('data-pin-do', 'embedPin');
    build(container);
    return stop;
  },
};
