import type { ScriptPlan } from './plan';

// A script embed's box until the platform renders it, the same in React and in the element
// (docs/decisions.md D128).

export type Reserve = { minHeight: number } | { aspectRatio: string };

/** Never both: a min-height would let content taller than the aspect ratio overflow the box. */
export function reserveOf(
  placeholderHeight: number | undefined,
  { minHeight, ratio }: Pick<ScriptPlan, 'minHeight' | 'ratio'>,
): Reserve {
  if (placeholderHeight === undefined && ratio)
    return { aspectRatio: `${String(ratio.width)} / ${String(ratio.height)}` };
  return { minHeight: placeholderHeight ?? minHeight };
}

/** The platform markup grows past the reserve instead of stacking above the skeleton. */
export function holdingStyle(reserve: Reserve) {
  return { position: 'relative', isolation: 'isolate', ...reserve } as const;
}

/** Fills the box behind the platform markup. */
export const SKELETON_BEHIND_STYLE = {
  position: 'absolute',
  inset: '0',
  zIndex: '-1',
  background: 'rgba(128, 128, 128, 0.12)', // visible on light and dark pages
} as const;
