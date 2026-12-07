import {
  FACADE_STYLE,
  ICON_CIRCLE,
  ICON_SIZE,
  ICON_TRIANGLE,
  POSTER_STYLE,
  RAISED_STYLE,
} from '../core/facade';

type FacadeProps = {
  /** The player's title, as the button's name. */
  title: string;
  /** The platform's name, shown without a poster. */
  label: string;
  poster?: string;
  /** Without it, the facade is a picture that stays until the player loads. */
  onPlay?: () => void;
};

export function Facade({ title, label, poster, onPlay }: FacadeProps) {
  const content = (
    <>
      {poster !== undefined && (
        <img
          src={poster}
          alt=""
          loading="lazy"
          decoding="async"
          style={POSTER_STYLE}
        />
      )}
      {onPlay && (
        <svg
          aria-hidden="true"
          width={ICON_SIZE}
          height={ICON_SIZE}
          viewBox={`0 0 ${String(ICON_SIZE)} ${String(ICON_SIZE)}`}
          style={RAISED_STYLE}
        >
          <circle
            cx={ICON_SIZE / 2}
            cy={ICON_SIZE / 2}
            r={ICON_SIZE / 2}
            fill={ICON_CIRCLE}
          />
          <path d={ICON_TRIANGLE} fill="#fff" />
        </svg>
      )}
      {poster === undefined && <span style={RAISED_STYLE}>{label}</span>}
    </>
  );
  return onPlay ? (
    <button
      type="button"
      aria-label={title}
      style={{ ...FACADE_STYLE, cursor: 'pointer' }}
      onClick={onPlay}
    >
      {content}
    </button>
  ) : (
    <div aria-hidden="true" style={FACADE_STYLE}>
      {content}
    </div>
  );
}
