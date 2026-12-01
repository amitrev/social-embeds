// The titles this module set, so a new one replaces them but never a title the script or host set.
const ours = /* @__PURE__ */ new WeakMap<Element, string>();

function retitle(container: Element, title: string): void {
  for (const iframe of container.querySelectorAll('iframe')) {
    const current = iframe.getAttribute('title');
    if (current === title) continue;
    if (current?.trim() && current !== ours.get(iframe)) continue;
    iframe.setAttribute('title', title);
    ours.set(iframe, title);
  }
}

/** `title`, unless it is missing or blank. */
export function titleOr(title: string | undefined, fallback: string): string {
  return title?.trim() ? title : fallback;
}

/**
 * Titles each iframe under `container` that has none, including ones a platform script adds or
 * replaces later (docs/decisions.md D119). Returns the cleanup.
 */
export function titleFrames(container: Element, title: string): () => void {
  retitle(container, title);
  const observer = new MutationObserver(() => {
    retitle(container, title);
  });
  observer.observe(container, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['title'],
  });
  return () => {
    observer.disconnect();
  };
}
