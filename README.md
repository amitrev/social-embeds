# social-embeds

Turn social media embed code or post URLs into working React components.

Pasting a platform's embed code into `dangerouslySetInnerHTML` does not work in React: the `<script>` tag never runs, every embed adds the same script again, and nothing initialises after client-side navigation. `social-embeds` recognises the platform, reads the post and its options from the embed code, drops the `<script>` tag, loads each platform script once per page and asks the platform to render the post. Iframe-based platforms get a responsive `<iframe>` instead.

**[Live demo](https://amitrev.github.io/social-embeds/)**: every platform from embed code and post URLs, and a box for your own, running the released version.

- X, Instagram, Threads, Facebook, TikTok, YouTube, Telegram, Snapchat, LinkedIn, Reddit, Pinterest, Spotify, Vimeo, Twitch, Dailymotion, Bluesky, SoundCloud, Apple Music, Apple Podcasts, Tumblr, Kick, Giphy, Truth Social, Imgur, Tenor, Streamable, Strava, Flickr and Rumble, plus any other site's iframe embed code (see [Generic iframe embeds](#generic-iframe-embeds))
- React 19, Next.js App Router (Server Components, client navigation), or plain React
- Zero runtime dependencies, ESM only, typed
- No styling and no defaults beyond what the embed code or your props ask for

## Install

```sh
npm install social-embeds
```

`react` and `react-dom` 19 are peer dependencies.

## Quick start

```tsx
import { SocialEmbed } from 'social-embeds';

// Embed code, exactly as the platform's "Embed" dialog gave it
<SocialEmbed html={post.embedCode} />

// Or a post URL
<SocialEmbed url="https://x.com/jack/status/20" />
```

## Inputs: `html` vs `url`

There are two inputs, and they lead to the same component:

- **`html`**: the embed code from the platform's Embed dialog, stored as-is (for example in your CMS). It carries the post's options (theme, caption, start time, and so on), and for X, Instagram, Threads and some Facebook code it also carries **fallback content**: the post text, author and link inside the `<blockquote>`. That content is rendered on the server, so crawlers and visitors without JavaScript see it, and the platform script upgrades it in place.
- **`url`**: the post's address. A URL has no fallback content, so until the post has loaded the component shows a placeholder. This is a property of the input, not a limitation of the package. A URL carries no options either, except a YouTube start time (`t` or `start`), the privacy-enhanced host, Telegram's `single` and `comment`, a Vimeo start time (`#t=`) and a Twitch video's `t`.

Embed code is matched strictly: it must be one platform's own snippet, as the platform produced it. Extra wrappers, other markup or unknown scripts make it unrecognised (see [`fallback`](#unrecognised-embed-code)). The exceptions are Vimeo's, Dailymotion's and Streamable's own responsive wrappers, which hold the video's aspect ratio, and the script tag that Truth Social, Imgur, Tenor, Strava and Flickr put next to their markup. Embed code that no platform claims, but that holds one iframe, renders as a [generic iframe](#generic-iframe-embeds).

## Usage

### `<SocialEmbed>`

`<SocialEmbed>` takes `html` or `url` (never both) and renders the matching platform component.

```tsx
import { SocialEmbed } from 'social-embeds';

export function Embed({ code }: { code: string }) {
  return (
    <SocialEmbed
      html={code}
      maxWidth={560}
      onLoad={() => console.log('rendered')}
      onError={(error) => console.warn(error.message)}
    />
  );
}
```

It accepts the [shared props](#shared-props); `height` reaches only the iframe-based platforms. Platform options come from the embed code. To set them with props, use a platform component. `<SocialEmbed>` takes no Dailymotion Player ID, so it renders Dailymotion only from embed code that carries one (see [Dailymotion](#dailymotion)).

#### Unrecognised embed code

When `html` is neither a platform's embed code nor a [generic iframe](#generic-iframe-embeds), `<SocialEmbed>` calls `fallback` with the original string and renders what it returns. Without `fallback`, it renders nothing and calls `onError`.

```tsx
<SocialEmbed
  html={code}
  fallback={(html) => (
    // Only if your CMS sanitised this HTML upstream: social-embeds never does.
    <div dangerouslySetInnerHTML={{ __html: html }} />
  )}
/>
```

An unsupported URL never reaches `fallback`: nothing is rendered and `onError` names the URL.

Iframe code that no platform claims renders as a [generic iframe](#generic-iframe-embeds). Non-iframe code, and iframes that are rejected, reach `fallback`.

#### Only the platforms you use

`<SocialEmbed>` recognises every platform, so it adds about 27 KB gzipped to an app. `createSocialEmbed` makes one that recognises only the platforms you list, and a bundler leaves the others out:

```tsx
// app/social-embed.tsx
'use client';

import {
  createSocialEmbed,
  genericIframe,
  instagram,
  x,
  youtube,
} from 'social-embeds';

export const SocialEmbed = createSocialEmbed([
  youtube,
  x,
  instagram,
  genericIframe,
]);
```

JavaScript added to a page in a Next.js 16 production build, gzipped:

| Platforms                                         | Turbopack | webpack |
| ------------------------------------------------- | --------- | ------- |
| `youtube`                                         | 6 KB      | 7 KB    |
| `youtube`, `x`                                    | 9 KB      | 10 KB   |
| `youtube`, `x`, `instagram`, `facebook`, `tiktok` | 12 KB     | 13 KB   |
| the same five and `genericIframe`                 | 14 KB     | 15 KB   |
| every platform (`<SocialEmbed>`)                  | 27 KB     | 27 KB   |

- **A fixed list:** the list is set when the app is built, not per page, and a platform that is not in it is never recognised. If embed code comes from a CMS where editors can paste any platform, list every platform they use, add `genericIframe` and handle the rest with `fallback`, or use `<SocialEmbed>`. No list is chosen per page at runtime; in Next.js, see [Embed code from a CMS](#embed-code-from-a-cms) for two ways to load less.
- **Names:** each platform is exported under its id, as in `embed.platform`: `x`, `instagram`, `threads`, `facebook`, `tiktok`, `youtube`, `telegram`, `snapchat`, `linkedin`, `reddit`, `pinterest`, `spotify`, `vimeo`, `twitch`, `dailymotion`, `bluesky`, `soundcloud`, `applemusic`, `applepodcasts`, `tumblr`, `kick`, `giphy`, `truthsocial`, `imgur`, `tenor`, `streamable`, `strava`, `flickr` and `rumble`. `genericIframe` adds [generic iframe embeds](#generic-iframe-embeds). The order of the list does not matter.
- **The same component:** it takes the same props and renders exactly what `<SocialEmbed>` renders for the platforms it knows. Embed code of another platform goes to `fallback`, or to `onError` as `social-embeds: unrecognised embed code`; a URL of another platform is reported as `social-embeds: not a supported post URL: …`. A frame that a named platform serves never renders as a generic iframe, even when that platform is not in the list.
- **A client module:** call `createSocialEmbed` once, at the top of a module with `'use client'`, and import the component from there. In the Next.js App Router a Server Component cannot call it, because it comes from a client module; it can render the component it returns.

### Platform components

Each platform component takes a `url`, or an `embed` already parsed by [`social-embeds/parser`](#parser), plus the shared props and its own option props. Option props override options from the embed code.

A platform component bundles only its own platform's parser: in a Next.js 16 production build, under Turbopack or webpack, one component adds about 3 to 5.5 KB gzipped to a page (`FacebookEmbed` about 7 KB), against about 27 KB for `<SocialEmbed>`, which recognises every platform. A URL of another platform is reported as `social-embeds: not a {Platform} post URL: …`, and an `embed` of another platform as `social-embeds: expected a {Platform} embed, got {id}`.

```tsx
import {
  AppleMusicEmbed,
  ApplePodcastsEmbed,
  BlueskyEmbed,
  DailymotionEmbed,
  FacebookEmbed,
  FlickrEmbed,
  GenericIframeEmbed,
  GiphyEmbed,
  ImgurEmbed,
  InstagramEmbed,
  KickEmbed,
  LinkedInEmbed,
  PinterestEmbed,
  RedditEmbed,
  RumbleEmbed,
  SnapchatEmbed,
  SoundCloudEmbed,
  SpotifyEmbed,
  StravaEmbed,
  StreamableEmbed,
  TelegramEmbed,
  TenorEmbed,
  ThreadsEmbed,
  TikTokEmbed,
  TruthSocialEmbed,
  TumblrEmbed,
  TwitchEmbed,
  VimeoEmbed,
  XEmbed,
  YouTubeEmbed,
} from 'social-embeds';

<XEmbed url="https://x.com/jack/status/20" theme="dark" cards="hidden" />

<InstagramEmbed url="https://www.instagram.com/p/Df75lxnmIrF/" captioned />

<ThreadsEmbed url="https://www.threads.com/@instagram/post/Df5MmLBm0O7" theme="auto" />

<FacebookEmbed
  url="https://www.facebook.com/facebook/videos/10153231379946729/"
  locale="en_GB"
  showCaptions
/>

<TikTokEmbed
  url="https://www.tiktok.com/@tiktok/video/7704834703446117662"
  musicInfo={false}
  description={false}
/>

<YouTubeEmbed url="https://youtu.be/jNQXAC9IVRw?t=11" nocookie controls={false} />

<TelegramEmbed url="https://t.me/telegram/83" dark userpic={false} />

<SnapchatEmbed url="https://www.snapchat.com/@teamsnapchat" />

<LinkedInEmbed
  url="https://www.linkedin.com/feed/update/urn:li:ugcPost:7528828146767409153/"
  collapsed
  height={560}
/>

<RedditEmbed
  url="https://www.reddit.com/r/reddit/comments/11zso11/"
  theme="dark"
  locale="en-GB"
/>

<PinterestEmbed url="https://www.pinterest.com/pin/424605071145752542/" pinWidth="large" />

<SpotifyEmbed url="https://open.spotify.com/track/0LrHzQHk5gYGbMsoVbKDuS" theme={0} />

<VimeoEmbed url="https://vimeo.com/76979871" muted title={false} t="1m2s" />

<TwitchEmbed url="https://www.twitch.tv/videos/1816688726" autoplay={false} time="30s" />

<DailymotionEmbed
  url="https://www.dailymotion.com/video/x84sh87"
  playerId={process.env.NEXT_PUBLIC_DAILYMOTION_PLAYER_ID}
  mute
/>

<BlueskyEmbed
  url="https://bsky.app/profile/did:plc:z72i7hdynmk6r22z27h6tvur/post/3mxu3hsnebc2v"
  colorMode="dark"
/>

<SoundCloudEmbed url="https://soundcloud.com/forss/flickermood" visual={false} height={166} />

<AppleMusicEmbed url="https://music.apple.com/us/album/birds-of-oaks-bottom-piano-solos/1357820591?i=1357820597" />

<ApplePodcastsEmbed url="https://podcasts.apple.com/us/podcast/monument-valley-meet-the-developer/id947965068" />

<TumblrEmbed url="https://staff.tumblr.com/post/828009069026721792" />

<KickEmbed url="https://kick.com/kick" muted />

<GiphyEmbed url="https://giphy.com/gifs/originals-animation-kitten-logo-l41YlHs99JsSptZf2" maxWidth={480} />

<TruthSocialEmbed url="https://truthsocial.com/@truthsocial/posts/117529982042129746" />

<ImgurEmbed url="https://imgur.com/a/04b1CmA" context={false} />

<TenorEmbed url="https://tenor.com/view/happy-cat-day-gif-12328062661350661133" maxWidth={360} />

<StreamableEmbed url="https://streamable.com/lttg48" muted loop />

<StravaEmbed url="https://www.strava.com/routes/3247927232574435836" embedStyle="minimal" />

<FlickrEmbed url="https://www.flickr.com/photos/flickr/55618331478/" maxHeight={480} />

<RumbleEmbed html={code} />

<GenericIframeEmbed html={code} />
```

| Component                                                            | Option props                                                                                                                                                                                                                                                                                                                                                        |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `XEmbed`                                                             | `theme` (`'light'` \| `'dark'`), `conversation` (`'none'`), `cards` (`'hidden'`), `align` (`'left'` \| `'center'` \| `'right'`), `lang`, `dnt`                                                                                                                                                                                                                      |
| `InstagramEmbed`                                                     | `captioned`                                                                                                                                                                                                                                                                                                                                                         |
| `ThreadsEmbed`                                                       | `theme` (`'light'` \| `'dark'` \| `'auto'`)                                                                                                                                                                                                                                                                                                                         |
| `FacebookEmbed`                                                      | `locale` (SDK locale, default `'en_US'`), `showText`; videos also `allowfullscreen`, `autoplay`, `showCaptions`                                                                                                                                                                                                                                                     |
| `TikTokEmbed`                                                        | the [Embed Player](https://developers.tiktok.com/doc/embed-player) parameters: `controls`, `progressBar`, `playButton`, `volumeControl`, `fullscreenButton`, `timestamp`, `loop`, `autoplay`, `musicInfo`, `description`, `rel`, `nativeContextMenu`, `closedCaption`, `forceMuted`                                                                                 |
| `YouTubeEmbed`                                                       | the [player parameters](https://developers.google.com/youtube/player_parameters): `autoplay`, `ccLangPref`, `ccLoadPolicy`, `color`, `controls`, `disablekb`, `enablejsapi`, `end`, `fs`, `hl`, `ivLoadPolicy`, `list`, `listType`, `loop`, `origin`, `playlist`, `playsinline`, `rel`, `start`, `widgetReferrer`; plus `nocookie` (play from youtube-nocookie.com) |
| `TelegramEmbed`                                                      | the widget configurator's options: `userpic`, `color` (hex, no `#`), `dark`, `darkColor`                                                                                                                                                                                                                                                                            |
| `SnapchatEmbed`                                                      | none                                                                                                                                                                                                                                                                                                                                                                |
| `LinkedInEmbed`                                                      | `collapsed` (the Embed dialog's "less text")                                                                                                                                                                                                                                                                                                                        |
| `RedditEmbed`                                                        | `theme` (`'light'` \| `'dark'`), `showMedia`, `showTitle`, `showUsername`, `locale`, `depth` (replies under a comment)                                                                                                                                                                                                                                              |
| `PinterestEmbed`                                                     | `pinWidth` (`'small'` \| `'medium'` \| `'large'`): `data-pin-width`, since `width` is the wrapper's                                                                                                                                                                                                                                                                 |
| `SpotifyEmbed`                                                       | `theme` (`0`, the dark player)                                                                                                                                                                                                                                                                                                                                      |
| `VimeoEmbed`                                                         | Vimeo's player parameters: `autopause`, `autoplay`, `background`, `byline`, `color` (hex, no `#`), `controls`, `dnt`, `keyboard`, `loop`, `muted`, `pip`, `playsinline`, `portrait`, `quality`, `speed`, `title`, `transparent`; plus `t` (start time, seconds or `1m2s`)                                                                                           |
| `TwitchEmbed`                                                        | `autoplay`, `muted`, `time` (a video's start, `1h2m3s`)                                                                                                                                                                                                                                                                                                             |
| `DailymotionEmbed`                                                   | `playerId` (your Player ID; required unless the embed code has one), `mute`, `startTime` (seconds), `loop`                                                                                                                                                                                                                                                          |
| `BlueskyEmbed`                                                       | `colorMode` (`'light'` \| `'dark'` \| `'system'`)                                                                                                                                                                                                                                                                                                                   |
| `SoundCloudEmbed`                                                    | SoundCloud's player parameters, in camelCase: `visual`, `color` (with `#`), `autoPlay`, `hideRelated`, `showComments`, `showUser`, `showReposts`, `showTeaser`, `showArtwork`                                                                                                                                                                                       |
| `AppleMusicEmbed`, `ApplePodcastsEmbed`, `TumblrEmbed`, `GiphyEmbed` | none                                                                                                                                                                                                                                                                                                                                                                |
| `TruthSocialEmbed`, `TenorEmbed`, `RumbleEmbed`                      | none                                                                                                                                                                                                                                                                                                                                                                |
| `ImgurEmbed`                                                         | `context` (`false` hides the title and description)                                                                                                                                                                                                                                                                                                                 |
| `StreamableEmbed`                                                    | `autoplay`, `hd`, `loop`, `muted`, `nocontrols`                                                                                                                                                                                                                                                                                                                     |
| `StravaEmbed`                                                        | `embedStyle` (`'standard'` \| `'minimal'`; not `style`, which stays the CSS prop), `fullWidth` (routes), `mapHash`                                                                                                                                                                                                                                                  |
| `FlickrEmbed`                                                        | `header`, `footer`, `context`                                                                                                                                                                                                                                                                                                                                       |
| `GenericIframeEmbed`                                                 | none: it takes `html` or a `ParsedIframe` as `embed`, no `url`                                                                                                                                                                                                                                                                                                      |
| `KickEmbed`                                                          | `autoplay`, `muted`                                                                                                                                                                                                                                                                                                                                                 |

Boolean player parameters are written as `1`/`0`; Streamable's as the player writes them; Telegram's, Reddit's, Twitch's, Dailymotion's, SoundCloud's and Kick's options are written the way their own embed code writes them.

### Parser

`social-embeds/parser` exports `parseEmbed(html)`, `matchUrl(url)`, `parseIframe(html)` and `hasFixedBox(embed)`. They are pure functions with no React and no DOM, so they run the same in a Server Component, in Node (for example when your CMS saves a post) and in the browser. `parseEmbed` and `matchUrl` return a plain, serialisable `ParsedEmbed`, and `parseIframe` a plain, serialisable `ParsedIframe`, or `null` for input they do not recognise. They never throw.

```ts
import { matchUrl, parseEmbed, type ParsedEmbed } from 'social-embeds/parser';

const embed = parseEmbed(code);
// {
//   platform: 'x',
//   kind: 'post',
//   url: 'https://x.com/jack/status/20',
//   id: '20',
//   variant: 'sdk',
//   options: { theme: 'dark' },
//   fallbackHtml: '<p lang="en" dir="ltr">just setting up my twttr</p>…',
// }
```

```ts
type ParsedEmbed = {
  platform:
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
    | 'pinterest';
  kind: 'post' | 'video';
  url: string; // canonical post URL
  id: string;
  variant: 'sdk' | 'iframe'; // which rendering path applies
  options: Record<string, string | number | boolean>;
  size?: { width?: number; height?: number };
  fallbackHtml?: string; // rebuilt from a whitelist, only from embed code
};
```

`fallbackHtml` is not the raw input: it is rebuilt from the elements and attributes that appear in the platform's own markup, and everything else is dropped. Pass the result to the platform component as `embed`:

```tsx
import { YouTubeEmbed } from 'social-embeds';

{
  embed?.platform === 'youtube' && <YouTubeEmbed embed={embed} />;
}
```

`parseIframe(html)` reads a [generic iframe](#generic-iframe-embeds): it returns a checked `ParsedIframe` (`src`, `title`, `allow`, `allowFullscreen`, `referrerPolicy`, `sandbox`, `scrolling`, `size` and `ratio`), or `null` when the code is not one. It also returns `null` for an iframe that a named platform owns, so run `parseEmbed` first, as `<SocialEmbed>` does. Pass the result to `GenericIframeEmbed` as `embed`.

A component checks an `embed` before using it: its `url` must be the exact URL `matchUrl` returns for it, with the same platform and id, and `fallbackHtml` must be exactly what the parser would produce. Otherwise it calls `onError`, or drops the fallback content.

`hasFixedBox(embed)` says whether a `ParsedEmbed` renders in a box whose size is known before it loads. It is `true` for players sized by their aspect ratio or a fixed height, such as TikTok, YouTube, Vimeo, Spotify and a Facebook video iframe without its post text, and `false` for posts that size themselves once loaded: X, Instagram, Threads, Facebook posts, Pinterest, Telegram, Reddit, Bluesky, Tumblr, Truth Social, Imgur and Strava. A fixed box loads lazily without moving the page. A post that sizes itself grows when it renders, and if that happens on screen, the content below it moves. A host can load only the fixed boxes lazily, or load posts lazily too with the props in [Lazy loading without layout shift](#lazy-loading-without-layout-shift):

```tsx
import { SocialEmbed } from 'social-embeds';
import { hasFixedBox, parseEmbed } from 'social-embeds/parser';

const embed = parseEmbed(code);
<SocialEmbed html={code} lazy={!embed || hasFixedBox(embed)} />;
```

It describes `<SocialEmbed>` and platform components without option props; Facebook's `showText` can move a video from the SDK to an iframe. A [generic iframe](#generic-iframe-embeds) always has a fixed box.

## Shared props

| Prop                | Type                     | Default       | Notes                                                                                                                                                                                                                                                                                                                                                                 |
| ------------------- | ------------------------ | ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `url`               | `string`                 |               | Post URL. Platform components take `url` or `embed`; `<SocialEmbed>` takes `url` or `html`.                                                                                                                                                                                                                                                                           |
| `embed`             | `ParsedEmbed`            |               | Platform components only.                                                                                                                                                                                                                                                                                                                                             |
| `html`              | `string`                 |               | `<SocialEmbed>` only.                                                                                                                                                                                                                                                                                                                                                 |
| `width`             | `number \| string`       | `'100%'`      | Wrapper width.                                                                                                                                                                                                                                                                                                                                                        |
| `maxWidth`          | `number`                 | per platform  | The embed fills its container up to this width, in pixels. See [Platforms](#platforms).                                                                                                                                                                                                                                                                               |
| `height`            | `number`                 |               | Fixed-size iframe embeds only (YouTube, TikTok, Facebook video embed code, Snapchat, LinkedIn, Spotify, Vimeo, Twitch, Dailymotion, SoundCloud, Apple Music, Apple Podcasts, Kick, Giphy, Tenor, Streamable, Rumble, Flickr, generic iframes): a fixed height instead of the aspect ratio, or instead of a fixed-height player's default. The others size themselves. |
| `maxHeight`         | `number`                 |               | Fixed-size iframe embeds only: the embed is at most this tall, in pixels. It narrows to keep its aspect ratio, so a vertical video does not fill the column.                                                                                                                                                                                                          |
| `placeholder`       | `ReactNode`              | a skeleton    | Shown until the post has loaded. The default skeleton fills the height held for the post, behind the platform's markup.                                                                                                                                                                                                                                               |
| `lazy`              | `boolean`                | `true`        | Load the embed only when it comes within 200 px of the viewport.                                                                                                                                                                                                                                                                                                      |
| `rootMargin`        | `string`                 | `'200px 0px'` | With `lazy`, how near the viewport the embed starts loading: IntersectionObserver's `rootMargin`. See [Lazy loading without layout shift](#lazy-loading-without-layout-shift).                                                                                                                                                                                        |
| `placeholderHeight` | `number`                 | per platform  | Posts that size themselves: the height, in pixels, held until the post has rendered, around embed code's fallback content too. Facebook video embed code that gives the player's size holds its aspect ratio unless this is set. Frames that report their height start at it. Embeds with a fixed box ignore it.                                                      |
| `facade`            | `boolean`                | `false`       | Players only (YouTube, TikTok, Facebook video embed code, Vimeo, Twitch, Kick, Streamable): a play button stands in for the player, which loads and plays only when it is tapped. See [Click to load](#click-to-load).                                                                                                                                                |
| `poster`            | `string`                 | YouTube only  | The facade's image. Default: YouTube's poster of the video; the other players show their platform's name.                                                                                                                                                                                                                                                             |
| `iframeTitle`       | `string`                 | per platform  | The embed's iframe `title`, which screen readers announce. See [Iframe titles](#iframe-titles).                                                                                                                                                                                                                                                                       |
| `onLoad`            | `() => void`             |               | Called once the platform has rendered the post (iframe embeds: when the iframe has loaded; Telegram, Reddit, Bluesky, Tumblr, Truth Social, Imgur and Strava: when the frame first reports its height).                                                                                                                                                               |
| `onError`           | `(error: Error) => void` |               | Called on invalid input, a script that fails to load, or a post that does not render. Components never throw.                                                                                                                                                                                                                                                         |
| `...rest`           | `ComponentProps<'div'>`  |               | Passed to the wrapper `div` (`className`, `style`, `data-*`, …).                                                                                                                                                                                                                                                                                                      |

Script-based embeds try to render three times, waiting 15 s each time, 1 s and then 2 s apart, before `onError` reports the failure. Those 15 s count only while the embed is on screen in a visible tab, and start again when it leaves either: X's frame, for one, takes its height only once painted. Iframe embeds get 15 s, counted from when the embed comes near the viewport, also with `lazy={false}`. Telegram, Reddit, Bluesky, Tumblr, Truth Social, Imgur and Strava frames count their 15 s only while they are on screen in a visible tab, and start again when they leave it first: browsers paint a frame only there, and Bluesky's and Tumblr's report their height only once painted. Those that report no height by then show at their starting height; other frames that have not loaded by then show as they are, such as a frame the browser blocked. `onError` reports both, and a frame that loads or reports its height later still calls `onLoad`.

### Lazy loading without layout shift

With `lazy`, an embed starts loading when it comes within 200 px of the viewport. A player keeps its box, so that moves nothing; [`facade`](#click-to-load) keeps it from loading at all until it is tapped. A post that sizes itself (X, Instagram, Threads, Facebook posts, Pinterest, and Telegram, Reddit, Bluesky, Tumblr, Truth Social, Imgur and Strava frames) grows when it renders, and on a phone that can take 3 to 11 s after it comes near: long enough for a reader to scroll it into view, so the content below it moves. Two props keep that off screen:

- **`placeholderHeight`** holds a height until the post has rendered, around embed code's fallback content too. The default is close to the smallest post of each kind: X 250 px, Instagram 680, Threads 240, Facebook posts 300 and videos 200 (video embed code that gives the player's size: its aspect ratio), Pinterest 270, and each frame's starting height. The platform's markup grows inside that height, not below it, and a post rarely ends smaller, so what is left of the shift is only the post's growth beyond it.
- **`rootMargin`** starts the post earlier, so it can finish below the viewport, where its growth moves nothing a reader sees. Above the viewport, the browser's scroll anchoring usually keeps the visible content in place.

```tsx
import { SocialEmbed } from 'social-embeds';
import { hasFixedBox, parseEmbed } from 'social-embeds/parser';

const embed = parseEmbed(code);
<SocialEmbed
  html={code}
  facade
  rootMargin={embed && !hasFixedBox(embed) ? '1000px 0px' : undefined}
/>;
```

### Click to load

With `facade`, a player loads only when the reader taps it. Until then a button the size of the player stands in, with a play icon over the poster, or over the platform's name where there is no poster. Nothing of the platform loads before the tap, whatever `lazy` says, and the box keeps its size, so the page does not move. The tap loads the player with autoplay on, moves focus into it, and keeps the poster until it loads. A player is the heavy part of an embed: on a mobile article, a TikTok player cost 2.0 MB and 3.2 s of main-thread work before its video, and a Facebook reel 2.9 to 10 MB.

```tsx
<SocialEmbed html={code} facade />
```

- **Players:** YouTube, TikTok, Facebook video embed code without the post text, Vimeo, Twitch, Kick and Streamable. Other embeds ignore `facade` and `poster`: a post sizes itself, so loading it on a tap would move the page, and Dailymotion's and Rumble's player URLs cannot start playback.
- **Poster:** YouTube's is `https://i.ytimg.com/vi/{id}/hqdefault.jpg`, loaded lazily, also in privacy-enhanced mode. The other platforms serve no poster at a URL the package can build without a request, so pass `poster`, for example a thumbnail your CMS stored.
- **Autoplay:** the player loads with the platform's autoplay parameter on (`autoplay=1`, or `autoplay=true` for Facebook, Twitch and Kick) and the rest of the embed code's parameters, `muted` included. Browsers let a frame play with sound after a tap on the page when its `allow` has `autoplay`, as the players' do; Safari on iOS may still ask for a second tap.
- **The button** is named by the iframe title (`iframeTitle`), and renders on the server. `onLoad` fires when the player loads after the tap, and the 15 s timeout counts from the tap.

Instagram's and Threads' script scans only the document, so their embeds cannot render inside another component's shadow root (Lit, Stencil): `onError` reports that at once. X, Facebook and Pinterest embeds work there.

The scripts the package adds carry the nonce of the page's first `<script nonce>`, so a nonce-based Content Security Policy needs no `'strict-dynamic'` for them.

When a script-based embed fails for good, the embed is removed: nothing stays in the page, neither embed code's fallback content nor a link. Only a frame the platform has already drawn, with a height inside its border, stays, so a post that renders is not lost if the platform changes the signal the package waits for. `onError`, or the element's `error` event, is the place to show something instead or to remove the host's own wrapper. A platform `<script>` tag already in the page whose platform never appears, such as one written through `innerHTML` or `dangerouslySetInnerHTML` (those never run), holds an embed back for at most 3 s after the page's `load` event; the package then adds its own tag.

### Iframe titles

Every embed's iframe gets a `title`, so screen readers can name it and Lighthouse's `frame-title` audit passes. The package's own iframes have always had one, such as `YouTube video player`. Instagram's and Threads' scripts add their iframe without a title, so the package gives it `Instagram post` or `Threads post`, also when the script adds or replaces the iframe later. X's and Facebook's scripts title their own iframes (`X Post`, `fb:post Facebook Social Plugin`); a title a script sets is never replaced. Any other iframe a platform script adds without a title gets `X post`, `Facebook post`, `Facebook video` or `Pinterest pin`.

`iframeTitle` replaces the default, for example to localise it, but not a title the platform's script set:

```tsx
<InstagramEmbed url={url} iframeTitle="Публикация в Instagram" />
```

`<SocialEmbed>` and `createSocialEmbed` components also take a function of the platform id (`'iframe'` for a generic iframe). Return `undefined` to keep the default:

```tsx
import type { Platform } from 'social-embeds/parser';

const TITLES: Partial<Record<Platform | 'iframe', string>> = {
  instagram: 'Публикация в Instagram',
  x: 'Публикация в X',
  tiktok: 'Видео в TikTok',
};

<SocialEmbed html={code} iframeTitle={(platform) => TITLES[platform]} />;
```

A blank `iframeTitle` keeps the default. A generic iframe keeps the title from its embed code, or `Embedded content`, unless `iframeTitle` gives one. Error messages keep the default title.

## Platforms

| Platform       | Mechanism                                                                                                        | URL formats                                                                                                                                                                                                                             | Options read from embed code                                                                                                                                   | Default `maxWidth`                 |
| -------------- | ---------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| X              | script (`widgets.js`), `twttr.widgets.load`                                                                      | `x.com/{user}/status/{id}`, also with `/photo/{n}` or `/video/{n}`, `x.com/i/web/status/{id}`, `twitter.com/…` (also `www.` and `mobile.`)                                                                                              | `data-theme`, `data-conversation`, `data-cards`, `data-align` or `align`, `data-lang`, `data-dnt`, `data-width`                                                | 550                                |
| Instagram      | script (`embed.js`), `instgrm.Embeds.process`                                                                    | `instagram.com/p/{code}/`, `/reel/`, `/reels/`, `/tv/`, `/{user}/p/{code}/`, `/{user}/reel/{code}/`                                                                                                                                     | `data-instgrm-captioned`, `data-instgrm-version`                                                                                                               | 540                                |
| Threads        | script (`embed.js`), `instgrm.Embeds.process`                                                                    | `threads.com/@{user}/post/{code}`, `threads.com/t/{code}` (and `threads.net`)                                                                                                                                                           | `data-theme`, `data-text-post-version`                                                                                                                         | 658                                |
| Facebook       | posts and video URLs: SDK (`sdk.js`), `FB.XFBML.parse`; video embed code: iframe                                 | see [Facebook](#facebook)                                                                                                                                                                                                               | `data-width`, `data-show-text`, `data-lazy`, `data-allowfullscreen`, `data-autoplay`, `data-show-captions`; iframe query (`show_text`, `width`, …); SDK locale | posts 750, videos none             |
| TikTok         | iframe ([Embed Player](https://developers.tiktok.com/doc/embed-player))                                          | `tiktok.com/@{user}/video/{id}`                                                                                                                                                                                                         | every player query parameter                                                                                                                                   | 325                                |
| YouTube        | iframe                                                                                                           | `youtube.com/watch?v={id}`, `youtu.be/{id}`, `/shorts/{id}`, `/embed/{id}`, `/live/{id}`, `youtube-nocookie.com/embed/{id}`, playlists `/playlist?list={id}`, a channel's stream `/channel/{UC…}/live`; `t`, `start` and `#t=` are kept | every player query parameter; the youtube-nocookie.com host                                                                                                    | none                               |
| Telegram       | iframe (`t.me/{post}?embed=1`), height from the frame                                                            | `t.me/{channel}/{id}`, `t.me/s/{channel}/{id}`, `telegram.me/…`; `single` and `comment` are kept                                                                                                                                        | `data-width`, `data-userpic`, `data-color`, `data-dark`, `data-dark-color`, `data-comment`, `data-mode`, `data-single`                                         | 500                                |
| Snapchat       | iframe (`{url}/embed`)                                                                                           | see [Snapchat](#snapchat)                                                                                                                                                                                                               | `data-snapchat-embed-width`, `data-snapchat-embed-height`, `data-snapchat-embed-title`                                                                         | 416                                |
| LinkedIn       | iframe, fixed height                                                                                             | `linkedin.com/feed/update/urn:li:{activity\|share\|ugcPost}:{id}`, `linkedin.com/posts/{slug}-activity-{id}-…` (also country hosts such as `bg.`)                                                                                       | iframe query (`collapsed`), `width`, `height`                                                                                                                  | embed code width, else 504         |
| Reddit         | iframe (`embed.reddit.com`), height from the frame                                                               | `reddit.com/r/{sub}/comments/{id}/…`, comments `…/comments/{id}/comment/{commentId}/` (also `old.` and `new.`)                                                                                                                          | `data-embed-height`, `data-embed-theme`, `data-embed-showmedia`, `data-embed-showtitle`, `data-embed-locale`, `data-embed-depth` and the other `data-embed-*`  | 640                                |
| Pinterest      | script (`pinit_main.js`), `PinUtils.build`                                                                       | `pinterest.com/pin/{id}/`, `/pin/{slug}--{id}/`, country hosts (`bg.pinterest.com`, `pinterest.co.uk`, …)                                                                                                                               | `data-pin-width`, `data-pin-lang`, `data-pin-terse`                                                                                                            | the pin's width: 236, 345 or 600   |
| Spotify        | iframe (`open.spotify.com/embed/…`), fixed height                                                                | `open.spotify.com/{track\|album\|playlist\|artist\|episode\|show\|audiobook\|chapter}/{id}`, also with an `intl-{lang}/` prefix                                                                                                         | iframe query (`theme`, …; `utm_source` and `si` dropped), `height`; `/video` for a video show                                                                  | none                               |
| Vimeo          | iframe (`player.vimeo.com/video/{id}`)                                                                           | `vimeo.com/{id}`, `vimeo.com/{id}/{hash}` (unlisted), `/channels/{name}/{id}`, `/groups/{name}/videos/{id}`, `/showcase/{id}/video/{id}`, `player.vimeo.com/video/{id}`; `#t=` is kept                                                  | every player query parameter (`app_id` and `player_id` dropped); `width` and `height`, or the responsive wrapper's ratio                                       | none                               |
| Twitch         | iframe (`player.twitch.tv`, `clips.twitch.tv/embed`), `parent` set in the browser                                | `twitch.tv/{channel}`, `/videos/{id}` (`t` is kept), `/collections/{id}`, `/{channel}/clip/{slug}`, `clips.twitch.tv/{slug}` (also `www.` and `m.`)                                                                                     | `autoplay`, `muted`, `time`, `width`, `height`; `parent` is dropped                                                                                            | none                               |
| Dailymotion    | iframe (`geo.dailymotion.com/player/{playerId}.html`), Player ID required                                        | `dailymotion.com/video/{id}`, `dailymotion.com/embed/video/{id}`, `dai.ly/{id}`                                                                                                                                                         | the Player ID, every player query parameter; `width` and `height`, or the responsive wrapper's ratio                                                           | none                               |
| Bluesky        | iframe (`embed.bsky.app/embed/…`), height from the frame; `embed.js` is not loaded                               | `bsky.app/profile/{did}/post/{rkey}` only: see [Bluesky](#bluesky)                                                                                                                                                                      | `data-bluesky-uri`, `data-bluesky-cid`, `data-bluesky-embed-color-mode`                                                                                        | 600                                |
| SoundCloud     | iframe (`w.soundcloud.com/player`), fixed height                                                                 | `soundcloud.com/{user}/{track}`, `/{user}/sets/{playlist}`, `/{user}`, a private track's `/s-{token}`, `api.soundcloud.com/{tracks\|playlists\|users}/{id}` (also `www.` and `m.`)                                                      | every player query parameter, `height`; the `url` parameter is the content                                                                                     | none                               |
| Apple Music    | iframe (`embed.music.apple.com`), fixed height                                                                   | `music.apple.com/{country}/{album\|song\|playlist}/{slug}/{id}`, a song on its album with `?i={id}`                                                                                                                                     | `height`                                                                                                                                                       | 660                                |
| Apple Podcasts | iframe (`embed.podcasts.apple.com`), fixed height                                                                | `podcasts.apple.com/{country}/podcast/{slug}/id{id}`, an episode with `?i={id}`                                                                                                                                                         | `width`, `height`                                                                                                                                              | 640                                |
| Tumblr         | iframe (`embed.tumblr.com/embed/post/…`), height from the frame; `post.js` is not loaded                         | `www.tumblr.com/{blog}/{id}`, `{blog}.tumblr.com/post/{id}`, with or without the slug                                                                                                                                                   | none                                                                                                                                                           | 540                                |
| Kick           | iframe (`player.kick.com/{channel}`)                                                                             | `kick.com/{channel}`                                                                                                                                                                                                                    | `autoplay`, `muted`, `width`, `height`                                                                                                                         | none                               |
| Giphy          | iframe (`giphy.com/embed/{id}`)                                                                                  | `giphy.com/gifs/{slug}-{id}`, `giphy.com/stickers/…`, `giphy.com/embed/{id}`, `media.giphy.com/media/{id}/{file}` (also after a `v1.…` segment), `i.giphy.com/{id}.gif`                                                                 | `width` and `height`, or the responsive wrapper's ratio                                                                                                        | none                               |
| Truth Social   | iframe (`truthsocial.com/@{user}/{id}/embed`), height from the frame; `embed.js` is not loaded                   | `truthsocial.com/@{user}/posts/{id}`, `truthsocial.com/@{user}/{id}`                                                                                                                                                                    | `video`, set from the iframe's `truthsocial-video` class, not a prop                                                                                           | 600                                |
| Imgur          | iframe (`imgur.com/{id}/embed?pub=true`), height from the frame; `embed.js` is not loaded                        | `imgur.com/{id}`, `imgur.com/a/{id}`, `imgur.com/gallery/{id}` and `…/gallery/{slug}-{id}`, `i.imgur.com/{id}.{ext}`                                                                                                                    | `data-context`, `data-analytics`                                                                                                                               | 540                                |
| Tenor          | iframe (`tenor.com/embed/{id}`); `embed.js` is not loaded                                                        | `tenor.com/view/{slug}-gif-{id}`, with an optional locale (`tenor.com/en-GB/view/…`)                                                                                                                                                    | none; the ratio from `data-aspect-ratio`, or the iframe's `width` and `height`                                                                                 | none                               |
| Streamable     | iframe (`streamable.com/e/{id}`)                                                                                 | `streamable.com/{id}` (also with a trailing `/`), `streamable.com/e/{id}`, `streamable.com/o/{id}`                                                                                                                                      | `loop`, `autoplay`, `nocontrols`, `hd`, `muted`; the ratio from the wrapper or the iframe                                                                      | none                               |
| Strava         | iframe (`strava-embeds.com/{type}/{id}`), height from the frame; `embed.js` is not loaded                        | `www.strava.com/activities/{id}`, `www.strava.com/routes/{id}`                                                                                                                                                                          | `data-style`, `data-full-width` (routes), `data-map-hash`                                                                                                      | 554 (none for a full-width route)  |
| Flickr         | iframe (`embedr.flickr.com/photos/{id}`), built on the client at the box's width; `client-code.js` is not loaded | `flickr.com/photos/{user}/{id}` (with or without `/in/…`), `…/photos/{user}/albums/{id}`, `flic.kr/p/{code}`                                                                                                                            | `data-header`, `data-footer`, `data-context`; the image's `width` and `height`                                                                                 | the image's width (none for a URL) |
| Rumble         | iframe (`rumble.com/embed/{id}/`)                                                                                | `rumble.com/embed/{id}/` only: see [Rumble](#rumble)                                                                                                                                                                                    | `pub`, `width`, `height`                                                                                                                                       | none                               |

URLs must be absolute `http(s)` URLs. Hosts may have `www.`; YouTube also `m.`, Facebook also `m.` and `web.`.

### X

- The post that renders is the one the blockquote links to.
- Older video code (`blockquote.twitter-video`) renders like a post.
- widgets.js loads from `platform.twitter.com`; a host page that already loaded it from `platform.x.com` or `platform.twitter.com` is reused.

### Instagram

- Embed code has no caption text: its fallback content is "View this post on Instagram" and the "A post shared by …" link.
- The canonical URL is `https://www.instagram.com/{p|reel|tv}/{code}/`; `reels` becomes `reel` and a username in the path is dropped, because Instagram's embed only works with those paths.
- A post that has been removed never reports back, so `onError` fires after the retries.
- Instagram's script renders at most three posts at a time and starts the next one when one finishes, so on a page with many posts some appear later.

### Threads

- Embed code's fallback content is only a "View on Threads" link: Threads does not include the post text.
- The oEmbed `maxwidth` parameter only changes an inline style, which is not read. Use `maxWidth`.
- Threads' script also renders at most three posts at a time, and retries waiting ones after 5 s and 10 s.
- Threads and Instagram share one global (`instgrm.Embeds`). Each platform's own registration is what counts as ready, so Instagram's script alone never makes Threads look loaded.

### Facebook

The rules:

- **Posts** always render through the SDK, including when the embed code is the `plugins/post.php` iframe. That iframe's height only fits the `width` it was made for, so it cannot be responsive; the SDK resizes the post itself. `show_text` and `width` from the iframe carry over; `height` is dropped.
- **Video embed code** (the `plugins/video.php` iframe) renders as that iframe, in a box with its aspect ratio. No script.
- **Video embed code that shows the post text** (`show_text=true`, the Embed dialog's "Include full post") renders through the SDK, like a post. The text below the player has its own height at every width, so no aspect ratio fits the iframe, and its own height cuts the text off. `show_text`, `allowfullscreen`, `autoplay` and `show_captions` carry over, `width` and `height` are kept as the player's size, and `t` is dropped.
- **That code without its text**: pass `showText={false}` to `FacebookEmbed`. The player's size is known from the embed code, so it renders as the plain iframe again, in a box of the player's aspect ratio. No script, and `maxHeight` applies:

  ```tsx
  <FacebookEmbed embed={embed} showText={false} maxHeight={640} />
  ```

  A 9:16 reel is then at most 358×638 px, where the same code with its text is 550×1233 px in a 550 px column. Facebook has no option for a shorter text: it is shown in full or not at all.

- **Video URLs** and `fb-video` SDK code render through the SDK, which knows the video's real size (videos are both 16:9 and vertical).

URL shapes, each tested against Facebook's plugins on `www.facebook.com`, `facebook.com` and `m.facebook.com`:

| Kind  | Shapes                                                                                                                                                                                                                                                             |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Post  | `/{user}/posts/{id}`, `/{user}/posts/pfbid…`, `/permalink.php?story_fbid={id}&id={owner}`, `/story.php?story_fbid={id}&id={owner}`, `/photo.php?fbid={id}`, `/photo/?fbid={id}`, `/{user}/photos/{album}/{fbid}/`, also photostream albums (`pb.{id}.-2207520000`) |
| Video | `/{page}/videos/{id}`, `/{page}/videos/{slug}/{id}/`, `/watch/?v={id}`, `/video.php?v={id}`, `/reel/{id}`                                                                                                                                                          |

- One SDK serves the whole page, so the first `locale` requested wins.
- The SDK loads with `xfbml=0` and parses only the embed's own element, so it never scans the rest of the page. An SDK the host page already loaded is reused.
- Instagram's and Threads' scripts do nothing on a page where the Facebook SDK has already loaded; the loader works around that, also when your page loads both scripts itself.
- A removed post shows Facebook's "no longer available" notice.

### TikTok

- Every input renders TikTok's [Embed Player](https://developers.tiktok.com/doc/embed-player) iframe at 9:16, the replacement TikTok recommends for its deprecated blockquote embed. Old `blockquote.tiktok-embed` code is still recognised and renders the player; its caption is not shown.
- No script and no fallback content.

### YouTube

- Videos are 16:9 and Shorts URLs 9:16, unless embed code gives a `width` and `height`.
- Privacy-enhanced embed code (youtube-nocookie.com) stays on that host; `nocookie` sets it for other input.

### Telegram

- The embed code is Telegram's widget `<script>` tag itself. It renders as the post's iframe, without the script: the frame reports its own height, and the embed follows it.
- Public channels and groups only: private links (`t.me/c/…`) are not recognised.

### Snapchat

- Every input renders Snapchat's `/embed` page for the content, in a 416:692 box unless the embed code gives another size.
- Recognised: Spotlight videos (`/spotlight/{id}`, `/@{user}/spotlight/{id}`), public profiles (`/@{user}`, `/add/{user}`), Lenses (`/lens/{id}`) and saved stories (`/@{user}/highlight/{id}`). A profile embed shows the account's public stories.
- A single public story (`/@{user}/{story id}`) and publisher stories (`/p/{id}`) have no embed page and are not recognised.
- On snapchat.com, the Embed button of a Spotlight video currently opens an app prompt instead of the code. The URL works.
- `data-snapchat-embed-style` is free-form CSS and is not applied.

### LinkedIn

- LinkedIn's frame neither scales nor reports its height. It keeps the embed code's height; a URL gets 670 px. A shorter post leaves space below it, and a longer one scrolls inside the frame. Pass `height` when you know better.
- In the EU, LinkedIn shows its own cookie banner inside the frame, over the top of the post, until the visitor answers it.

### Reddit

- Posts and single comments. The package builds the `embed.reddit.com` frame itself, without Reddit's script, and follows the height the frame reports.
- The address of the host page is not sent to Reddit (Reddit's script sends it as `embed_host_url`; the embed works without it).
- Reddit may machine-translate the post into the visitor's language; `locale` sets the language.
- No fallback content: Reddit's embed code holds only the title, author and subreddit links.
- Reddit's older card code (`blockquote.reddit-card` with `embed.redditmedia.com/widgets/platform.js`) renders the same post.

### Pinterest

- Pins render through Pinterest's widget. The oEmbed iframe code (`assets.pinterest.com/ext/embed.html`) renders through the widget too, because its fixed size fits only one width.
- The pin is drawn into the page, not an iframe, at a fixed width per `pinWidth`. Its classes start with `PIN_`, so host CSS can reach it.
- A host page that already loaded `pinit.js` or `pinit_main.js` is reused.
- Boards and profiles are not supported.

### Spotify

- Every input renders Spotify's player across the column at a fixed height: the embed code's, else 152 px for a track or episode (the compact player) and 352 px for the rest. `height` replaces it.
- Embed code for a video podcast (its iframe address ends in `/video`) renders the video player at its aspect ratio. A URL cannot tell a video show from an audio one, so it renders the audio player.
- The wrapper has Spotify's rounded corners (`border-radius: 12px`); `style` replaces them.

### Vimeo

- Vimeo's responsive embed code (a `div` with `padding:56.25% 0 0 0;position:relative;` around the iframe, then `player.js`) is recognised, and the padding is read as the video's aspect ratio. `player.js` is not loaded: the package sizes the frame itself.
- An unlisted video keeps its hash, from the URL or from the iframe's `h`.
- Older embed code that ends with a credit paragraph ("{title} from {user} on Vimeo.") is accepted; the credit is not rendered.

### Twitch

- Twitch plays only when its `parent` parameter names the domain of the embedding page. The package drops every `parent` from the embed code and adds `parent={location.hostname}` when it creates the iframe in the browser, so the same code works on every domain and environment. Twitch's docs require HTTPS for the embedding page; `localhost` works.
- A page that is itself shown in another site's frame also needs that site as a `parent`, which the package cannot know. Render Twitch's iframe yourself there.
- Autoplay is Twitch's default (channels and videos play, clips do not) unless the embed code or `autoplay` says otherwise.
- Twitch's interactive JavaScript embed (`Twitch.Player`) is not supported.

### Dailymotion

- Dailymotion serves embeds only through a publisher's player, identified by a Player ID made in Dailymotion Studio. Its oEmbed code (`geo.dailymotion.com/player.html?video=…`) and the old `www.dailymotion.com/embed/video/{id}` have none, and Dailymotion answers them with 403.
- Embed code from Dailymotion Studio carries the Player ID (`geo.dailymotion.com/player/{playerId}.html?video={id}`) and renders as given, also inside Dailymotion's responsive wrapper `div`.
- URLs, and code without a Player ID, render only through `DailymotionEmbed` with your `playerId`. A `playerId` prop also replaces the one in the embed code. `<SocialEmbed>` takes none: for that input it renders nothing and calls `onError`.
- The package never uses a Player ID you did not give it.
- Playback with a publisher's own Player ID is not yet tested. The sample Player ID from Dailymotion's docs loads the player and plays, but its stream is refused after a few plays (`docs/decisions.md` D69), so the demo's Dailymotion page may show "Playback error".
- Playlists are not supported.

### Bluesky

- Embed code carries the post's permanent address (`at://did:…`), so it renders without a network request. A URL renders only when it names the account by its DID (`bsky.app/profile/did:plc:…/post/…`), as the post link in Bluesky's embed code does.
- A URL with a handle (`bsky.app/profile/alice.bsky.social/post/…`) needs a lookup to find the DID, and the package makes none: it renders nothing, and `onError` reports `social-embeds: a Bluesky URL needs a lookup: use the embed code`. `matchUrl` returns `null`.
- The post text from the embed code is rendered on the server and shown until the frame has loaded.

### SoundCloud

- A URL renders the visual player (large artwork) at 400 px, as SoundCloud's oEmbed does. Embed code keeps its own player and height: 166 px for the classic player, 300 px for the visual one from the Share dialog.
- The artist and track links that the Share dialog adds after the iframe are accepted and not rendered.
- A private track keeps its `secret_token`.

### Apple Music and Apple Podcasts

- Albums, songs and playlists from Apple Music; episodes and shows from Apple Podcasts. Apple's embed code has Apple's own `sandbox` and rounded corners, and so does every embed from a URL; `style` replaces the corners.
- Heights: 175 px for a song, 160 px for an episode, 450 px for an album, playlist or show; `height` replaces them.
- Music videos and artists are not supported: Apple offers no embed code for them.

### Tumblr

- Tumblr's embed code names the post by a token; the package renders it by blog name, which the post link in the same code gives, so URLs work too. Older code, without `/v2` in `data-href` or loading `secure.assets.tumblr.com/post.js`, is accepted.

### Kick and Giphy

- Kick has no embed dialog: use a channel URL or Kick's player URL in an iframe. Videos and clips are not supported.
- Giphy's "via GIPHY" credit is accepted and not rendered. A URL carries no size and renders square; `maxWidth` keeps it small.

### Truth Social, Imgur and Strava

- These frames report their own height without being asked, so the height follows the post. Until the first report, the frame is 150 px (Truth Social), 500 px (Imgur) or 650 px (Strava) high.
- Truth Social video posts get 165 px extra, as Truth Social's own script adds. Embed code marks a video post; a URL cannot, so a URL takes the height the frame reports. A vertical video stays cut off, as in Truth Social's own embed.
- Imgur's gallery posts and albums share ids, and both render as an album. `i.imgur.com` file URLs render the image's post.
- Strava renders activities and routes. The style option is the prop `embedStyle`, because `style` stays the CSS prop; in embed code it is `data-style`. `strava.app.link` short links are not supported.

### Tenor and Streamable

- A Tenor URL has no size, so it renders at 1.33:1, the default ratio of Tenor's own script; Tenor's Embed dialog code carries its ratio, and oEmbed code carries its own `width` and `height`. A sticker embeds like a GIF.
- Streamable's player has a "Copy embed code" menu. Its code ends with a stray `</div>`; the package accepts exactly that one. The code Streamable's API and oEmbed give is accepted too.

### Flickr

- Plain photo and album links work, and so do `flic.kr/p/…` short links: the code is decoded without a network request. Embed code is accepted too. Flickr's own script is never loaded, because it runs Flickr's code in your page.
- The frame is rebuilt at the box's width: the first width builds at once, and later widths wait until the box has held its width for 200 ms. The package builds a new frame instead of navigating the old one, so the browser gets no extra history entries. The frame is blank until it has reloaded.
- A fixed `height` may crop the photo or letterbox it. Prefer `maxHeight`. A URL renders at 4:3.

### Rumble

- Rumble's page URL (`rumble.com/v…-title.html`) carries a different id from the embed code's, so a URL cannot be turned into a frame without a lookup, and the package makes none. A page URL renders nothing, and `onError` reports `social-embeds: a Rumble URL needs a lookup: use the embed code`. `matchUrl` returns `null` for it.
- Use the iframe code from the video's Embed dialog. `pub` is kept when the code has it. The "JavaScript" option writes a script player with no iframe; it is not supported.

### Generic iframe embeds

Embed code that no platform claims, but that holds one iframe, renders as a responsive iframe. This covers Google Maps, Datawrapper, Deezer, Mixcloud, Loom, TED, CodePen, Bandcamp and any other site that gives iframe code.

- **Embed code only.** A plain URL to an unknown site renders nothing: the package cannot know the site's embed URL.
- **Exactly one `<iframe>`.** Markup around it (wrappers, links, captions, `<script>` tags) is dropped, and no script runs. Two or more iframes are not a generic embed.
- **Named platforms win.** `<SocialEmbed>` and `<social-embed>` try the platforms first. An iframe whose host a named platform owns (YouTube, Vimeo, Spotify, `facebook.com/plugins`, and so on) never goes generic, even if that platform rejects it. Frames a platform's own script creates (`platform.twitter.com/embed/…`) and a platform's other hosts (`podcasters.spotify.com`) are not guarded and render generically.
- **Kept attributes:** `src`, `width`, `height`, `title`, `allow`, `allowfullscreen`, `referrerpolicy`, `sandbox`, `scrolling="no"`. Everything else is dropped: `srcdoc`, every `on*` handler, `style`, `class`, `id`, `name` and `loading`.
- **Rejected `src`:** `http:`, `javascript:`, `data:`, `blob:`, a relative URL, and a URL with a user name or password. Also rejected: a backslash, a percent-encoded or non-ASCII host, a dot segment (`/./` or `/../`, also escaped), `//` in the path, a percent-escaped unreserved character in the path (`%7E`), and a malformed `%` escape in the query. The code is then not a generic embed. A `//host/…` URL becomes `https:`.
- **`allow`** keeps only `autoplay`, `fullscreen`, `encrypted-media`, `picture-in-picture`, `clipboard-write` and `web-share`. Camera, microphone, geolocation, payment and every other feature are dropped, because a delegated permission is granted in your site's name. A feature keeps its origin list only when every origin is `*`, `'self'`, `'src'`, `'none'` or an `https:` origin.
- **`referrerpolicy`** keeps only `no-referrer`, `origin`, `same-origin`, `strict-origin` and `strict-origin-when-cross-origin`. Other policies would send the page's URL to the frame, so the browser default applies instead.
- **`sandbox`** keeps only the spec's keywords.
- **Size**, from the first source that has one: the iframe's `width` and `height` attributes; then `px` values in its inline `style`, as Bandcamp's code has them; then the padding-bottom ratio of one wrapper, as Loom's code has it. A numeric `width` and `height` give a box of that ratio, at most that wide. A numeric `height` with a percentage or no `width` gives full width at that height. A numeric `width` alone gives 16:9, at most that wide. No size gives 16:9.
- **Title:** the code's `title`, else `Embedded content`.
- **Loading** is as for other iframe embeds: created near the viewport, a placeholder until `load`, and after 15 s without a `load`, `onError` reports `social-embeds: the generic iframe embed did not load`.
- **No height messages.** Chart embeds that resize themselves (Datawrapper, Flourish, Infogram) keep the height in their code.

```tsx
import { GenericIframeEmbed } from 'social-embeds';
import { parseIframe } from 'social-embeds/parser';

<GenericIframeEmbed html={code} maxWidth={640} />;

// Or parse once, on the server or in your CMS
const embed = parseIframe(code);
embed && <GenericIframeEmbed embed={embed} />;
```

`GenericIframeEmbed` takes the [shared props](#shared-props) and no `url`.

### Not supported

- Redirecting short links: `fb.watch/…`, Facebook share links (`/share/p/…`, `/share/v/…`), `vm.tiktok.com/…`, `vt.tiktok.com/…`, `redd.it/…`, Reddit share links (`/r/{sub}/s/…`), `pin.it/…`, `lnkd.in/…`, `t.snapchat.com/…`, `spotify.link/…`, `spotify.app.link/…`, `on.soundcloud.com/…` and `gph.is/…`. A redirect cannot be followed without a network request, and the package makes none. `matchUrl` returns `null`.
- Facebook group posts.
- Fetching embed code from oEmbed endpoints, consent gating and HTML sanitising: these stay with the host.

## Without React

`social-embeds/element` defines `<social-embed>`, a custom element for plain HTML, CMS templates, Vue, Svelte and Angular. It is one self-contained file with no React in it, about 26 KB gzipped.

```html
<script
  type="module"
  src="https://cdn.jsdelivr.net/npm/social-embeds@1.0.0/dist/element.js"
  integrity="sha384-…"
  crossorigin="anonymous"
></script>

<social-embed url="https://www.youtube.com/watch?v=jNQXAC9IVRw"></social-embed>
```

Copy the real `integrity` hash from the file's page on jsDelivr (the package page's "Copy HTML + SRI" button). From npm, import it once: `import 'social-embeds/element'`. Importing defines the tag where `customElements` exists; in Node it does not throw and defines nothing. In a server-rendered app (React or Next.js, Vue or Nuxt, SvelteKit), import it after hydration, in `useEffect` or `onMounted` as the playground's `/element` page does: the upgrade rewrites the element's light DOM, which hydration expects to match the server HTML. The module exports the class as `SocialEmbedElement`.

Embed code goes in a `<template>`, which keeps the platform's own `<script>` from running:

```html
<social-embed max-width="540">
  <template>
    <!-- the platform's embed code, exactly as given -->
  </template>
</social-embed>
```

| Attribute / property                       | Meaning                                                                                                 |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| `html`                                     | Embed code. Usually set as a property (below).                                                          |
| `url`                                      | A post URL.                                                                                             |
| `width`                                    | A number means pixels; otherwise any CSS length.                                                        |
| `max-width` / `maxWidth`                   | Pixels: `400` or `400px`.                                                                               |
| `height`                                   | Pixels: `400` or `400px`. Reaches only iframe-based platforms, as in React.                             |
| `max-height` / `maxHeight`                 | Pixels: `400` or `400px`. Reaches only iframe-based platforms, as in React.                             |
| `eager`                                    | Load at once instead of when near the viewport (the inverse of React's `lazy`); `eager="false"` is off. |
| `facade`                                   | A play button stands in for a player until it is tapped, as React's `facade`; `facade="false"` is off.  |
| `poster`                                   | The facade's image, as React's `poster`.                                                                |
| `root-margin` / `rootMargin`               | As React's `rootMargin`; read when the embed starts.                                                    |
| `placeholder-height` / `placeholderHeight` | Pixels: `680` or `680px`. As React's `placeholderHeight`.                                               |
| `iframe-title` / `iframeTitle`             | The iframe's `title`, as React's `iframeTitle` (a string only).                                         |

Each property reflects its attribute, so framework property bindings such as Angular's `[url]` work. `url`, `iframeTitle`, `poster`, `rootMargin`, `placeholderHeight` and the size properties take a string, and `null` removes the attribute; `eager` and `facade` take a boolean.

The `html` property takes embed code from script. From a framework, pass embed code this way: a `<template>` the framework renders keeps its children in `childNodes`, not in `content`, where the element reads them. Before the tag is defined, React 19, Vue and Svelte write `html` as an attribute, and server HTML can carry it that way too; the element reads that attribute. When several inputs are set, the `html` property wins over the `html` attribute, which wins over the `<template>`, which wins over `url`. Options come only from the embed code, as with `<SocialEmbed>`, and the element renders into the light DOM. The element has no `playerId`, so Dailymotion needs embed code that names a Player ID; a Dailymotion URL alone fires `error`.

The element's own children other than `<template>` are never rendered and never moved, so a framework that renders children into it keeps owning them. Copies of them, taken each time the embed starts and without their `id`s, are the placeholder until it loads; without any, a neutral skeleton shows. Embed code written straight inside the element, without a `<template>` (as a CMS that strips `<template>` leaves it), is used as `html` when there is no other input. Changing `width`, `max-width`, `height`, `max-height`, `placeholder-height` or `iframe-title` restyles or retitles the embed in place; only a new `url`, `html`, `facade` or `poster` starts it again. The embed renders into a `<div slot="embed">` in the light DOM, which a shadow root holding only that slot shows; the `embed` slot name is the element's own. If other code removes that `<div>`, for example a framework setting a text child or a DOM morph, the embed starts again. A script embed that fails for good removes it itself, and stays empty until `url` or `html` changes or the element is added to the page again; to show something in its place, put it next to the element from the `error` listener, since the element's own children are never rendered. If the element connects while the document is still loading, it waits for `DOMContentLoaded` before reading its children.

It dispatches `load` (an `Event`) when the platform has rendered, and `error` (an `ErrorEvent`) when it cannot. `error.error` is an `Error` with the same message as React's `onError`. Neither event bubbles, both fire in a microtask, and only while the element is connected.

Events dispatch in a microtask after the element connects or changes, so add `load` and `error` listeners before inserting the element, or in the same task. In React, attach them before the element module is imported (as the playground's `/element` page does), or use the React components.

```js
const embed = document.querySelector('social-embed');
embed.addEventListener('load', () => console.log('rendered'));
embed.addEventListener('error', (event) => console.warn(event.error.message));
embed.html = post.embedCode;
```

Platform defaults (maximum width, height, rounded corners, placeholder) are shared with the React components, so the element looks the same.

Tell Vue and Angular that `social-embed` is a custom element:

```ts
// Vue, Vite plugin: vue({ template: { compilerOptions: { isCustomElement: (tag) => tag === 'social-embed' } } })
// Vue, at runtime:
app.config.compilerOptions.isCustomElement = (tag) => tag === 'social-embed';

// Angular: add CUSTOM_ELEMENTS_SCHEMA to the component's (or module's) schemas
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';

@Component({ schemas: [CUSTOM_ELEMENTS_SCHEMA] /* … */ })
```

## Next.js

The `social-embeds` entry starts with `'use client'`, so its components can be rendered straight from a Server Component, with props that can be serialised:

```tsx
// app/posts/[slug]/page.tsx: a Server Component
import { SocialEmbed } from 'social-embeds';

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const post = await getPost((await params).slug);
  return <SocialEmbed html={post.embedCode} />;
}
```

Functions cannot cross the server/client boundary, so `onLoad`, `onError` and `fallback` need a Client Component of your own:

```tsx
'use client';
import { SocialEmbed } from 'social-embeds';

export function Embed({ html }: { html: string }) {
  return (
    <SocialEmbed html={html} onError={(error) => console.warn(error.message)} />
  );
}
```

`social-embeds/parser` has no directive. Use it in Server Components, route handlers or when content is saved, and pass the `ParsedEmbed` to a platform component as `embed`.

Client navigation needs nothing extra: each platform script loads once per page, and an embed that mounts after navigation renders without loading it again. With `lazy` (the default), a page with five embeds loads no platform script until the first embed comes near the viewport, and each embed then renders only when it comes near.

In a Next.js 16 production build, with Turbopack (the default) or webpack, a platform component adds about 3 to 5.5 KB gzipped to a page (`FacebookEmbed` about 7 KB), a [`createSocialEmbed`](#only-the-platforms-you-use) component with five platforms about 12 to 13 KB, and `<SocialEmbed>` about 27 KB. When a page's embed code comes from a CMS and can be any platform, `<SocialEmbed>` is the component that recognises all of them; see [Embed code from a CMS](#embed-code-from-a-cms) for loading less of it.

### Embed code from a CMS

Nothing chooses platforms per page. In a Next.js 16 build, Turbopack and webpack put every component a route can render into one chunk, so a page with one X post loads the same code as a page with every platform. Two things load less.

**Pages without an embed, under Turbopack.** Turbopack loads the package on every page of a route that renders embeds, also on a page that has none: about 27 KB with `<SocialEmbed>`. Load it through `next/dynamic` instead:

```tsx
// app/lazy-social-embed.tsx
'use client';

import dynamic from 'next/dynamic';
import type { SocialEmbedProps } from 'social-embeds';

const SocialEmbed = dynamic(() =>
  import('social-embeds').then((module) => module.SocialEmbed),
);

export function LazySocialEmbed(props: SocialEmbedProps) {
  return <SocialEmbed {...props} />;
}
```

Render `<LazySocialEmbed>` where you rendered `<SocialEmbed>`. A page without an embed then adds 1.8 KB, and a page with one about 29 KB. webpack already loads nothing on a page without an embed.

**Recognition on the server.** `parseEmbed` in a Server Component keeps the code that reads embed code out of the browser. Render the component of each platform your editors use:

```tsx
// app/server-embed.tsx: a Server Component
import {
  FacebookEmbed,
  GenericIframeEmbed,
  InstagramEmbed,
  TikTokEmbed,
  XEmbed,
  YouTubeEmbed,
} from 'social-embeds';
import { parseEmbed, parseIframe } from 'social-embeds/parser';

export function ServerEmbed({ html }: { html: string }) {
  const embed = parseEmbed(html);
  if (!embed) {
    const iframe = parseIframe(html);
    return iframe ? <GenericIframeEmbed embed={iframe} /> : null;
  }
  switch (embed.platform) {
    case 'x':
      return <XEmbed embed={embed} />;
    case 'instagram':
      return <InstagramEmbed embed={embed} />;
    case 'facebook':
      return <FacebookEmbed embed={embed} locale="bg_BG" />;
    case 'tiktok':
      return <TikTokEmbed embed={embed} />;
    case 'youtube':
      return <YouTubeEmbed embed={embed} />;
    // … one case for each platform your editors use
    default:
      return null;
  }
}
```

With every platform in the switch it adds about 21 KB under Turbopack or webpack, against 27 KB for `<SocialEmbed>`; with the five above and generic iframes, about 12 KB under Turbopack. As with `<SocialEmbed>`, Turbopack loads it on every page of the route, and webpack only on a page with an embed. Each case can pass the platform's own props, such as Facebook's `locale`, which `<SocialEmbed>` has no prop for. Return your own fallback where the switch returns `null`. `onLoad` and `onError` cannot be passed from a Server Component, so a platform component that needs them goes in a Client Component of your own, as above.

## Server-side fallback content

- **Embed code with fallback content** (X, Instagram, Threads, Facebook SDK code with a blockquote): the server HTML contains the platform's blockquote with its whitelisted content, such as the post text, author and link. No placeholder is shown. On the client, the platform script turns it into the post.
- **URLs and embed code without fallback content**: the server HTML contains the sized wrapper and the placeholder.
- **Iframe embeds** (YouTube, TikTok, Facebook video embed code, Telegram, Snapchat, LinkedIn, Reddit, Spotify, Vimeo, Twitch, Dailymotion, Tenor, Streamable, Rumble, Flickr, Truth Social, Imgur, Strava and generic iframes): the iframe is added on the client, so `onLoad` can never be missed. Without JavaScript only the placeholder shows.
- **Pinterest**: the server HTML contains the pin's empty link and the placeholder.
- The server HTML never contains a platform `<script>`.

The platform's class (`twitter-tweet`, `instagram-media`, `text-post-media`) or Pinterest's `data-pin-do` is added only when the embed renders, so the platform scripts, which render every element with that marker on the page, cannot render embeds that have not come near the viewport yet. CSS that targets those classes does not apply to the fallback content before then.

## Responsiveness

The host does nothing to make embeds responsive:

- **Script-based embeds** (X, Instagram, Threads, Facebook SDK) get a wrapper of `width: 100%` (or `width`) and `max-width: {maxWidth}px`, and the platform widget fills it. Their height is the platform's own.
- **Iframe embeds** get a wrapper with `aspect-ratio` taken from the embed code's `width` and `height` (16:9 without them; 9:16 for TikTok and YouTube Shorts URLs; 416:692 for Snapchat), and the iframe fills it. `height` replaces the aspect ratio with a fixed height. `maxHeight` keeps the aspect ratio and lowers the wrapper's `max-width` to the widest box that is at most that tall.
- **Telegram and Reddit** get a wrapper of `width: 100%` and `max-width: {maxWidth}px` whose height follows the height the frame reports.
- **LinkedIn** and **Spotify** have a fixed height (see [LinkedIn](#linkedin) and [Spotify](#spotify)).
- **Pinterest** pins have a fixed width; the wrapper's `max-width` defaults to it.

## Compatibility

From 1.0.0 the package follows [semantic versioning](https://semver.org). A major release is needed to remove or rename an export, a component, a prop, or an element attribute, property or event; to change what one of them means; or to change the shape of `ParsedEmbed` or `ParsedIframe` in a way that breaks code reading it.

These can change in a minor or patch release:

- **Error messages:** every message starts with `social-embeds:`; the wording after it can change. Match on the prefix, not on the text.
- **Defaults:** iframe titles, maximum widths, starting heights, placeholders and timeouts.
- **What is recognised:** platforms, embed code variants and URL shapes are added as platforms change their code. Input that renders keeps rendering, unless the platform stops serving it.
- **Platform scripts:** the version of a script the package loads, such as Facebook's SDK, follows the platform.
- **Fixed boxes:** what `hasFixedBox` returns for a platform follows how the package renders it.

The package supports React 19, and Node.js 22 or later for server rendering and for `social-embeds/parser`.

## License

[MIT](./LICENSE.md)
