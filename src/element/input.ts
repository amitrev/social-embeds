import type { FrameLayout } from '../core/layout';

export type Source = { html: string } | { url: string };

export type Input = {
  source: Source | null;
  layout: FrameLayout;
  eager: boolean;
  iframeTitle: string | undefined;
  facade: boolean;
  poster: string | undefined;
  rootMargin: string | undefined;
};

function number(value: string | null): number | undefined {
  if (value === null || value.trim() === '') return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}

/** A number, or a number with `px`. */
function pixels(value: string | null): number | undefined {
  return value === null ? undefined : number(value.trim().replace(/px$/i, ''));
}

function template(element: Element): HTMLTemplateElement | undefined {
  for (const child of element.children)
    if (child instanceof HTMLTemplateElement) return child;
  return undefined;
}

/** A boolean attribute, except that `"false"`, as Vue and Svelte write it before define, is off. */
export function isOn(element: Element, name: 'eager' | 'facade'): boolean {
  const value = element.getAttribute(name);
  return value !== null && value !== 'false';
}

/** The `html` property, else the `html` attribute, else the first `<template>` child, else the `url` attribute. */
export function readInput(element: Element, html: string | null): Input {
  const content =
    html ?? element.getAttribute('html') ?? template(element)?.innerHTML;
  const url = element.getAttribute('url');
  const width = element.getAttribute('width');
  return {
    source:
      content !== undefined ? { html: content } : url === null ? null : { url },
    layout: {
      width: number(width) ?? (width?.trim() ? width : undefined),
      maxWidth: pixels(element.getAttribute('max-width')),
      height: pixels(element.getAttribute('height')),
      maxHeight: pixels(element.getAttribute('max-height')),
      placeholderHeight: pixels(element.getAttribute('placeholder-height')),
    },
    eager: isOn(element, 'eager'),
    iframeTitle: element.getAttribute('iframe-title') ?? undefined,
    facade: isOn(element, 'facade'),
    poster: element.getAttribute('poster') ?? undefined,
    rootMargin: element.getAttribute('root-margin') ?? undefined,
  };
}
