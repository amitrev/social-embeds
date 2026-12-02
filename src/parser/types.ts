export type Platform =
  | 'x'
  | 'instagram'
  | 'facebook'
  | 'threads'
  | 'tiktok'
  | 'youtube'
  | 'telegram'
  | 'snapchat'
  | 'linkedin'
  | 'reddit'
  | 'pinterest'
  | 'spotify'
  | 'vimeo'
  | 'twitch'
  | 'dailymotion'
  | 'bluesky'
  | 'soundcloud'
  | 'applemusic'
  | 'applepodcasts'
  | 'tumblr'
  | 'kick'
  | 'giphy'
  | 'truthsocial'
  | 'imgur'
  | 'tenor'
  | 'streamable'
  | 'strava'
  | 'flickr'
  | 'rumble';

export type ParsedEmbed = {
  platform: Platform;
  /** Facebook, Snapchat and Spotify have both; the other platforms have one. */
  kind: 'post' | 'video';
  /** The canonical post URL. */
  url: string;
  id: string;
  /** `sdk`: the platform's script renders it; `iframe`: the package builds the iframe. */
  variant: 'sdk' | 'iframe';
  options: Record<string, string | number | boolean>;
  /** Pixels, from embed code. */
  size?: { width?: number; height?: number };
  /** The blockquote's content, rebuilt from a whitelist; only from embed code. */
  fallbackHtml?: string;
};
