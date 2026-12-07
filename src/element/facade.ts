import {
  FACADE_STYLE,
  ICON_CIRCLE,
  ICON_SIZE,
  ICON_TRIANGLE,
  POSTER_STYLE,
  RAISED_STYLE,
} from '../core/facade';
import { applyStyle } from './dom';

const SVG = 'http://www.w3.org/2000/svg';

/** The same elements and inline styles as React's `<Facade>`. */
export function facade(
  title: string,
  label: string,
  poster: string | undefined,
  onPlay?: () => void,
): HTMLElement {
  const element = document.createElement(onPlay ? 'button' : 'div');
  applyStyle(element, FACADE_STYLE);
  if (element instanceof HTMLButtonElement && onPlay) {
    element.type = 'button';
    element.setAttribute('aria-label', title);
    element.style.cursor = 'pointer';
    element.addEventListener('click', onPlay);
  } else {
    element.setAttribute('aria-hidden', 'true');
  }
  if (poster !== undefined) {
    const image = document.createElement('img');
    image.src = poster;
    image.alt = '';
    image.loading = 'lazy';
    image.decoding = 'async';
    applyStyle(image, POSTER_STYLE);
    element.append(image);
  }
  if (onPlay) {
    const icon = document.createElementNS(SVG, 'svg');
    const size = String(ICON_SIZE);
    icon.setAttribute('aria-hidden', 'true');
    icon.setAttribute('width', size);
    icon.setAttribute('height', size);
    icon.setAttribute('viewBox', `0 0 ${size} ${size}`);
    applyStyle(icon, RAISED_STYLE);
    const circle = document.createElementNS(SVG, 'circle');
    const half = String(ICON_SIZE / 2);
    circle.setAttribute('cx', half);
    circle.setAttribute('cy', half);
    circle.setAttribute('r', half);
    circle.setAttribute('fill', ICON_CIRCLE);
    const path = document.createElementNS(SVG, 'path');
    path.setAttribute('d', ICON_TRIANGLE);
    path.setAttribute('fill', '#fff');
    icon.append(circle, path);
    element.append(icon);
  }
  if (poster === undefined) {
    const name = document.createElement('span');
    applyStyle(name, RAISED_STYLE);
    name.textContent = label;
    element.append(name);
  }
  return element;
}
