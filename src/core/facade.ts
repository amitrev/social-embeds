// The click-to-load facade's look, the same in React and in the element (docs/decisions.md D126).

/** Fills the player's box; a `<button>` before the tap, a `<div>` until the player loads. */
export const FACADE_STYLE = {
  position: 'absolute',
  inset: '0',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '8px',
  width: '100%',
  height: '100%',
  margin: '0',
  padding: '0',
  border: '0',
  overflow: 'hidden',
  background: '#111',
  color: '#fff',
  font: '14px/1.4 system-ui, sans-serif',
} as const;

export const POSTER_STYLE = {
  position: 'absolute',
  inset: '0',
  width: '100%',
  height: '100%',
  objectFit: 'cover',
} as const;

/** Above the poster. */
export const RAISED_STYLE = { position: 'relative' } as const;

export const ICON_SIZE = 64;
export const ICON_CIRCLE = 'rgba(0, 0, 0, 0.6)';
export const ICON_TRIANGLE = 'M26 20v24l20-12z';
