# Decisions

Evidence-backed decisions and findings required by the project brief (§10). Each entry records what was decided, why, and the evidence.

## Tooling (Milestone 1, 2026-11-03)

### D1. Node.js: `engines.node >=22`, CI on 22, 24 and 26

The brief specified Node 20+ with CI on 20 and 22. Changed with maintainer approval.

- Node 20 reached end of life on 2026-04-30 ([nodejs/Release schedule](https://github.com/nodejs/Release/blob/main/schedule.json)).
- Current tool releases exclude Node 20:
  - tsdown 0.23.4: `^22.18.0 || ^24.11.0 || >=26.0.0`
  - vitest 5.1.0: `^22.12.0 || ^24.0.0 || >=26.0.0`
  - @changesets/cli 3.0.3: `^22.11 || ^24 || >=26`
- Supported lines on 2026-11-03: 22 (maintenance, EOL 2027-04-30), 24 (maintenance, EOL 2028-04-30), 26 (active LTS since 2026-10-28).

### D2. `'use client'` is checked by `scripts/check-directives.mjs`

§5.3 asks for the directive to be verified with publint and `@arethetypeswrong/cli`. Neither tool checks directives: publint reports "All good!" whether or not the directive is present, and neither package's source mentions `use client`.

The script runs in CI after the build. It fails unless `dist/index.js` starts with `'use client'` and no other emitted `.js` file carries it. Both negative cases were tested (directive removed from `index.js`; directive added to `parser.js`) and fail as expected.

Rolldown keeps a top-level directive only when the module is an entry module ([Rolldown: directives](https://rolldown.rs/in-depth/directives)). Consequences:

- The directive lives only in `src/index.ts`. Component files must not carry their own.
- The build prints a `MODULE_LEVEL_DIRECTIVE` warning for `src/index.ts`. The output is still correct, as the check proves.

### D3. TypeScript 6.0.3, not 7.x

`typescript@latest` is 7.0.2, but typescript-eslint 8.72.1 declares the peer range `typescript >=4.8.4 <6.1.0`.

### D4. Dev dependencies required by listed tools

- `vite` 8.3.5: required peer of Vitest 5 (`peerDependenciesMeta.vite.optional: false`).
- `@testing-library/dom` 10.4.2: required peer of `@testing-library/react` 16.
- `@eslint/js` 10.0.1: ESLint's own recommended core rules (approved).

### D5. `@arethetypeswrong/cli` runs with `--profile esm-only`

The default `strict` profile fails any ESM-only package (`node10`: "Resolution failed"; `node16` from CJS: ESM via dynamic import only). `--profile esm-only` ignores those two resolutions, which matches §2 (no CommonJS build).

### D6. The parser is DOM-free at compile time

`tsconfig.parser.json` type-checks `src/parser` with `lib: ["ES2022"]` and `types: []`. Any use of `document`, `window`, `DOMParser` or Node globals there fails `pnpm typecheck` (§5.1).

### D7. pnpm 12 minimum release age

pnpm 12 gates packages younger than its minimum release age. vitest 5.1.0 (published 2026-11-02) was inside that window at install time, so pnpm added `minimumReleaseAgeExclude` entries for `vitest`, `@vitest/mocker` and `@vitest/spy` 5.1.0 to `pnpm-workspace.yaml`. The gate is 24 hours: vitest 5.1.0 was published at 2026-11-02 16:02 UTC and clears it at 2026-11-03 16:03 UTC. A removal attempt at 15:25 UTC failed with `ERR_PNPM_MINIMUM_RELEASE_AGE_VIOLATION`. The entries were removed in Milestone 4, at 18:43 UTC, when `pnpm install --frozen-lockfile` passed the policy check.

### D8. Release workflow deferred to Milestone 8

The npm trusted-publisher configuration is bound to the workflow filename and the maintainer's npm account. To verify in Milestone 8 against the official npm and pnpm docs:

- how `changeset publish` → `pnpm publish` performs the OIDC exchange, and which versions are required;
- that a failed exchange cannot fall back silently;
- whether a trusted publisher can be configured before the first publish.

Resolved in Milestone 8 (D42).

### D9. `CODE_OF_CONDUCT.md` in Milestone 8

§9 lists it, but no milestone did. Added in Milestone 8: Contributor Covenant 3.0, the current version, with the maintainer's address (amitrev@gmail.com) as the reporting contact. Prettier ignores the file so the text stays as published.

## Platform behaviour

### D10. Facebook `fb-video` div embed code renders through the SDK

§3 limits the `fb-video` SDK path to URL input, and §5.4 renders video embed code "as the iframe that came in". But §4.1 requires parsing `fb-video` divs, which contain no iframe. Resolved by the maintainer on 2026-11-03: parse as `kind: 'video'`, `variant: 'sdk'`, with its `data-*` options. Same reasoning as URL input: the aspect ratio is unknown.

### D11. TikTok renders through the iframe Embed Player (Group B)

Supersedes the brief's TikTok row in §3 (maintainer decision, 2026-11-03).

- [Embed Videos](https://developers.tiktok.com/doc/embed-videos) (updated 2026-10-23): "Embed Videos will be deprecated soon … We recommend using Embed Player for new integrations."
- TikTok's oEmbed (`https://www.tiktok.com/oembed?url=…`) now returns an iframe, not a `blockquote.tiktok-embed`: `src="https://www.tiktok.com/player/v1/6718335390845095173?embed_from=oembed&music_info=1&description=1&autoplay=1&muted=1"`, `width="325" height="578"`.
- [Embed Player](https://developers.tiktok.com/doc/embed-player) (updated 2026-10-28) documents `https://www.tiktok.com/player/v1/{id}` and its query parameters.

Every TikTok input (legacy `blockquote.tiktok-embed` code, player iframe code, URL) renders the player iframe: `kind: 'video'`, `variant: 'iframe'`, no script and no fallback content. The default aspect ratio is 9:16, which matches the oEmbed iframe (325×578). VERIFY V2 no longer applies.

When the username is unknown (player iframe input), the canonical URL is `https://www.tiktok.com/@/video/{id}`. TikTok serves that URL with HTTP 200 and declares it as the page's canonical URL.

The TikTok website's own share dialog gives the player iframe too (pasted by the maintainer, 2026-11-03): `src="https://www.tiktok.com/player/v1/7701153412242574613?embed_from=webapp_share&music_info=1&description=1&autoplay=1&muted=1"`. No current source produces the blockquote, so the legacy blockquote tests use the structure from brief §3 rather than a fixture.

### D12. YouTube privacy-enhanced mode is preserved

The share dialog's "Enable privacy-enhanced mode" produces `https://www.youtube-nocookie.com/embed/{id}`. The parser accepts it and sets `options.nocookie = true` so the renderer keeps the host.

Share dialog output observed on 2026-11-03 (video `jNQXAC9IVRw`):

- default: `src="https://www.youtube.com/embed/jNQXAC9IVRw?si=zgsn8wwuM9wOXrRk"`, `width="560" height="315"`
- "Start at": `…?si=zgsn8wwuM9wOXrRk&amp;start=11`
- privacy-enhanced, controls off, start: `https://www.youtube-nocookie.com/embed/jNQXAC9IVRw?si=zgsn8wwuM9wOXrRk&amp;controls=0&amp;start=11`

### D13. URL input carries only what the URL itself contains

§4 says URL input yields empty options; §4.2 says YouTube URLs keep `t`/`start`. Resolved (maintainer, 2026-11-03): `matchUrl` returns options only for data the URL itself carries. Today that is YouTube's start time: `t` (`90`, `90s`, `1m30s`, `1h2m3s`) or `start` becomes `options.start` in seconds, plus `nocookie` for `youtube-nocookie.com` URLs.

### D14. Embed-code input is strict

`parseEmbed` accepts only the platform's own snippet: one embed element, the platform's own `<script src>` tags, Facebook's empty `<div id="fb-root">`, whitespace and HTML comments. Anything else (wrappers, extra markup, unknown scripts, malformed HTML) returns `null`, and `<SocialEmbed>` hands the string to the host's `fallback` (§6.4). Maintainer decision, 2026-11-03.

### D15. Instagram URL shapes and canonical permalinks

Instagram's own site now links posts as `/{user}/p/{code}/` and `/{user}/reel/{code}/` (seen on `instagram.com/instagram/`, 2026-11-03). `matchUrl` accepts them (maintainer decision).

`embed.js` takes `data-instgrm-permalink` as given, strips the query, and appends `embed/` (plus `captioned/`). Status of the resulting iframe URLs for a reel and a post on 2026-11-03:

| Permalink path         | `…/embed/captioned/` |
| ---------------------- | -------------------- |
| `/reel/{code}/`        | 200                  |
| `/p/{code}/`           | 200                  |
| `/tv/{code}/`          | 200                  |
| `/reels/{code}/`       | 404                  |
| `/{user}/reel/{code}/` | 404                  |
| `/{user}/p/{code}/`    | 404                  |

So the canonical URL is always `https://www.instagram.com/{p|reel|tv}/{code}/`: `reels` becomes `reel`, and the username segment is dropped.

### D16. X embed code today

publish.x.com oEmbed output on 2026-11-03:

- links use `https://x.com/{user}/status/{id}?ref_src=twsrc%5Etfw`;
- the script is `https://platform.x.com/widgets.js` (the brief names `platform.twitter.com`);
- alignment is emitted as a plain `align="center"` attribute, not `data-align`;
- options appear as `data-cards`, `data-width`, `data-lang`, `data-dnt`, `data-theme`.

The parser accepts both hosts and both alignment forms. The canonical URL is `https://x.com/{user}/status/{id}`.

### D17. Threads embed code today

- The Threads oEmbed endpoint `https://graph.threads.net/v1.0/oembed?url=…` works without an access token.
- `data-text-post-permalink` uses `https://www.threads.com/t/{code}?utm_source=th_embed&amp;utm_campaign=threads_api`, even for `threads.net` and `/@{user}/post/{code}` input. The canonical URL is therefore `https://www.threads.com/t/{code}`.
- The blockquote carries `data-theme="light"` and `data-text-post-version="0"`.
- The inline style has `max-width:658px` by default (V4: Threads 658 confirmed). The oEmbed `maxwidth` parameter only changes that inline style; the parser ignores inline styles.
- The fallback content is a link with the Threads logo and the text "View on Threads". There is no post text or author.

### D18. Option names and value types

Options use camelCase names without the `data-` or platform prefix (`data-instgrm-captioned` → `captioned`, `show_text` → `showText`). Values are typed: `"true"`/`"false"` become booleans, an attribute the platform reads by presence alone (Instagram's `data-instgrm-captioned`) becomes `true`, a canonical integer (`0`, `11`, not `007`) becomes a number, and everything else stays a string. Iframe query parameters keep their own names (`si`, `controls`, `music_info`).

### D19. Facebook fluid width (V5, Facebook part)

[Embedded Posts](https://developers.facebook.com/docs/plugins/embedded-posts) (updated 2026-06-30): `data-width` takes 350–750 px; "Leave empty to use fluid width." There is no `data-width="auto"`. The page also documents `data-lazy` and `data-show-text`.

### D20. The parser does its own URL parsing

`URL` and `URLSearchParams` are declared only in the DOM and Node type libraries, which `tsconfig.parser.json` excludes on purpose (D6). The parser splits URLs with a regular expression and decodes components with `decodeURIComponent`.

### D21. Facebook URL shapes (V3)

The SDK's `fb-post` and `fb-video` render the `plugins/post.php` and `plugins/video.php` iframes, so each shape was tested by loading those plugins with the shape as `href` (2026-11-03). A dead post and an unknown shape give the same "This Facebook post is no longer available" page, so only live posts count as evidence:

- Posts: a public post supplied by the maintainer; its numeric id and a photo `fbid` were read from the plugin page's own links. The control `/{user}/posts/1` showed the "no longer available" page.
- Videos: the example video from [Embedded Videos](https://developers.facebook.com/docs/plugins/embedded-video-player) (`facebook/videos/10153231379946729`). The controls `/this-is/not-a-video/` and `/facebook/videos/1/` did not render.

| Shape                                            | Kind  | Renders |
| ------------------------------------------------ | ----- | ------- |
| `/{user}/posts/{numeric id}` (trailing `/` too)  | post  | yes     |
| `/{user}/posts/pfbid…`                           | post  | yes     |
| `/permalink.php?story_fbid={id}&id={owner}`      | post  | yes     |
| `/story.php?story_fbid={id}&id={owner}`          | post  | yes     |
| `/photo.php?fbid={id}` (extra `set`, `type` too) | post  | yes     |
| `/photo/?fbid={id}`, `/photo?fbid={id}`          | post  | yes     |
| `/{user}/photos/{album}/{fbid}/`                 | post  | yes     |
| `/{page}/videos/{id}` (trailing `/` too)         | video | yes     |
| `/{page id}/videos/{id}/`                        | video | yes     |
| `/{page}/videos/{slug}/{id}/`                    | video | yes     |
| `/watch/?v={id}`, `/watch?v={id}`                | video | yes     |
| `/video.php?v={id}`                              | video | yes     |
| `/reel/{id}`                                     | video | yes     |

Each works on the `www.facebook.com`, `facebook.com` and `m.facebook.com` hosts tested. `matchUrl` accepts exactly these shapes. The canonical URL keeps the shape on `https://www.facebook.com`, with only the identifying parameters (`story_fbid`, `id`, `fbid`, `v`), and drops video slugs.

Not supported, for lack of a live sample: group posts (`/groups/{id}/posts/{id}`) and share links (`/share/p/…`, `/share/v/…`). Share links and `fb.watch/…` are redirects, which the parser cannot follow; they return `null`.

### D22. Facebook embed code

- **Post iframe** (`plugins/post.php`, as pasted by the maintainer from a post's Embed dialog): renders through the SDK (§5.4). `show_text` and `width` carry over as `showText` and `width`, which the SDK also reads. `height` is dropped, because it only fits the iframe's width.
- **Video iframe** (`plugins/video.php`): kept as an iframe. Every query parameter except `href` stays an option under its own name, and `size` comes from the `width` and `height` attributes. No real video iframe code has been collected yet; the test derives one from the post iframe. (Since D44: real code is collected, and a video iframe that shows the post text renders through the SDK.)
- **SDK snippets** (`fb-post`, `fb-video`): options come from the documented attributes `data-width`, `data-show-text`, `data-lazy`, `data-allowfullscreen`, `data-autoplay` and `data-show-captions`. The fixtures are Meta's own documented snippets ([Embedded Posts](https://developers.facebook.com/docs/plugins/embedded-posts), [Embedded Videos](https://developers.facebook.com/docs/plugins/embedded-video-player)).
- **Locale:** the SDK script URL `connect.facebook.net/{locale}/sdk.js` carries the locale; the parser exposes it as `options.locale`. The `version` in the script URL is not extracted: it is the Graph API version, which the script loader sets (D26).
- **Fallback content:** whitelisted as `div`, `blockquote[cite]`, `a[href]` and `p`. The `class` attribute is kept only when it is exactly `fb-xfbml-parse-ignore`, the marker that tells the SDK not to parse that content.
- **Not accepted:** the inline SDK loader script (`(function(d, s, id){…}(document, 'script', 'facebook-jssdk'))`) that older snippets and the WordPress example use. It is an inline script, so the input is rejected under D14.

### D23. Instagram embed code

From the maintainer's pasted embed code (photo post with caption), 2026-11-03. (Since D48: the fixture is the oEmbed code of a live post, with the same structure.)

- The script is protocol-relative: `//www.instagram.com/embed.js`. The parser also accepts `https:`.
- The permalink carries `?utm_source=ig_embed&amp;utm_campaign=loading`; the canonical URL drops it (D15).
- The inline style has `max-width:540px` (V4: Instagram 540 confirmed).
- Like `embed.js`, the parser uses `data-instgrm-permalink`, else the last link to a post.
- `captioned` is `true` when `data-instgrm-captioned` is present, which is the only check `embed.js` makes. `version` comes from `data-instgrm-version`.
- Fallback content keeps `div`, `a[href]` and `p`: the placeholder structure, "View this post on Instagram" and the "A post shared by …" link. The SVG and all inline styles are dropped. Instagram's embed code does not contain the caption text itself.

## Script loader (Milestone 3, 2026-11-03)

### D24. X script

`https://platform.x.com/widgets.js` redirects to `https://platform.twitter.com/widgets.js` (both serve the same file), so the loader adds the twitter.com URL and recognises a host tag on either host. Ready means `twttr.widgets.load` is a function, then `twttr.ready(callback)` has fired. `widgets.js` builds `twttr.ready` from its own load promise and flushes the `twttr._e` queue of the official snippet. On load, `widgets.js` scans the whole page once by itself (`window.twttr.widgets.load()`).

### D25. Instagram and Threads share one global (V1 evidence)

Both `embed.js` files define the same module, `PolarisEmbedSDKContext`. It creates `window.instgrm = { Embeds: {} }` if missing and registers each SDK by name in `instgrm.Embeds.registeredEmbedSDKs`: Instagram as `"instagram"`, Threads as `"threads"`. Each registration chains its processor onto `instgrm.Embeds.process`, so one `process()` call processes both platforms' blockquotes. Ready therefore means `registeredEmbedSDKs.<name> === true`, not merely `instgrm.Embeds.process` existing: Instagram's script alone must not count as Threads being ready.

For V1, this means Threads' manual initialisation is `instgrm.Embeds.process()`, the same call as Instagram. That comes from reading the script; Milestone 5 confirms it on rendered posts, including after client navigation.

### D26. Facebook SDK

Probed in the browser on 2026-11-03 against a live public post:

- `FB.XFBML.parse(element)` parses the plugins inside `element`, not `element` itself. Parsing the `fb-post` div directly renders nothing and reports nothing. The renderer must parse a wrapper (Milestone 5).
- Without `FB.init` and a valid `version`, `parse` throws `init not called with valid version`; `FB.init({ xfbml: false })` throws `invalid version specified`. A version is therefore required. The brief leaves it open.
- Social plugins render with old and new Graph API versions: `v3.2` (from Meta's docs snippet), `v26.0` and `v27.0` all rendered the post (iframe 725px tall). A nonexistent `v99.0` produced a 0px iframe.
- `sdk.js#xfbml=0&version=v26.0` initialises the SDK without scanning the page, the same as `FB.init({ xfbml: false, version: 'v26.0' })`, and still calls `fbAsyncInit`. The loader uses the hash form, so it never calls `FB.init` itself or replaces a host's own init.
- `FB` exists at the script's `load` event, before init has finished, and the SDK has no public "initialised" flag. Readiness is therefore `fbAsyncInit`: the loader chains it, calling a handler the host set up first.
- The SDK adds a second script, `connect.facebook.net/{locale}/bundle/sdk.js/`, and creates `<div id="fb-root">` if the page has none.

The loader uses `FACEBOOK_SDK_VERSION = 'v26.0'`, the version Meta's Embedded Posts documentation uses in its `FB.init` example. One SDK serves the whole page, so the first locale requested wins. An invalid locale is rejected before anything loads.

### D27. Loader policy

- **One per page:** at most one script per platform, and concurrent callers share one promise. A later caller gets the settled promise, so client navigation never reloads a script.
- **Host scripts:** if the global is already present, nothing is added. If a host tag is present but still loading, the loader waits for its global instead of adding a second tag. That wait is bounded since D104.
- **Retries (§6.2):** a script the browser reports as failed (`error` event) is removed and retried after 1 s and then 2 s; three attempts in all. A script that does not load within 15 s is not retried, because it may still arrive and run twice. A global that does not appear within 15 s of loading is a failure too.
- **Failures are not cached:** an embed mounted later starts again.
- **Cleanup:** scripts are never removed, since other embeds and the host may need them. Per-embed cleanup belongs to the components (Milestone 5).
- **Server:** the module touches no browser API until called. Called on the server, it rejects.

Verified in the browser with the built loader on the real scripts. All four platforms became ready within 12 ms of each other, duplicate calls shared one tag, and a second round added no tags; four repeat runs gave the same result. On the very first run, Instagram and Threads did not initialise within 15 s, and the loader rejected as designed. The cause was not identified, and it did not happen again in the five later runs.

## Group B components (Milestone 4, 2026-11-03)

### D28. Iframes are created on the client

The server renders the sized wrapper and the placeholder; the iframe is added after mount. An iframe in server HTML can finish loading before hydration, and React then never sees its `load` event, which would leave the placeholder up and `onLoad` uncalled. The cost: without JavaScript, a Group B embed shows only its placeholder.

`lazy` (default `true`) uses `IntersectionObserver` with a `200px` vertical margin, so loading starts just before the embed scrolls into view rather than after it appears blank. Without `IntersectionObserver`, or with `lazy={false}`, the iframe is added right after mount.

Group B has no init timeout. The iframe `load` event always fires, even for a player error page, so `onError` reports invalid input only.

### D29. Facebook video iframe content fills the frame

A `plugins/video.php?…&width=560` iframe was rendered at 320, 560 and 900 px wide with a 560:314 box. Each time, the player filled the frame (screenshots, 2026-11-03). The iframe "as given" in an aspect-ratio wrapper is therefore responsive, as §5.4 assumes. The player takes several seconds to paint.

### D30. Aspect ratios and default maximum widths (V4, Group B)

| Platform                | Aspect without input size  | Default `maxWidth` | Evidence                                                                                      |
| ----------------------- | -------------------------- | ------------------ | --------------------------------------------------------------------------------------------- |
| YouTube                 | 16:9; 9:16 for Shorts URLs | none               | Player docs give only a minimum: "at least 200px by 200px".                                   |
| TikTok                  | 9:16 (D11)                 | 325                | TikTok's own embed code is 325×578. Was 605, the brief's value; changed in Milestone 7 (D40). |
| Facebook video (iframe) | 16:9                       | none               | Embedded Videos: `data-width` min 220 px, "no limit on the upper end".                        |

A Shorts URL is the only input that says a YouTube video is vertical, so it gets 9:16. Embed code always carries `width` and `height`, which win.

### D31. Option props and iframe attributes

- **Option props** mirror each platform's documented player parameters in camelCase: YouTube's [player parameters](https://developers.google.com/youtube/player_parameters) (except the deprecated `modestbranding`) plus `nocookie`, and all 14 TikTok [Embed Player](https://developers.tiktok.com/doc/embed-player) parameters. Booleans become `1`/`0`. Parameters from embed code come first, and props the host passes replace them.
- **Iframe attributes** (`allow`, `referrerpolicy`, `scrolling`, `allowfullscreen`) are copied from each platform's own embed code in `test/fixtures`. Each iframe also gets a `title` for accessibility, because only YouTube's code has one.
- **Facebook video:** the iframe path is an internal component for now; `FacebookEmbed` (Milestone 5) routes video embed code to it.

Verified in the browser on 2026-11-03 with the built package and React:

- `onLoad` fired for YouTube (URL and privacy-enhanced embed code), TikTok and Facebook video, and `onError` fired for an invalid URL.
- The TikTok and Facebook embeds placed below the fold were created only after scrolling.
- At an 800 px viewport the iframes measured YouTube 720×405, TikTok 605×1076 and Facebook 720×404.
- At 375 px every wrapper was 359 px wide with its own ratio, and the page did not scroll sideways.

Component tests run in happy-dom, which never loads iframe pages and logs a `DOMException` ("Iframe page loading is disabled") for each one. The log comes from happy-dom's own console and cannot be silenced short of enabling real network loading.

## Group A components (Milestone 5, 2026-11-03)

### D32. How each platform renders and signals it

Probed in the browser on 2026-11-03 by inserting the markup after the script had loaded, which is the client-navigation case, then calling the platform's init. Signals were read from the scripts themselves.

| Platform  | Init                              | Rendered when                                                                                                                                                                                                    |
| --------- | --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| X         | `twttr.widgets.load(container)`   | `twttr.events` fires `rendered` for an element in the container, or an iframe in it gets a style height. `load()` returns a promise, but it resolves (at 436 ms) before the post has painted, so it is not used. |
| Instagram | `instgrm.Embeds.process()`        | the iframe gets class `instagram-media-rendered` (embed.js sets it on the iframe's `MOUNTED` message).                                                                                                           |
| Threads   | `instgrm.Embeds.process()`        | the blockquote is removed from the container (embed.js removes it, by id, once the iframe reports its height).                                                                                                   |
| Facebook  | `FB.XFBML.parse(container, done)` | the parse callback runs; it fired after the iframe was sized and visible.                                                                                                                                        |

**V1 resolved:** Threads' manual initialisation is `instgrm.Embeds.process()`. A Threads blockquote inserted after `embed.js` had loaded was rendered by `process()`: the iframe appeared, reported a height of 239 px at 1.4 s, and the blockquote was removed. `process()` rescans `.text-post-media` blockquotes on every call. Threads processes at most three embeds at a time and retries pending ones after 5 s and 10 s. It reads `data-theme` values `dark` and `auto`.

Threads finds the blockquote to remove through `id`, so the component keeps the embed code's `id="ig-tp-{code}"`.

If a host-loaded Facebook SDK was never initialised, `parse` throws `init not called with valid version`. The driver then calls `FB.init({ xfbml: false, version: 'v26.0' })` and parses again (D26).

### D33. Fluid width (V5) and default maximum widths (V4)

| Platform       | Fluid width                                                                                                                                                                                                                                                                                                                | Default `maxWidth`                                       |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| X              | Built in: the iframe was 550 px in a 700 px box and 360 px in a 360 px box. No attribute needed.                                                                                                                                                                                                                           | 550: publish.x.com oEmbed returns `"width":550`.         |
| Instagram      | Not built in. embed.js copies the blockquote's inline style onto its iframe and gives the iframe only `min-width: 326px`, so without a width it stays 328 px wide in a 500 px box. The component sets the embed code's own `width:calc(100% - 2px)` on the blockquote; `width:100%` overflows by the iframe's 2 px border. | 540: the embed code's `max-width:540px` (D23).           |
| Threads        | Built in: embed.js's iframe style has `width:calc(100% - 2px)` (498 px in a 500 px box).                                                                                                                                                                                                                                   | 658: the embed code's `max-width:658px` (D17).           |
| Facebook post  | Built in when `data-width` is absent (360 px in a 360 px box). A `data-width="500"` post in a 360 px box also rendered 360 px wide, so a width carried over from iframe embed code does no harm.                                                                                                                           | 750: Embedded Posts docs, `data-width` "Max. 750 pixel". |
| Facebook video | Built in (360×203 in a 360 px box).                                                                                                                                                                                                                                                                                        | none: "no limit on the upper end".                       |

Three documented attributes have no prop, because the brief's shared props use their names: X's `data-width` (`width`), and Facebook's `data-width` and `data-lazy` (`width`, `lazy`). Values for them that come from embed code are still written to the markup.

### D34. Placeholder or fallback content

With `html` input that has fallback content, that content is what the user sees until the platform upgrades it, so no placeholder is rendered. This follows §4.3: url input gets "only a placeholder until the embed loads". Url input, and embed code without fallback content (Facebook iframes and SDK snippets without a blockquote), render the placeholder below the platform markup until the post has rendered.

The default skeleton's `minHeight` per platform: X 250, Instagram 680, Threads 240, Facebook post 300, Facebook video 200. Each is close to the smallest post of that kind, so the skeleton rarely ends taller than the post. Measured in Chrome during Milestone 7 (D37):

- X at 550 px: text post 225, photo posts 528 and 581.
- Instagram: photo post without caption 883 at 540 px and 676 at 375 px, with caption 1205 at 540 px. Instagram was 540 until then; raised to 680 with the maintainer's approval.
- Threads text post: 239 (242 in Milestone 5).
- Facebook post: 725 for a text and photo post at 500 px, the only live sample; Facebook's "no longer available" notice is 202.

### D35. Lifecycle and verification

- **Write once:** the platform markup is written once with `dangerouslySetInnerHTML` into a container that React never updates. The component is keyed by its markup, so different markup gets a fresh container. `suppressHydrationWarning` covers a host script that upgrades the markup before hydration.
- **Retries (§6.2):** load the script (D27), then render up to three times. Each attempt waits 15 s for the render signal, with 1 s and 2 s between attempts, and `onError` reports the last failure. A signal from an earlier attempt still counts, and `onLoad` fires once.
- **Cleanup:** none of the four platforms offers an API to tear an embed down. Unmounting stops watching (observers, X's event handler, timers), and late signals are ignored. The browser drops the platform's iframe along with the container.
- **Host-built embeds** are checked before use (`verifyEmbed`). The `url` must be one `matchUrl` recognises with the same platform and id, else `onError`. `fallbackHtml` must be exactly what the platform's whitelist rebuilds, else it is dropped. A TikTok URL with an empty user (`/@/video/{id}`, D11) is now a valid URL for this check. After the post-commit security review of Milestone 5, the check also requires a `kind`/`variant` pair the parser produces for that platform, and requires X fallback content to link to the same post, because widgets.js renders the post the blockquote links to. The Facebook video iframe ignores an `href` option, so the verified URL is always the plugin's `href`.

Browser check on 2026-11-03 with the built package and React, in a page that was not on screen:

- The Facebook post, Facebook video from URL, Instagram from URL and Threads all rendered and fired `onLoad`.
- Switching pages A → B → A re-rendered every embed on each mount and added no script tags.
- X and the Instagram post from the maintainer's embed code did not finish rendering: the X iframe stayed 0 px tall, and the Instagram iframe never received `MOUNTED`. Instagram's own unmodified embed code for that post stalled the same way in the same page, so the stall is not caused by the component's markup.

Both were checked in a visible window in Milestone 7 (D37). X renders. That Instagram post has been removed, so it never renders anywhere.

## Dispatcher (Milestone 6, 2026-11-03)

### D36. `<SocialEmbed>`

- **Input:** `html` or `url`, as a discriminated union (`{ html; url?: never } | { url; html?: never }`). Passing both, or neither, is a type error, and the tests assert that with `@ts-expect-error`.
- **Routing:** `html` goes through `parseEmbed` and `url` through `matchUrl`; the result goes to the platform component as `embed`. Nothing downstream knows which input was used (§4).
- **`fallback` (§6.4):** when `parseEmbed` returns `null`, `fallback` gets the original string unchanged. `onError` is then not called, because the host has taken the input over. Without `fallback`, nothing is rendered and `onError` reports `social-embeds: unrecognised embed code`.
- **Unsupported URLs** never reach `fallback`, which is defined for embed code: nothing is rendered and `onError` names the URL.
- **Props:** the dispatcher takes the shared props only. `height` reaches only YouTube, TikTok and Facebook, the platforms that can render as an iframe; the other platforms size themselves. Platform options come from the embed code; hosts who want option props use the platform component. Div attributes that share a name with a platform option (`lang`, `color`, `rel`) are not accepted by the dispatcher, because each platform reads that name its own way.
- **Server rendering:** the server HTML of `<SocialEmbed html>` contains the platform blockquote with its whitelisted fallback content, such as the post text and status link, and no script (tested with `renderToString`).

## Playground (Milestone 7, 2026-11-03)

### D37. Playground and browser checks

- **App:** `/playground`, a Next.js 16.4.4 App Router app in the pnpm workspace, private and not published. 16.4.5 was released the same day and was still blocked by pnpm's 24-hour minimum release age. It depends on the package with `workspace:*`, so it uses the built `dist/`; run `pnpm build` at the root first.
- **Pages:** one page per platform at `/x`, `/instagram`, `/threads`, `/facebook`, `/tiktok` and `/youtube`, each showing:
  - the embed codes from `test/fixtures` and two derived variants, a Facebook video iframe and a TikTok blockquote, each with the result of parsing it;
  - post URLs;
  - one embed parsed on the server with `social-embeds/parser` and passed to the platform component as `embed`;
  - a client box for your own embed code or URL, which reports `onLoad`, `onError` and `fallback`.
- **`/many`** has 20 embeds from post URLs. A bar in the layout counts each platform's script on the page and stays mounted during client navigation.
- **RSC boundary:** every page is a Server Component that renders the package's components directly. `next build` pre-renders all pages, which works only through the `'use client'` directive in `dist/index.js`. The server HTML of every page has fallback content or skeletons, no platform scripts and no iframes.
- **Lint and CI:** the root ESLint config still ignores `playground/`, and `next build` type-checks it. CI does not build the playground. (Since D47: it does.)

Browser check in Chrome 156 on 2026-11-03:

- Every platform renders from embed code, from a URL and from a server-parsed `embed`. That includes X with options: dark theme, Spanish, centred and 400 px wide.
- Two sample posts have since been removed. Instagram post `Dc85J9XNoGN`, the maintainer's embed code, gets Instagram's notice that the post "may have been removed", so it never renders. Meta's Embedded Posts sample post shows Facebook's "no longer available" notice. The playground labels both. (Since D48: both are replaced.)
- On `/many`, while scrolling down, each embed loads as it comes near, in page order, and each platform's script loads once.
- Client navigation keeps the same document, adds no script tags, and renders every embed again on each mount.
- The app's built-in browser pane paints only while it is on screen. When hidden, X's iframe never sends its height and IntersectionObserver never fires. Chrome has neither problem.

### D38. Instagram and Threads after the Facebook SDK

Instagram's and Threads' `embed.js` both start with `(window.FB && !window.FB.__buffer) || (function () { … })()`. When the Facebook SDK has loaded first, they do nothing. This was reproduced without React: a plain page that loads the SDK and then Instagram's script gets no `instgrm` global. Loading Instagram first and the SDK second works. In the playground, `/facebook` followed by `/instagram` left Instagram blank. The same happened on `/many`, where a Facebook video comes before the first Instagram post.

The SDK's own stub carries `__buffer` while the SDK loads, and neither script reads `FB` anywhere else. So, with the maintainer's approval, the loader marks a loaded SDK with `__buffer = true` just before adding Instagram's or Threads' script. It removes the mark when the script has run (its `load` event), when it fails, or when it times out. A stub that already has `__buffer` is left alone. Verified in Chrome: with the SDK loaded first, Instagram, Threads and a later `FB.XFBML.parse` all render, and the mark is gone afterwards.

This probably also explains the unexplained first run in D27, where all four scripts loaded at once and Instagram and Threads never initialised.

Not covered: a host page that adds the SDK and then Instagram's script itself. That script has already done nothing by the time an embed mounts, and the loader reports that Instagram did not initialise.

### D39. Platform class added on render

widgets.js scans the whole page for `blockquote.twitter-tweet` when it loads, unless the page has `<meta name="twitter:widgets:autoload" content="off">`. Instagram's and Threads' `embed.js` scan the whole page for `instagram-media` and `text-post-media` when they load and on every `process()` call. Without a change, once a platform's script was on the page, every embed of that platform rendered at once, however far off-screen. `lazy` then delayed only the first script load, and off-screen embeds kept their skeleton under the rendered post until they came near.

With the maintainer's approval, the X, Instagram and Threads components now write their blockquote without its class. The server HTML keeps the blockquote, its attributes and its fallback content. The driver adds the class just before asking the platform to render: before `twttr.widgets.load(container)` or `instgrm.Embeds.process()`. It adds the class only to a blockquote that has none, because Threads swaps its class for `text-post-media-registered` once it takes the blockquote on, and a retry must not add the class back. Host CSS that targets those classes no longer applies to the fallback content before the post renders. This changes D35's write-once rule: the driver now changes the written markup once, by adding the class. Facebook needs no change: the SDK loads with `xfbml=0` and parses only the container it is given.

### D40. TikTok default width

At the default `maxWidth` of 605, the 9:16 player measured 605×1076, taller than a laptop screen. TikTok's own embed code, from oEmbed and from the share dialog, is 325×578. With the maintainer's approval, the default is now 325 (D30).

## Release (Milestone 8, 2026-11-03)

### D41. Changesets did not see the package

`pnpm-workspace.yaml` listed only `playground`, so Changesets, which reads the workspace globs, left out the root package: `changeset status` failed with "Found changeset … for package social-embeds which is not in the workspace". The workspace now lists `.` as well. The lockfile is unchanged, and `pnpm install --frozen-lockfile` still passes.

### D42. Trusted publishing (D8)

- **Workflow:** `release.yml` follows the trusted-publishing workflow from [Changesets' automating guide](https://changesets.dev/guide/automating), with pnpm. It uses the separate `changesets/action` v2 sub-actions (`select-mode`, `version`, `pack`, `publish`), which the action recommends for trusted publishing. v2 targets Changesets v3, the CLI version used here. Only the publish job has `id-token: write`. It runs in the `npm` environment and publishes the tarball that the pack job built and checked. The pack and publish steps were replaced by staged publishing the next day (D43).
- **Who publishes:** in a pnpm workspace, `changeset publish` runs `pnpm publish <tarball> --access public --tag <tag> --no-git-checks --json` (source of `@changesets/cli` 3.0.3). pnpm 12 does the OIDC exchange itself: its binary reads `ACTIONS_ID_TOKEN_REQUEST_URL` and `ACTIONS_ID_TOKEN_REQUEST_TOKEN` and calls npm's `/-/npm/v1/oidc/token/exchange/package/`. No npm CLI version is involved; npm's own requirement (npm 11.5.1, Node 22.14) applies to `npm publish`. Under trusted publishing, pnpm attaches provenance to a public package from a public repository ([pnpm publish](https://pnpm.io/cli/publish)).
- **No silent fallback:** when the exchange fails, pnpm logs `Skipped OIDC: …` and falls back to configured credentials (pnpm 12.12.1 changelog; the message is in the binary). The release jobs have no npm token, and `setup-node` gets no `registry-url`, so there is nothing to fall back to and the publish fails. The setup steps also turn on npm's "Require two-factor authentication and disallow tokens".
- **Before the first publish:** not possible. [`npm trust`](https://docs.npmjs.com/cli/v11/commands/npm-trust) states that the package must already exist on the registry, and the website setting lives in the package's settings. `docs/releasing.md` therefore claims the name with a placeholder `0.0.0` that has only a `package.json`. 0.1.0 is then the first release from the workflow, with provenance, and the placeholder is deprecated.
- **Expiry:** a new trusted publisher must complete a publish within 2 days, or it expires ([npm docs](https://docs.npmjs.com/trusted-publishers), updated 2026-10-06).
- **Allowed actions:** a trusted publisher created after 2026-09-03 allows only `npm stage publish` unless `npm publish` is ticked as well. The first release run failed on 2026-11-04 with `403 … {"error":"OIDC permission denied for this action"}` from a connection without it: the exchange had worked, the publish was refused, and nothing was published. npmjs.com marks ticking `npm publish` as "Not recommended", so the maintainer chose staged publishing instead (D43).
- **First version:** 0.1.0, from a minor changeset (maintainer's choice).
- **Dry run:** `pnpm publish --dry-run` passes. The packed tarball is 26 KB with nine files: `dist/` (`index.js` starting with `"use client"`, `parser.js` without it, their shared chunk and type declarations), `README.md`, `LICENSE.md` and `package.json`.

### D43. Staged publishing

Maintainer decision, 2026-11-04: keep the trusted publisher at npm's default (stage only) and release through [staged publishing](https://docs.npmjs.com/staged-publishing). CI can only stage a version; it goes live when a maintainer approves it on npmjs.com or with `npm stage approve`, which always asks for two-factor authentication. Even a compromised workflow cannot release on its own.

Evidence:

- npm: a trusted publisher always allows `npm stage publish`; tokens from trusted publishing "cannot be used to approve from the stage queue"; and "Provenance is generated for staged packages on parity with direct publishes" (npm maintainer, [GitHub discussion #196675](https://github.com/orgs/community/discussions/196675), 2026-05-22). [`npm stage`](https://docs.npmjs.com/cli/v11/commands/npm-stage) needs npm 11.15.0 or later, and its `--provenance` defaults to off, so the workflow passes it.
- Changesets cannot stage ([changesets/changesets#2025](https://github.com/changesets/changesets/issues/2025), open). `changeset publish` only has `--otp`, `--tag`, `--from-pack-dir` and `--git-tag`.
- `pnpm stage publish` exists, but pnpm's docs do not say whether it uses OIDC. npm documents that its own `npm stage publish` does, so the stage step uses npm. GitHub's Node.js 24.22 ships npm 11.19.1 (nodejs.org release index), so nothing extra is installed. `npm stage publish <tarball> --access public --provenance --json` was dry-run with npm 11.19.1 against the packed 0.1.0 tarball.

The workflow:

- keeps Changesets' `select-mode` and `version` jobs;
- replaces its `pack` with `pnpm pack` plus `actions/upload-artifact`;
- replaces its `publish` with a `stage` job. That job downloads the tarball, runs `npm stage publish`, pushes a `v{version}` tag, creates a draft GitHub release from the `CHANGELOG.md` entry, and writes the stage id and approval steps to the job summary.

npm lists a staged version only once it is approved, so Changesets' `select-mode` keeps reporting `publish` until then. The `v{version}` tag marks a version as staged, and `pack` and `stage` are skipped while it exists. The tag is pushed after staging succeeds, so a failed stage leaves no tag and the next push retries. The workflow runs `bash` with `pipefail`, so a failed `npm stage publish` fails its step even though its output is piped through `tee`.

The new package's `0.0.0-stage` version, created a minute before the maintainer's `0.0.0` placeholder, is npm's placeholder for staged publishing ([staged publishing](https://docs.npmjs.com/staged-publishing)).

### D44. Facebook video iframe that shows the post text renders through the SDK

§5.4 keeps video embed code "as the iframe that came in", because its "aspect ratio is known from `width`/`height`". That holds only without the post text. With "Include full post" ticked, the Embed dialog produces `plugins/video.php?height=476&…&show_text=true&width=267` in a 267×591 iframe (`facebook/video-iframe-reel.html`, the first real video iframe code collected; D22 had none). The player is 267×476 and the other 115 px are for the text, which does not scale with the player. Reported from a host page, where the 267:591 box cut the text off.

Evidence (Chrome, 2026-11-11, the reel of that fixture):

- **Iframe as given**, in a 550 px wide 267:591 box (550×1217): the player takes 550×978 and the row of reactions below the text is cut off.
- **Through the SDK** (`fb-video`, `data-show-text="true"`, no `data-width`): the SDK sized the iframe to its content, with the whole text visible.

  | Box width | SDK iframe | Player (9:16) | Text |
  | --------- | ---------- | ------------- | ---- |
  | 267       | 267×885    | 475           | 410  |
  | 343       | 343×962    | 610           | 352  |
  | 360       | 360×973    | 640           | 333  |
  | 550       | 550×1233   | 978           | 255  |
  | 760       | 760×1548   | 1351          | 197  |

  The text's height is neither a ratio of the width nor a constant, so no CSS box can reserve it. Facebook's own 267×591 iframe leaves 115 px where the text needs 410: the embed code as given is cut off too.

- `show_text=1` shows the text as `true` does; `show_text=0` does not (both loaded as `plugins/video.php` iframes).
- The SDK sends `data-show-text` to the plugin as `show_text`: its iframe's query was `app_id, channel, container_width, href, locale, sdk, show_text`.

The rule: a `plugins/video.php` iframe whose `show_text` is `true` or `1` parses as `variant: 'sdk'` with `showText: true`, for the reason §5.4 gives for posts. `allowfullscreen`, `autoplay` and `show_captions` carry over as the options the SDK reads. `width` and `height` do not go to the SDK, because its video is fluid (D33), as the iframe is (D29); they are kept as the embed's `size` (D45). `t` is dropped: `fb-video` has no attribute for a start time. A video iframe without the text stays an iframe (D22, D29).

The cost: these embeds load the SDK, and their height is known only once it has rendered, so the placeholder is the SDK video's (D34).

### D45. `maxHeight`, and Facebook video embed code without its post text

D44 embeds are tall: the reel of its fixture is 343×962 on a 375 px phone and 550×1233 in a 550 px column. The maintainer found that too tall (2026-11-11). A height limit cannot apply while the text shows, because the text's height is unknown before rendering and grows as the box narrows (D44's table). Facebook offers nothing in between: `data-show-text` is the only documented attribute for the text (D22), and the text is inside a cross-origin iframe.

Maintainer decision, 2026-11-11: add `maxHeight`, and let `showText={false}` render such code as the plain iframe.

- **`maxHeight`** is a prop of the iframe-based embeds, beside `height`. With an aspect ratio, a height limit is a width limit: the wrapper's `max-width` becomes the smaller of `maxWidth` and `floor(maxHeight × width / height)`. Nothing else changes, so there is no layout shift and no new CSS. With a fixed `height`, it is the wrapper's `max-height`. Script-based embeds size themselves, so `<SocialEmbed>` and `FacebookEmbed` keep the prop off their wrappers, as they do `height`.
- **The parser keeps the player's size.** A D44 embed's `size` is the iframe's `width` and `height` parameters (267×476 in the fixture), not its attributes: the attribute height (591) includes the text.
- **`showText={false}`** on `FacebookEmbed`, for a video whose `size` is known, renders `plugins/video.php?href=…&show_text=false&width=…&height=…` in a box of the player's aspect ratio, with `allowfullscreen`, `autoplay` and `show_captions` when set. No SDK. Without a known size (video URLs, `fb-video` snippets) the video stays with the SDK, which then leaves the text out.
- **`variant`** stays `'sdk'` on the parsed embed: it names the path without host props.
- **Not done:** `showText` (true) on video embed code without the text keeps the iframe. `<SocialEmbed>` takes no platform options (D36), so a host that wants this uses `FacebookEmbed`.

Evidence (playground, 2026-11-11), the fixture with `showText={false}` and `maxHeight={640}`:

- Wrapper style `position:relative;width:100%;max-width:358px;aspect-ratio:267 / 476`; 358×638 at an 847 px wide viewport.
- In a 343 px container: 343×611. The iframe loaded, the player filled it and no text showed.
- The same sizes for YouTube Shorts (360 px wide at `maxHeight={640}`) are covered by tests only.

### D46. Instagram's or Threads' script added while the Facebook SDK loads

D38 marks a loaded SDK at the moment embed.js is added. It did not cover an SDK that finishes loading after embed.js was added and before it runs: there is nothing to mark yet, and the script then runs beside a loaded SDK and does nothing. D38's guess about D27's first run was this.

Reported from a host article with Facebook, X and Instagram embeds, all with `lazy` off (2026-11-11). The three scripts were added in the same task. After a client navigation the SDK's two files had loaded at 1709 and 1749 ms and embed.js at 1760 ms; `window.instgrm` never appeared, and no Instagram post rendered. On a direct load with the scripts in the HTTP cache the SDK was first again, with the same result. The loader waited 15 s and reported that Instagram did not initialise.

embed.js (fetched 2026-11-11) still begins with `(window.FB && !window.FB.__buffer) || (function () { … })()`, and it registers while it runs: its last module calls `PolarisEmbedSDKImpl.init()`, which calls `registerEmbedSDK("instagram", …)`. So at its `load` event, no registration beside a loaded SDK means that it skipped itself and changed nothing.

The loader (`skipped` on a `PlatformScript`): when a script's `load` event finds that it skipped itself, its tag is removed and the script is added again. `prepare` runs again and now marks the SDK. At most three tags are added in all, the retry limit of §6.2. Without a loaded SDK, a script that has not registered yet is waited for as before and never added twice.

Verified in Chrome on the playground's `/eager` page (one embed per script-based platform, `lazy` off), reached by client navigation. Instagram's first tag was held back until the SDK had loaded, to force the order. The loader then added the script again while `FB.__buffer === true`; Instagram registered and rendered (iframe `instagram-media-rendered`, 883 px tall), one embed.js tag was left in the page, and the mark was gone. Threads lost the same race on its own in that run and recovered the same way.

Still not covered, as in D38: a host page that adds the SDK and then Instagram's script itself.

### D47. CI builds the playground

D37 left the playground out of CI, so a change that broke the package in Next.js showed only when someone built or ran the playground by hand. The CI job now runs `pnpm --dir playground build` after the package's own checks, on Node 22, 24 and 26. `next build` type-checks every page against the built `dist/` and pre-renders all of them, which takes the `'use client'` directive and a server render of every sample (D37).

Checked on 2026-11-11: the build passes in about 5 s, and it fails when `'use client'` is removed from `src/index.ts` before the package is built.

### D48. Sample posts replaced

Instagram post `Dc85J9XNoGN` is gone (D37): `instagram.com/api/v1/oembed/` answers 404 for it. `instagram/post-captioned.html` is now the embed code of `https://www.instagram.com/p/DfPQchkG1tg/`, a captioned post of the `instagram` account that was already the playground's URL sample.

- **Source:** `https://www.instagram.com/api/v1/oembed/?url=…&maxwidth=540`, the `html` field, fetched on 2026-11-11 without a login or a token.
- **Same code as the Embed dialog's:** apart from the post code and the "A post shared by …" text, every element, attribute and inline style is the one in the code it replaces (D23), including `data-instgrm-captioned`, `data-instgrm-version="14"` and the protocol-relative script. Without `maxwidth` the inline style says `max-width:658px`; with 540 it says `max-width:540px`, as the Embed dialog code did.
- The `html` field ends after the script tag, without a newline.

Facebook: Meta's Embedded Posts documentation still shows its removed sample post (checked 2026-11-11), so `facebook/post-sdk-docs.html` stays as documented and remains a parser fixture. In the playground, that snippet now carries the maintainer's post from `facebook/post-iframe.html`, which `plugins/post.php` still renders, and the post URL sample and `/many` use the same post. The Instagram URL samples are the post above and a reel, `DfQCqMnhpsG`.

No removed post is left among the playground samples. The box for your own input still shows what a removed post does.

Checked in Chrome on 2026-11-11, in a visible window:

- `/instagram`: the new embed code rendered at 540 px wide and 1205 px tall, with its caption; the post and the reel from their URLs rendered 883 px tall. One `embed.js` tag.
- `/facebook`: the SDK snippet with the live post rendered 500×725, not the 202 px notice (D34); the post from its URL rendered 552×706.
- `/many`: both Facebook posts rendered, no skeleton was left after scrolling to the end, and each platform's script was on the page once.

## Wave 2 research (Milestone 1, 2026-11-18)

The VERIFY items of [wave-2-brief.md](./wave-2-brief.md), checked on 2026-11-18. The probes were static pages on `localhost:4173` that load each platform's iframe or script, with a `message` listener logging what the iframes post. The built-in browser pane refuses reddit.com and, after a few loads, stopped loading `embed.reddit.com` frames, so the Reddit and LinkedIn probes ran in Chrome.

### D49. Telegram: own iframe, height from `resize` messages

- **Embed code** (`telegram/widget-configurator*.html`): the configurator at `core.telegram.org/widgets/post` writes `<script async src="https://telegram.org/js/telegram-widget.js?24" data-telegram-post="telegram/83" data-width="100%">`. Its options add `data-userpic="false"`, `data-color="E22F38"`, `data-dark="1"` and, with a colour and dark together, `data-dark-color="F95C54"`. No blockquote form came out of it.
- **No handshake:** an iframe of `https://t.me/telegram/83?embed=1`, added without Telegram's script, posted `{"event":"resize","height":540}` and `{"event":"ready"}` from `https://t.me` about 90 ms after loading. At 360 px wide with the options it posted 443. The frame's `widget-frame.js` runs `initWidgetFrame({ auto_height: true })`, which checks the body's height every animation frame and posts `resize` whenever it changes, to any origin. The parent's `visible` and `focus` messages only start animations and are not needed.
- **Width:** `widget-frame.css` gives `body.body_widget_post` `min-width: 300px; max-width: 500px`, so the default `maxWidth` is 500.

### D50. Snapchat: every embeddable type is an iframe at `{url}/embed`

- **Embed code** (`snapchat/profile-share.html`, `snapchat/lens-share.html`): the Embed button on a profile (`/@teamsnapchat`) and on a Lens (`/lens/61141491143`, whose canonical id is `9c4b773c46ca43acba564858059f7d7a`) write the same markup. A `blockquote.snapchat-embed` with `data-snapchat-embed-width="416"`, `data-snapchat-embed-height="692"`, `data-snapchat-embed-url="{canonical url}/embed"`, `data-snapchat-embed-style="border-radius: 40px;"` and a title. Then an inline style (`height:650px; max-width:416px; min-width:326px` among others), two links to the canonical URL and "View more on Snapchat", then `embed.js`.
- **No Spotlight fixture:** on a Spotlight video, Share → Embed opens a "Spotlight is even better on your phone" app prompt instead of the code, at both 800 and 1400 px wide. Spotlight embed code is built from the shape above.
- **What renders** (416×692 iframes with the script's `allow`, `allowfullscreen` and `scrolling="no"`):

  | URL                                       | `/embed` result                            |
  | ----------------------------------------- | ------------------------------------------ |
  | `/spotlight/{id}`                         | renders                                    |
  | `/@{user}/spotlight/{id}`                 | renders (`/spotlight/{id}` redirects here) |
  | `/@{user}`                                | renders; has a Stories tab                 |
  | `/add/{user}`                             | 308 to `/@{user}/embed`, renders           |
  | `/lens/{hex id}`, `/lens/{numeric id}`    | renders                                    |
  | `/@{user}/highlight/{uuid}` (saved story) | renders                                    |
  | `/@{user}/{story id}` (one public story)  | 404                                        |
  | `/p/{uuid}` (publisher story)             | 400                                        |

  Public stories therefore embed only inside the profile embed. No `/embed` page posts any message, so all use a fixed aspect ratio, 416:692.

- **Headers:** every `/embed` page sends `Content-Security-Policy: frame-ancestors *`. A Lens also sends `X-Frame-Options: DENY`, which browsers ignore when `frame-ancestors` is present, and it rendered.

### D51. Pinterest: two kinds of embed code; both render through the widget

- **Widget code** (`pinterest/widget-docs.html`): `<a href="https://www.pinterest.com/pin/{id}/" data-pin-do="embedPin">` and `pinit.js`, assembled from the two snippets of Pinterest's [widgets](https://developers.pinterest.com/docs/web-features/widgets/) and [add-ons](https://developers.pinterest.com/docs/web-features/add-ons-overview/) docs. The widget builder now redirects to the docs.
- **oEmbed code** (`pinterest/oembed-iframe.html`): `pinterest.com/oembed.json` returns `<iframe src="https://assets.pinterest.com/ext/embed.html?id={id}&src=oembed" height="436" width="450" frameborder="0" scrolling="no">`. Rendered, it shows a pin card about 360 px wide inside the fixed 450×436 frame and posts no message: the height fits one width only, like Facebook's `plugins/post.php` (§5.4). The endpoint is listed on [oembed.com](https://oembed.com/providers.json) (scheme `https://www.pinterest.com/*`, discovery on), but Pinterest's developer docs mention neither it nor `ext/embed.html`; the widget is the only documented embed.
- **The widget** (`pinit_main.js` loaded directly):
  - `window.PinUtils` has `build`.
  - On load it builds every anchor with `data-pin-do` on the page, and leaves an anchor without the attribute alone.
  - `PinUtils.build(element)` builds only that subtree: an anchor with `data-pin-do` outside it stayed an anchor.
  - The pin is drawn into the page, not an iframe: the anchor becomes `span.PIN_{n}_embed_pin` with `data-pin-id`, whose height follows its content.
  - Widths: 236 by default and for `small`, 345 for `medium`, 600 for `large`.
- **Maintainer decision, 2026-11-18:** oEmbed iframe code renders through the widget, as Facebook post iframes do through the SDK. Both inputs then share one path, the D39 pattern (anchor written without `data-pin-do`, added before `build`), and one ready signal (the anchor replaced by `span[data-pin-id]`).

### D52. Reddit: own iframe, no `embed_host_url`, height from `resize.embed`

- **Embed code** (`reddit/post-share.html`, `reddit/comment-share.html`, pasted by the maintainer from Share → Embed):
  - **Post:** `blockquote.reddit-embed-bq` with `style="height:316px"` and `data-embed-height="316"`, links to the post, its author and the subreddit, then `widgets.js`.
  - **Comment:** the link is `/r/{sub}/comments/{postId}/comment/{commentId}/` (not `…/{slug}/{commentId}/`), with `data-embed-height="240"` and no inline style.
- **What `widgets.js` builds** (probe with the pasted code):
  - **Post `src`:** `https://embed.reddit.com/r/bulgaria/comments/1xz8iq4/{slug}/?embed=true&ref_source=embed&ref=share&utm_medium=widgets&utm_source=embedv2&utm_term=23&utm_name=post_embed&embed_host_url={page}`.
  - **Comment `src`:** the same, with `showmedia=false&showmore=false&depth=1&utm_name=comment_embed`.
  - **Attributes:** `width="640px"`, `sandbox="allow-scripts allow-same-origin allow-popups"`, `allow="clipboard-read; clipboard-write"`.
  - **Height:** each frame posted `{"type":"resize.embed","data":316}` (comment: 220) from `https://embed.reddit.com`.
- **Without the script** (own iframes, Chrome): `?embed=true` alone, no query at all, no slug, `theme=dark`, 340 px wide, and both comment queries all rendered and posted `resize.embed`. **`embed_host_url` is not needed**, so the package does not send it (brief §2.4).
- In Chrome the post title rendered in English, a machine translation of the Bulgarian original. `data-embed-locale` is the attribute that sets it.
- Older comment permalinks (`/comments/{postId}/{slug}/{commentId}/`) returned an `embed.reddit.com` page of the same size as the `comment/` form (337938 and 337949 bytes). Weak evidence that both work; the parser accepts both.

### D53. LinkedIn: fixed iframe, activity URNs embed, consent banner inside

- **Embed code** (`linkedin/post-collapsed.html`, `linkedin/post-full.html`, pasted by the maintainer): `<iframe src="https://www.linkedin.com/embed/feed/update/urn:li:share:{id}[?collapsed=1]" height width="504" frameborder="0" allowfullscreen="" title="Embedded post">`. The dialog's "less text" option adds `?collapsed=1` (height 670 for an image post); the full post was 879.
- **No height messages:** no frame posted anything in 8 s. Content taller than the frame scrolls inside it (a scrollbar shows), at 504 and at 340 px, where the text reflows taller.
- **Activity URNs:** each embed page names its post's activity URN (`urn:li:activity:7527261038006697984` for share `7527261037016817664`). `/embed/feed/update/urn:li:activity:{id}` renders the same post, so post URLs (`/posts/{slug}-activity-{id}-…`) map to it. A share id under `ugcPost` is a 404.
- **Consent banner:** from Bulgaria, every frame opens with "LinkedIn respects your privacy" and Accept/Reject buttons, about 210 px tall, over the top of the post until the visitor answers. Not ours to hide; the README states it.
- **Headers:** `frame-ancestors *`.
- **Default height: 670** (maintainer decision, 2026-11-18), LinkedIn's own height for the collapsed image post. Two samples (670 collapsed, 879 full) were too few for the brief's measurement. A taller post scrolls inside the frame; a shorter one leaves space below it.

## Wave 2 parser (Milestone 2, 2026-11-18)

### D54. What the parser returns for the wave 2 platforms

| Platform  | `kind` / `variant`                                   | `id`                                              | Canonical `url`                                                                 |
| --------- | ---------------------------------------------------- | ------------------------------------------------- | ------------------------------------------------------------------------------- |
| Telegram  | post / iframe                                        | `{channel}/{post}`                                | `https://t.me/{channel}/{post}`                                                 |
| Snapchat  | video / iframe (Spotlight), post / iframe (the rest) | Spotlight id, username, Lens id or highlight uuid | `https://www.snapchat.com/…` without `/embed`; `/add/{user}` becomes `/@{user}` |
| LinkedIn  | post / iframe                                        | the URN, `urn:li:{activity\|share\|ugcPost}:{id}` | `https://www.linkedin.com/feed/update/{urn}/`                                   |
| Reddit    | post / iframe (posts and comments)                   | post id, or comment id                            | `…/r/{sub}/comments/{post}/`, or `…/comment/{comment}/`, without the title slug |
| Pinterest | post / sdk                                           | pin id                                            | `https://www.pinterest.com/pin/{id}/`                                           |

- **Telegram's embed code is a single `<script>`.** D14 requires one embed element beside the scripts; `parseEmbed` now also accepts exactly one script with no content when a platform reads it as its embed (`parseScript`). Only Telegram does. The script must carry `data-telegram-post` and none of the login, discussion or share attributes.
- **Options** follow D18's naming: Telegram's `data-dark-color` is `darkColor`, `data-single` (read by presence) is `single: true`; Reddit's `data-embed-*` keep their names after the prefix (`showmedia`, `locale`); Snapchat's `data-snapchat-embed-title` is `title`; Pinterest's `data-pin-width` is `width`. LinkedIn's iframe query is kept as given (`collapsed: 1`).
- **Sizes:** Snapchat's `data-snapchat-embed-width`/`height` and LinkedIn's iframe attributes are `size`. Reddit's `data-embed-height` is `size.height`: the starting height until the frame reports its own.
- **Snapchat links:** every link inside the blockquote must name the content of `data-snapchat-embed-url`, else `null`. Its inline `style` and `data-snapchat-embed-style` are ignored.
- **No `fallbackHtml`** for any of the five (brief §2).

## Message-sized iframes (Milestone 3, 2026-11-18)

### D55. `IframeEmbed` takes its height from the frame's messages

Telegram and Reddit frames post their own height (D49, D52); LinkedIn's do not (D53). `IframeEmbed` gains a third sizing mode beside the aspect ratio (D29) and a fixed `height`: a `messageHeight` of `{ origin, read }`.

- **Layout:** the wrapper has `width` and `maxWidth` and a `height` of `startHeight` until the first height arrives, then that height. No aspect ratio, and `height`/`maxHeight` do not apply.
- **Accepted messages:** only from `iframe.contentWindow` and only from `origin`. `read(event.data)` returns the height or `undefined`; if it throws, the message is ignored. Heights outside 1–50,000 px are ignored; others are rounded up.
- **Rendered:** the first accepted height removes the placeholder and calls `onLoad`, once. The iframe's `load` event does not count, because the frame loads before its post has a height.
- **Timeout:** if no height arrives within 15 s of the iframe being created, the placeholder is removed, the frame shows at `startHeight`, and `onError` is called. There is no retry, unlike the script loader (§6.2): reloading the same iframe would load the same page. The brief (§3.2) assumed the retry would apply.
- **Unmount** removes the listener and the timer.

Tests fake the messages (`test/components/iframe-embed.test.tsx`), including the wrong origin, the wrong window, data that is not JSON, and absurd heights. Checked in Chrome with the Telegram and Reddit components (D56).

## Wave 2 iframe components (Milestone 4, 2026-11-18)

### D56. `TelegramEmbed`, `RedditEmbed`, `SnapchatEmbed`, `LinkedInEmbed`

| Component       | `src`                                                | Size                                                                           | Default `maxWidth`         | Option props                                                         |
| --------------- | ---------------------------------------------------- | ------------------------------------------------------------------------------ | -------------------------- | -------------------------------------------------------------------- |
| `TelegramEmbed` | `https://t.me/{post}?embed=1&…`                      | messages from `https://t.me`, starts at 300                                    | 500                        | `userpic`, `color`, `dark`, `darkColor`                              |
| `RedditEmbed`   | `https://embed.reddit.com{path}?embed=true&…`        | messages from `https://embed.reddit.com`, starts at `data-embed-height` or 316 | 640                        | `theme`, `showMedia`, `showTitle`, `showUsername`, `locale`, `depth` |
| `SnapchatEmbed` | `{url}/embed`                                        | aspect ratio, embed code size or 416:692                                       | 416                        | none                                                                 |
| `LinkedInEmbed` | `https://www.linkedin.com/embed/feed/update/{urn}?…` | fixed: `height`, else embed code height, else 670                              | embed code width, else 504 | `collapsed`                                                          |

- **Query values as each platform's script writes them:** Telegram's options go in its script's order, `userpic` as `true`/`false`, other booleans as `1`/`0`, and `single` only when set. Reddit's booleans stay `true`/`false`. Embed code options come first and props replace them.
- **Attributes copied from each script:** Reddit's `sandbox` and `allow`, Snapchat's `allow` (Lenses use the camera), `scrolling="no"` for Telegram, Reddit and Snapchat. `IframeEmbed` gains `sandbox`.
- **Titles:** "Telegram post", "Reddit post", "LinkedIn post"; Snapchat uses the embed code's `data-snapchat-embed-title`, else "Snapchat".
- **`height`/`maxHeight`** are not props of `TelegramEmbed` and `RedditEmbed`, which size themselves.

Checked in Chrome on 2026-11-18 on a temporary playground page, one embed of each kind from its URL with `lazy` on, scrolled into view in turn. All eight called `onLoad`, and no placeholder was left:

- Telegram at 500 px became 384 px tall; at 360 px with dark theme, a red accent and no author photo it became 443 px. The whole post showed, with no scrollbar.
- Reddit: the post 640×316, the comment in dark theme 640×220.
- Snapchat: the profile and the Spotlight video at 416×692.
- LinkedIn: share and activity URNs (`collapsed`) at 504×670.

### D57. `verifyEmbed` requires the canonical URL

A post-commit security review of Milestone 4 found that `RedditEmbed` built its iframe `src` by cutting a fixed-length `https://www.reddit.com` off `embed.url`. `verifyEmbed` checked only that `matchUrl(embed.url)` gave the same platform and id, so a host-built embed with `url: 'https://reddit.com/r/ab/comments/1xz8iq4/'` passed. The cut then left `b/comments/…`, and the iframe loaded `https://embed.reddit.comb/comments/…`, a host the package never meant to frame. `TelegramEmbed` and `SnapchatEmbed` also build `src` from the URL, where a query or fragment would have reached the iframe.

The fix: `verifyEmbed` also requires `matchUrl(embed.url).url === embed.url`, for every platform. The parser and `matchUrl` already write the canonical form for every fixture (checked for all 27 on 2026-11-18), so only hand-built embeds with another URL form are now rejected, with `onError`. Tests: a `twitter.com` URL for an X post, the Reddit URL above, and a Telegram URL with a query and fragment are all rejected, and `RedditEmbed` with that URL renders no iframe.

## Pinterest widget (Milestone 5, 2026-11-18)

### D58. `PinterestEmbed` drives the widget per pin

- **Script:** the loader adds `https://assets.pinterest.com/js/pinit_main.js` itself, not `pinit.js`, which only adds `pinit_main.js` with a random query (D51). A host's own `pinit.js` or `pinit_main.js` is recognised, and the loader waits for its `PinUtils` instead of adding a second script. Ready means `PinUtils.build` is a function.
- **Markup:** `<a href="{canonical pin url}">` with `data-pin-width`, `data-pin-lang` and `data-pin-terse` from the embed code, and no `data-pin-do`.
- **Render:** the driver adds `data-pin-do="embedPin"` to the link, then calls `PinUtils.build(container)`. This is the D39 pattern: `pinit_main.js` builds every link with that attribute on the page when it loads. The pin has rendered when `span[data-pin-id]` appears in the container. Without `PinUtils.build` the driver throws, and the embed retries (§6.2).
- **Width:** the pin has a fixed width per `data-pin-width`, and the default `maxWidth` is that width: 236 (default and `small`), 345 (`medium`), 600 (`large`). The prop is `pinWidth`, because `width` is the wrapper's (D33). The skeleton is 270 px tall, close to a landscape pin at 236 px.
- **No fallback content:** the embed code's link has no text.

Checked in Chrome on 2026-11-18, on a temporary playground page with three pins from their URLs (default, `large`, and `medium` 3000 px below), `lazy` on:

- The two pins in view rendered at 236×278 and 600×550 and called `onLoad`.
- The third stayed an unbuilt link with its skeleton until it was scrolled near, then rendered at 345×360.
- `pinit_main.js` was on the page once.

## Wave 2 dispatcher and playground (Milestone 6, 2026-11-18)

### D59. `<SocialEmbed>` routes the wave 2 platforms

- **Routing:** `telegram`, `snapchat`, `linkedin`, `reddit` and `pinterest` go to their components. `height` and `maxHeight` reach Snapchat and LinkedIn, the fixed-size iframes, and not Telegram, Reddit or Pinterest, which size themselves (D36 still holds: no platform options on the dispatcher).
- **Props left off the dispatcher:** the new option names (`userpic`, `dark`, `darkColor`, `theme`, `showMedia`, `showTitle`, `showUsername`, `depth`, `collapsed`, `pinWidth`) join the D36 list. `color` and `locale` were already there.
- **Playground:**
  - One page per new platform, with every fixture, the URL samples, and an embed parsed on the server. The Snapchat Spotlight and Pinterest docs codes are derived (D50, D51).
  - `/many` has 8 more embeds before the X posts, so X still loads last.
  - `/eager` adds a Pinterest pin.
  - The script bar counts Pinterest.

Checked in Chrome on 2026-11-18, `next build` passing first:

- **Client navigation:** from the home page through `/telegram`, `/reddit`, `/snapchat`, `/linkedin` and `/pinterest`, with every article scrolled into view, the same document stayed loaded.
  - All 20 embeds rendered with no skeleton left: Telegram 500 px wide at 384, 367 and 622 px tall; Reddit 640×316 and 640×220; Snapchat 416×692; LinkedIn 504×879 and 504×670; Pinterest 236×278.
  - `pinit_main.js` was added once and kept across navigation.
- **`/many` and `/eager`:** both rendered every embed, loaded directly and reached by client navigation. Each script was on the page once.
- **Not reproduced:** on the first run of `/many` after that tour, five Instagram and Threads embeds kept their skeletons, and Threads' script was never added. That run overlapped a script of mine that froze the tab for 45 s. Three later runs passed: the same tour, `/pinterest` then `/many`, and `/many` loaded directly. The cause was not found.
- **Investigated on 2026-11-19, not reproduced:** five more runs in Chrome, on temporary pages that logged every script tag added, loaded, failed or removed, and every `onLoad` and `onError`. All embeds rendered every time.
  - `/many` loaded directly and scrolled at 200 ms per embed.
  - The first run's two tours of the new pages, then client navigation to the page, from a fresh document.
  - The same with every script already on the page.
  - Instagram, Threads and Facebook embeds mounted with `lazy` off while the tab was hidden: all five rendered within 0.8 s, still hidden.

  In one run Instagram's script skipped itself beside the loading SDK and was added again, as D46 designed. The loader removes a tag only after the browser reports that it failed to load, or after it skipped itself (D46), and a skipped tag is added again. So the first run's missing Threads tag means `threads.com/embed.js` failed three times in a row, or no Threads embed came near the viewport. With Instagram's posts not rendering in the same run, this points to Meta's servers not answering that browser for a while, not to the package; that stays unproven. Forcing `threads.com/embed.js` to fail on `/many` gives the same picture: the Threads embed keeps its skeleton, the bar counts Threads 0, and after the retries `onError` reports `social-embeds: could not load https://www.threads.com/embed.js`. `/many` now shows each embed's `onError` message under it, so a repeat names its cause.

## Wave 3 research (Milestone 1, 2026-11-19)

The VERIFY items of [wave-3-brief.md](./wave-3-brief.md). Frames were probed in Chrome on a static page on `localhost:4173` with a `message` listener, as in wave 2.

### D60. Spotify: fixed-height iframe, video shows at 16:9

- **Embed code** (`spotify/oembed-*.html`, from `open.spotify.com/oembed?url=…`): `<iframe style="border-radius: 12px" width="100%" height="…" title="Spotify Embed: …" frameborder="0" allowfullscreen allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy" src="https://open.spotify.com/embed/{type}/{id}?utm_source=oembed">`.
- **Heights by type:** track 152, episode 152, album 352, artist 352, playlist 352, all `width="100%"`. An audiobook's oEmbed failed (the id tried may not exist). These are the defaults for URL input (maintainer decision, brief §2.1).
- **A video show** (`show/4rOoJ6Egrf8K2IrywzwOMk`) comes back as `/embed/show/{id}/video` at `width="624" height="351"`: a 16:9 player, so it renders with that aspect ratio, not a fixed height. Its title names the latest episode.
- **No height messages:** every Spotify frame posted only `{"type":"ready"}` from `https://open.spotify.com`.
- **Not seen:** the Embed dialog itself (it needs a signed-in account); `theme=0` loaded without error.

### D61. Vimeo: aspect ratio from `width`/`height` or from the wrapper's padding

- **oEmbed code** (`vimeo/oembed.html`): `<iframe src="https://player.vimeo.com/video/76979871?app_id=122963" width="480" height="270" … referrerpolicy="strict-origin-when-cross-origin" title="…">`. The frame posted `{"event":"ready"}` from `https://player.vimeo.com` and no height.
- **Responsive code** (`vimeo/responsive-docs.html`), from [Vimeo's help center](https://help.vimeo.com/hc/en-us/articles/12426486963857): `<div style="padding:56.25% 0 0 0;position:relative;"><iframe src="https://player.vimeo.com/video/{id}?badge=0&amp;autopause=0&amp;player_id=0&amp;app_id=58479" frameborder="0" allow="…" style="position:absolute;top:0;left:0;width:100%;height:100%;" title="…"></iframe></div><script src="https://player.vimeo.com/api/player.js"></script>`.
  - The help page's own example appends autoplay parameters with a second `?`, a malformed URL. The fixture drops them; it is derived.
  - The iframe has **no `width` or `height`**: the video's ratio is only in the wrapper's top padding (56.25% is 16:9). The parser reads that percentage as the aspect ratio, and accepts exactly this wrapper and `player.js` (maintainer decision, brief §2.2).
- **Not seen:** the Share → Embed dialog, which logged-out visitors do not get on vimeo.com.

### D62. Twitch: `parent` must be the page's host

- **Embed code** (`twitch/docs-*.html`): the channel, VOD and collection examples of [Twitch's embed docs](https://dev.twitch.tv/docs/embed/video-and-clips/), with `parent=streamernews.example.com`.
- **On `localhost`:**
  - `parent=localhost` played: the frame posted `UPDATE_STATE`, `video.ready`, `ready` and, for an offline channel, `offline` events from `https://player.twitch.tv`.
  - With `parent=example.com`, or no `parent`, the frame loaded and posted nothing.
- **So** the package drops every `parent` from the input and sets `parent={location.hostname}` (brief §2.3).
- **Not checked:** a host on plain HTTP other than `localhost`, and subdomains.

### D63. Dailymotion: every embed needs a Player ID

- **oEmbed code** (`dailymotion/oembed.html`): `<iframe frameborder="0" width="480" height="269" src="https://geo.dailymotion.com/player.html?video=xbxskia&" allowfullscreen allow="autoplay; fullscreen; picture-in-picture; web-share">`. The size is the video's own ratio (a vertical video gave 480×847).
- **That URL returns 403 `Forbidden`**, in Chrome and with curl, for every video tried and with any referrer. `www.dailymotion.com/embed/video/{id}` redirects (301) to it.
- **Dailymotion's [migration guide](https://developers.dailymotion.com/reference/migration-guide-new-embed-endpoint):** every embed needs a Player ID, created in the publisher's Dailymotion Studio. URLs without one may be rejected with 403. The legacy endpoint has been retired step by step since 2024-09-16.
- `geo.dailymotion.com/player/{playerId}.html?video={id}` returned 200; dailymotion.com itself uses its own player `xtv3w`.
- **Consequences:**
  - Embed code from a publisher's Studio carries the Player ID and can render.
  - Dailymotion's own oEmbed code and every URL have none.
  - The package must not borrow another account's Player ID.
- **Maintainer decision, 2026-11-19: Player ID only.**
  - Embed code whose iframe carries a Player ID (`geo.dailymotion.com/player/{playerId}.html?video={id}`) renders as given.
  - Embed code without one, Dailymotion's oEmbed code included, and every URL render only when the host passes its own `playerId` prop; otherwise `onError`.
  - The package never uses a Player ID the host did not give it.
- **Documented snippet** (`dailymotion/player-id-docs.html`, from [Dailymotion's iframe docs](https://developers.dailymotion.com/docs/iframe-web)): a `div` with `position:relative;padding-bottom:56.25%;height:0;overflow:hidden;` around the iframe, whose `width` and `height` are `100%`. As with Vimeo (D61), the ratio is only in the wrapper's padding, and the wrapper is accepted as Dailymotion's own.
- **Playlists** (`?playlist={id}`, alone or after a video) are left out of wave 3.

## Wave 3 parser (Milestone 2, 2026-11-19)

### D64. What the parser returns for the wave 3 platforms

| Platform    | `kind` / `variant`                                 | `id`                                                              | Canonical `url`                                                                                            |
| ----------- | -------------------------------------------------- | ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Spotify     | post / iframe; video / iframe for `/embed/…/video` | the 22-character id                                               | `https://open.spotify.com/{type}/{id}`                                                                     |
| Vimeo       | video / iframe                                     | the video number                                                  | `https://vimeo.com/{id}`, or `https://vimeo.com/{id}/{hash}` for an unlisted video                         |
| Twitch      | video / iframe                                     | channel name (lower case), VOD number, collection id or clip slug | `https://www.twitch.tv/{channel}`, `…/videos/{id}`, `…/collections/{id}`, `https://clips.twitch.tv/{slug}` |
| Dailymotion | video / iframe                                     | the video id (`x…`)                                               | `https://www.dailymotion.com/video/{id}`                                                                   |

- **Platform wrappers (D14 extended):** Vimeo's and Dailymotion's documented responsive snippets are accepted. The wrapper `div` must have only a `style` attribute, in exactly the form each platform writes (`padding:{n}% 0 0 0;position:relative;` for Vimeo, `position:relative;padding-bottom:{n}%;height:0;overflow:hidden;` for Dailymotion), around exactly one iframe. Anything else around the iframe is still rejected.
- **Ratio from padding:** the wrapper's percentage becomes `size`, reduced to the smallest whole numbers: 56.25% is `{ width: 16, height: 9 }`, 177.78% is `{ width: 5000, height: 8889 }`. For these two platforms `size` is then a ratio, not pixels; the components use it as an aspect ratio either way.
- **Fragments:** `parseUrl` now also returns the fragment, for Vimeo's `#t=` start time, kept as the `t` option.
- **Options dropped as tracking or ids:** Spotify `utm_source` and `si`; Vimeo `h` (kept in the URL instead), `app_id`, `player_id`; Twitch every `parent` (D62). Twitch keeps only `autoplay`, `muted` and `time`.
- **Twitch's precedence** follows its player: `channel`, then `video`, then `collection`. A `twitch.tv/{name}` URL is a channel unless the name is one of Twitch's own top-level pages (`directory`, `videos`, `settings`, …).
- **Spotify URLs** render the audio player: a page URL cannot tell a video show from an audio one. Only embed code with `/video` is a `video`.
- **Dailymotion:** a Player ID in the iframe (`/player/{id}.html`) becomes the `playerId` option; `player.html` and `www.dailymotion.com/embed/video/{id}` parse without one (D63). Playlists return `null`.

## Twitch's parent (Milestone 3, 2026-11-19)

### D65. `IframeEmbed` adds the page's host to the `src`

Twitch plays only when `parent` names the page's host (D62), which is not known on the server. `IframeEmbed` gains `hostParam`: when it creates the iframe, it appends `{hostParam}={location.hostname}` to the `src` (`&`, or `?` when the `src` has no query). The iframe is never in the server HTML (D28), so the host is read only in the browser, and the server and client renders still match. Only `TwitchEmbed` uses it.

Not covered: a page that is itself framed by another site. Twitch then needs that site's host as a second `parent`, which the package cannot know; a host page in that situation passes Twitch's embed code through `fallback`.

Tests: the parameter is added with `&` and with `?`, and the server HTML has no iframe. Checked in a browser with `TwitchEmbed` (D66).

## Wave 3 components (Milestone 4, 2026-11-19)

### D66. `SpotifyEmbed`, `VimeoEmbed`, `TwitchEmbed` and `DailymotionEmbed`

All four are `IframeEmbed`s. Each takes the platform's own player parameters as props; a prop replaces the same option from the embed code.

- **Spotify:** a fixed height, as LinkedIn (D53): the `height` prop, else the embed code's, else 152px for a track or episode and 352px for the rest (D60). Chapters and audiobooks get 352px until their oEmbed height is measured. A video show (`/embed/show/{id}/video`) keeps its aspect ratio instead. The wrapper gets Spotify's `border-radius: 12px` with `overflow: hidden`; the `style` prop replaces it. Option: `theme` (`0` for the dark player).
- **Vimeo:** 16:9, or the embed code's ratio. An unlisted video's hash goes back in as `h`, and the start time as `#t=` (prop `t`). Booleans become `1`/`0`. `player.js` is not loaded: the package sizes the frame itself.
- **Twitch:** 16:9, or the embed code's ratio, with `hostParam="parent"` (D65). `autoplay` and `muted` are sent as `true`/`false`, which is what Twitch reads; `time` as given. No `allow` list, as in Twitch's own code.
- **Dailymotion:** the Player ID is the `playerId` prop, else the embed code's (D63). With neither, or with one that is not `x` and 3 to 12 lowercase letters or digits, the component renders nothing and calls `onError`; the check also keeps the id from changing the iframe path. The `src` is always `geo.dailymotion.com/player/{playerId}.html?video={id}`. Options: `mute`, `startTime`, `loop`.

**Browser check** (Chrome, playground dev server on `localhost`, 2026-11-19):

- Spotify track 152px and playlist 352px high, both rounded; `theme=0` gave the dark player. Vimeo played at 16:9.
- Twitch: the iframe got `parent=localhost`, and the channel and VOD frames posted `UPDATE_STATE` events, which they do only for an accepted `parent` (D62). The channel showed its offline screen. The docs' VOD (`v40464143`) showed Twitch's "Failed to determine content classification" notice, a property of that old video.
- Dailymotion: `geo.dailymotion.com/player/x8lr5.html?video=x84sh87&mute=true` returned 200 and loaded the player, which then showed "Playback error". The same URL opened on its own showed the same error, so it comes from the docs' sample player and video, not from the component. A publisher's own Player ID and video are still to be tried.
- Without a Player ID, `onError` got the expected message and nothing rendered. In development it was called twice: React's Strict Mode runs effects twice.
- Every `onLoad` fired.

## Wave 3 dispatcher and playground (Milestone 5, 2026-11-19)

### D67. `<SocialEmbed>` routes the wave 3 platforms

- **Routing:** `spotify`, `vimeo`, `twitch` and `dailymotion` go to their components. All four are iframes, so `height` and `maxHeight` reach them.
- **No Player ID on the dispatcher** (maintainer decision, 2026-11-19): D36 holds, and `<SocialEmbed>` takes no `playerId`. It renders Dailymotion only from embed code that carries a Player ID; a Dailymotion URL, or code without one, renders nothing and `onError` reports `social-embeds: a Dailymotion embed needs a Player ID: pass playerId to DailymotionEmbed`. A host that has a Player ID and URLs uses `DailymotionEmbed`.
- **Props left off the dispatcher:** the new option names join the D36 list: Vimeo's (`autopause`, `background`, `byline`, `dnt`, `keyboard`, `muted`, `pip`, `portrait`, `quality`, `speed`, `title`, `transparent`, `t`, …), Twitch's (`time`) and Dailymotion's (`playerId`, `mute`, `startTime`). `title` is new to the list, so the dispatcher no longer takes a `title` attribute for its wrapper `div`. Spotify's `theme` was already there.
- **Playground:**
  - One page per new platform, with every wave 3 fixture except Twitch's collection example (its id is a placeholder) and the URL samples. The Dailymotion page adds `DailymotionEmbed` with the Player ID from Dailymotion's docs.
  - Embed code and URL samples on the platform pages now show their `onError` message, as `/many` does (D59). `ReportedEmbed` takes `html` as well as `url`.
  - `/many` has a Spotify track, a Vimeo video and a Twitch channel before the X posts. Dailymotion is left out: a URL cannot render through `<SocialEmbed>`.

Checked in Chrome on 2026-11-19, against `next build` and `next start`:

- **Client navigation** from the home page through `/spotify`, `/vimeo`, `/twitch` and `/dailymotion`, with every section scrolled into view: the same document stayed loaded, and no skeleton was left.
  - Spotify: track and episode 760×152, playlist and album 760×352, the video show 760×427.
  - Vimeo: five frames at 760×427. Twitch: four frames at 760×427, each with `parent`.
  - Dailymotion: the three frames with Player ID `x8lr5` at 760×427. The oEmbed code and the URL showed the Player ID message. The players show Dailymotion's "Playback error" for the docs' sample video, as in D66.
- **`/many`**, loaded directly and scrolled twice: 31 embeds, no `onError` message and no skeleton. Spotify 760×152, Vimeo and Twitch 760×427. Each script was on the page once.

## Wave 3 security review (2026-11-19)

### D68. Options never replace the verified content

`verifyEmbed` checks an `embed`'s `url`, `id` and shape (D35, D57), not its `options`. A host-built embed could therefore carry options named like the content parameters, and `query` keeps the first position of a key but the last value. So `{ options: { channel: 'other' } }` on a verified Twitch channel turned into `?channel=other`, and the same held for Dailymotion's `video` and Vimeo's `h`.

- Components drop those keys from the options with `optionsWithout`, as `FacebookVideoIframe` already drops `href`:
  - Twitch: `channel`, `video`, `collection`, `clip`, and `parent`, which `IframeEmbed` adds itself (D65).
  - Dailymotion: `video` and `playlist` (playlists are left out, D63). The Player ID was already taken out of the options.
  - Vimeo: `h`, which comes only from the verified URL.
- The iframe host stays fixed in every case, so the impact was other content from the same platform, not another origin.
- Not changed: YouTube's `list` and `playlist` are documented options that the embed code and props set on purpose. Reddit's `embed` and the other components take their content from the URL path.

Tests: a host-built embed with each reserved key renders the verified content, and Twitch gets exactly one `parent`.

## Dailymotion playback (2026-11-19, after 0.4.0)

### D69. Dailymotion's "Playback error" comes from its stream CDN

D66 and D67 saw the docs' player (`x8lr5`) show "Playback error" for its demo video. Checked again in Chrome on 2026-11-19:

- `api.dailymotion.com/video/x84sh87` reports the demo video as published, public and not geoblocked.
- On a static page on `localhost:4173`, `geo.dailymotion.com/player/x8lr5.html?video={id}&mute=true` played the demo video and two public news videos (`xby33jy`, `xby33ki`), muted, on the first load.
- On `/dailymotion` in the playground, `DailymotionEmbed` played the demo video in the first player.
- Every later load failed, on the static page, in the playground, and with the player URL opened on its own outside any embed. The player, its metadata and its recommendations loaded with 200. The video's stream manifest (`cdndirector.dailymotion.com/cdn/manifest/video/{id}.m3u8`) returned 403.

So the component builds a working `src`, and the player loads and can play. The 403 comes from Dailymotion's stream CDN with or without the package. It looks like a limit on the docs' sample player after a few plays; that is not proven. Whether a publisher's own Player ID has the same limit still needs one of its own videos.

## Wave 4 research (Milestone 1, 2026-11-20)

The VERIFY items of [wave-4-brief.md](./wave-4-brief.md). Frames were probed in Chrome on a static page on `localhost:4173` with a `message` listener, as in waves 2 and 3. Share and Embed dialog code was read from each platform's own page; cookie banners were declined.

### D70. Bluesky: embed code and DID URLs, an iframe that posts its height

- **Embed code** is what `embed.bsky.app/oembed` returns (`bluesky/oembed.html`): a `blockquote.bluesky-embed` with `data-bluesky-uri` (the AT URI) and `data-bluesky-cid`, the post text in a `p`, author and post links with `?ref_src=embed`, and `embed.js`. The post link carries the DID, not the handle.
- **`embed.js`** scans the whole node it is given (`document` by default) for `[data-bluesky-uri]` and replaces each with `https://embed.bsky.app/embed/{did}/app.bsky.feed.post/{rkey}?id={random}&ref_url={page}`; `data-bluesky-embed-color-mode` becomes `colorMode`. It exposes `window.bluesky.scan`.
- **The frame** posts `{ height, id }` as an object, from `https://embed.bsky.app`, once it has painted: a frame that has not been on screen posts nothing. Without `id` it still posts, with `id: null`. The post rendered at 682 px for 600 px wide.
- **Parser:** canonical `https://bsky.app/profile/{did}/post/{rkey}`, `id` `{did}/app.bsky.feed.post/{rkey}`, `kind: 'post'`. Options: `cid`, and `colorMode` from `data-bluesky-embed-color-mode` (`light`, `dark` or `system`). URLs with a handle need a lookup and return `null` (brief §2.1).
- **Not checked:** a deleted post and an account hidden from logged-out users.

### D71. SoundCloud: two id encodings, three heights

- **oEmbed** (`soundcloud/oembed-*.html`): `url=https%3A%2F%2Fapi.soundcloud.com%2F{tracks|playlists|users}%2F{n}`, `visual=true`, `show_artwork=true`; height 400 for a track, 450 for a playlist and a user.
- **Share → Embed** (`soundcloud/share-visual.html`, `share-classic.html`): `url=https%3A//api.soundcloud.com/tracks/soundcloud%253Atracks%253A293`, a URN encoded twice, plus `color`, `auto_play`, `hide_related`, `show_comments`, `show_user`, `show_reposts`, `show_teaser` and, for the visual player, `visual=true`. Height 300 visual, 166 classic. After the iframe comes a `div` with the artist and track links.
- **The player takes a permalink:** `url=https://soundcloud.com/forss/flickermood` rendered the track, so URL input needs no lookup.
- **Parser:** both encodings give `https://api.soundcloud.com/{type}/{n}`, `id` the number. Permalinks give `https://soundcloud.com/{user}/{slug}`, `…/sets/{slug}` or `https://soundcloud.com/{user}`. A `secret_token` stays in the canonical URL; no private track was available to check.
- **Rendering:** the embed code's height. A URL gets the visual player at 400 (maintainer, 2026-11-20).

### D72. Apple Music: album, song and playlist

- **Copy Embed Code** (`applemusic/share-album.html`, `share-song.html`): an iframe on `embed.music.apple.com` with Apple's `allow` and `sandbox`, `style="width:100%;max-width:660px;overflow:hidden;border-radius:10px;"`, height 450 for an album and 175 for a song. A song from its album menu is written as `/song/{slug}/{id}`.
- **Slugs are not needed:** `embed.music.apple.com/us/album/1440857781` and `…?i=1440857786` both rendered.
- **Parser:** canonical without the slug: `https://music.apple.com/{cc}/{album|song|playlist}/{id}`, plus `?i={songId}` for a song on its album; `id` the `i` value when present, else the path id. The country code is kept.
- **Music videos** have no embed option on the web, and `music-video` URLs are not supported. Artists are not supported either: no embed was checked.

### D73. Apple Podcasts: episodes from embed code, shows from URLs

- **Embed Episode** (`applepodcasts/share-episode.html`): as Apple Music, with `height="160" width="640"`, `max-width:640px` and `border-radius:12px`, `src` `embed.podcasts.apple.com/{cc}/podcast/{slug}/id{showId}?i={episodeId}`.
- **Shows** have no embed option on the web. `embed.podcasts.apple.com/us/podcast/id1200361736` redirects to `/us/podcast/1200361736` and renders the show; at 450 px it fits.
- **Parser:** canonical `https://podcasts.apple.com/{cc}/podcast/id{showId}`, plus `?i={episodeId}`; `id` as Apple Music. Heights: episode 160, show 450.

### D74. Tumblr: the blog name works, so URLs render

- **oEmbed** (`tumblr/oembed.html`): `div.tumblr-post` whose `data-href` is `embed.tumblr.com/embed/post/t:{token}/{id}/v2`, with `data-did`, a link to `www.tumblr.com/{blog}/{id}`, and `post.js?_v=…`.
- **`embed.tumblr.com/embed/post/{blog}/{id}/v2` renders the same post** as the token form. A URL therefore needs no lookup, and the brief's embed-code-only path is not needed.
- **The frame** posts the string `{"method":"tumblr-post:sizeChange","args":[768]}` from `https://embed.tumblr.com`, once it has painted.
- **Parser:** canonical `https://www.tumblr.com/{blog}/{id}`, from `www.tumblr.com/{blog}/{id}[/{slug}]` and `{blog}.tumblr.com/post/{id}[/{slug}]`. Embed code takes the blog and id from its link, which must have the same id as `data-href`. The token and `data-did` are dropped.

### D75. Kick: the player URL, channels only

- Kick's site has no embed dialog, so `kick/player-channel.html` is derived from the player URL, `player.kick.com/{channel}`, which rendered the channel. The channel page asked for an age confirmation, which was not given.
- **Parser:** canonical `https://kick.com/{channel}`, lowercase; `kind: 'video'`, 16:9. Videos and clips are not supported. `autoplay` and `muted` are kept from the query; the player showed a play button with `autoplay=false`, and the parameters are not documented.

### D76. Giphy: fixed and responsive code, both with a credit

- **Embed dialog** (`giphy/embed-fixed.html`, `embed-responsive.html`): `<iframe src="https://giphy.com/embed/{id}" … class="giphy-embed" allowFullScreen>` at the GIF's size, or `width/height="100%"` inside `<div style="width:100%;height:0;padding-bottom:{ratio}%;position:relative;">`. Both are followed by `<p><a href="https://giphy.com/gifs/{id}">via GIPHY</a></p>`.
- `giphy.com/gifs/{slug}-{id}` redirects to `giphy.com/gifs/{id}`.
- **Parser:** canonical `https://giphy.com/gifs/{id}`; `kind: 'video'`; size from the iframe or the wrapper. A URL has no size and gets 1:1. Clips are not supported.

### D77. Bluesky and Tumblr render their frames directly

Both frames post their height to the page, so both components build the iframe themselves, as Telegram and Reddit do (D55): `variant: 'iframe'`, no script, no page-wide scan (D39), and nothing loaded before the embed comes near. `embed.js` and `post.js` are accepted in embed code and not loaded.

## Wave 4 dispatcher and playground (Milestone 5, 2026-11-20)

### D78. `<SocialEmbed>` routes the wave 4 platforms

- **Routing:** `bluesky`, `soundcloud`, `applemusic`, `applepodcasts`, `tumblr`, `kick` and `giphy` go to their components. `height` and `maxHeight` reach the five fixed-size iframes; Bluesky and Tumblr take their height from the frame.
- **A Bluesky handle URL** renders nothing, and `onError` reports `social-embeds: a Bluesky URL needs a lookup: use the embed code`, from the dispatcher and from `BlueskyEmbed`.
- **Props left off the dispatcher:** the new option names join the D36 list: SoundCloud's (`visual`, `autoPlay`, `hideRelated`, `showComments`, `showUser`, `showReposts`, `showTeaser`, `showArtwork`; `color` was already there), Kick's `autoplay` and `muted`, Bluesky's `colorMode`.
- **Playground:** a page per platform with every wave 4 fixture and URL samples, and one embed of each on `/many`, before the X posts.

Checked in Chrome on 2026-11-20, against `next build` and `next start`. The browser pane was hidden, so frames were brought into view one by one with a screenshot, which paints them:

- **SoundCloud:** Share visual 760×300, classic 760×166, oEmbed playlist 760×450, URLs 760×400.
- **Apple Music:** album 660×450, song 660×175, song on its album 660×175. **Apple Podcasts:** episode 640×160, show 640×450.
- **Kick:** 760×428. **Giphy:** 760×760, the credit not rendered.
- **Bluesky:** 600×691 and **Tumblr:** 540×768, from the frames' own height messages; neither platform's script was added to the page. The handle URL sample showed the lookup message.
- **`/many`:** the seven new embeds rendered at the sizes above, with no `onError` message.
- A Bluesky frame that had not been painted for 15 s reported `social-embeds: Bluesky post did not report its height`, then still took its height when painted. Frames paint once on screen, and `lazy` creates them only near the viewport, so this needs a hidden page or `lazy={false}` far below the fold.

## Wave 4 review follow-ups (2026-11-20)

### D79. Minor findings from the wave 4 review

- **Tumblr:** when `data-href` names a blog instead of a token, it must be the blog of the post link, else the code is rejected. A token still cannot be checked.
- **SoundCloud:** a valid `secret_token` given as a player parameter, rather than inside `url`, is folded into the canonical URL; a malformed one rejects the code.
- **Reserved option keys** are compared in lower case, so `URL` or `Secret_Token` cannot reach a player beside the verified content (D68).
- **Bluesky lookup message:** only a profile that is a domain name counts as a handle. A malformed DID (`did:plc:` in upper case, `did:key:…`) now gets "not a supported post URL", not "needs a lookup". The dispatcher and the components build the message from one helper.
- **Kick:** `kick.com/clips`, `/video` and `/videos` are not channels.

## Global samples (2026-11-20)

### D80. Every sample from the platform's own account

The rules, and why: [global samples design](./superpowers/specs/2026-11-20-global-samples-design.md). Candidates were checked logged out, through each platform's oEmbed endpoint, public page or API, on 2026-11-20. "Keep" means the current post already passes.

| Fixture or sample                                                   | New post                                                                                                        | Account                                 | Old post (replaced)                         |
| ------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | --------------------------------------- | ------------------------------------------- |
| `x/oembed-basic`, `x/oembed-options`, demo                          | keep `x.com/jack/status/20`                                                                                     | @jack, the first tweet                  | —                                           |
| `x/oembed-link`, demo "twitter.com"                                 | `x.com/XDevelopers/status/1460323737035677698`                                                                  | @XDevelopers                            | Obama `266031293945503744`                  |
| `x/oembed-hashtag`                                                  | `x.com/XDevelopers/status/1293593516040269825`                                                                  | @XDevelopers                            | Ellen `440322224407314432`                  |
| `youtube/*`, demo                                                   | keep `jNQXAC9IVRw`; demo start `t=11` (the video is 19 s)                                                       | jawed, "Me at the zoo"                  | demo `t=90`                                 |
| `instagram/post-captioned`, demo post                               | `instagram.com/p/Df75lxnmIrF/`                                                                                  | @instagram, featuring artist @gengeller | `DfPQchkG1tg` (footballer)                  |
| demo reel                                                           | `instagram.com/reel/DfkYarGBOtk/`                                                                               | @instagram                              | `DfQCqMnhpsG` (singer)                      |
| `threads/*`, demo                                                   | `threads.com/@instagram/post/Df5MmLBm0O7` "four new Stories upgrades" (derived from a pasted Embed dialog code) | @instagram, Meta                        | `@instagram/post/DfQSavwEs5C`               |
| `facebook/post-iframe`, `facebook/post-sdk-docs` (derived), demo    | `facebook.com/facebook/posts/1710463914458955` (pasted)                                                         | Facebook                                | a private person's post                     |
| `facebook/video-sdk-docs`, demo video                               | keep `facebook/videos/10153231379946729`                                                                        | Facebook                                | —                                           |
| `facebook/video-iframe-reel`                                        | `facebook.com/reel/1523911562856332/` (pasted)                                                                  | Facebook, featuring a creator           | a Bulgarian news reel                       |
| `tiktok/oembed-player`, `tiktok/webapp-share-player` (pasted), demo | `tiktok.com/@tiktok/video/7704834703446117662`                                                                  | @tiktok                                 | `@scout2015` (docs sample)                  |
| `telegram/*`, demo                                                  | keep `t.me/telegram/83`                                                                                         | @telegram                               | —                                           |
| demo "single"                                                       | `t.me/designers/278?single` (an album)                                                                          | @designers, run by Telegram             | `durov/43` (personal channel, not an album) |
| `snapchat/profile-share`, demo                                      | keep `@teamsnapchat`                                                                                            | Team Snapchat                           | —                                           |
| `snapchat/lens-share`                                               | Lens `6451403405463552` "Dog"                                                                                   | Snapchat (official Lens)                | a community Lens                            |
| demo Spotlight                                                      | `@specsdevs/spotlight/W7_EDlXWTBiXAEEniNoMPwAAYbXB4dmdmdG9pAZ9IUkWUAZ9IUOjXAAAAAQ`                              | Spectacles (Snap)                       | `@yang_sixiang`                             |
| demo saved story                                                    | `@snapgames/highlight/88d1bbae-f29c-4c27-ac5c-f2afe670d8fe`                                                     | Snap Games                              | `@erling.haaland`                           |
| `linkedin/*`, demo                                                  | `urn:li:ugcPost:7528828146767409153`, chosen by the maintainer from LinkedIn's company page                     | LinkedIn                                | posts from the maintainer's network         |
| `reddit/post-share`, demo                                           | `r/reddit/comments/11zso11/` "An Improved Web Experience" (pasted)                                              | u/joyventure, Reddit admin              | `r/bulgaria` `1xz8iq4`                      |
| `reddit/comment-share`, demo                                        | `…/11zso11/comment/jde89cx/` (pasted)                                                                           | the same admin                          | `r/bulgaria` comment                        |
| `pinterest/oembed-iframe`, `pinterest/widget-docs` (derived), demo  | pin `424605071145752542`                                                                                        | Pinterest                               | `99360735500167749` (widget-builder sample) |
| `spotify/oembed-track`, demo track                                  | `track/0LrHzQHk5gYGbMsoVbKDuS` "Somewhere Sunny"                                                                | Kevin MacLeod, royalty-free             | Rick Astley                                 |
| demo album                                                          | `intl-de/album/4JFX70cq4K7PGohmm5OoNe`                                                                          | Kevin MacLeod                           | `4aawyAB9vmqN3uQ7FjRGTy`                    |
| `spotify/oembed-episode`                                            | keep `episode/7makk4oTQel546B0PZlDM5`                                                                           | Spotify, "Life at Spotify"              | —                                           |
| `spotify/oembed-playlist`                                           | `playlist/37i9dQZF1DX4sWSpwq3LiO` "Peaceful Piano"                                                              | Spotify (editorial)                     | Today's Top Hits                            |
| `spotify/oembed-show-video`                                         | `show/4OsuS4G6ukepPsjme51uFt` "Spotify News"                                                                    | Spotify                                 | `4rOoJ6Egrf8K2IrywzwOMk`                    |
| `vimeo/*`, demo                                                     | keep `76979871`                                                                                                 | Vimeo staff                             | —                                           |
| `twitch/docs-channel` (derived), demo                               | channel `twitch`                                                                                                | Twitch                                  | `dallas`                                    |
| `twitch/docs-video` (derived)                                       | `videos/1816688726` "Twitch's Channel Trailer"                                                                  | Twitch                                  | `40464143`                                  |
| `twitch/docs-collection` (derived)                                  | `collections/ryMlWIJaBxf2aQ` "Patch Notes"                                                                      | Twitch                                  | a placeholder id                            |
| demo clip                                                           | `twitch/clip/LivelyFrigidApeLeeroyJenkins-D01Eij0_9y-oFwAu`                                                     | Twitch                                  | —                                           |
| `dailymotion/player-id-docs`                                        | keep `x8lr5` + `x84sh87`, Dailymotion's demo video (a hiker, English)                                           | Dailymotion                             | —                                           |
| `dailymotion/oembed`, demo                                          | `x84qh50`, Dailymotion's demo video (meerkats)                                                                  | Dailymotion                             | `xbxskia` (news)                            |
| `bluesky/oembed`, demo                                              | `bsky.app/profile/bsky.app/post/3mxu3hsnebc2v` "saw some cool clouds today"                                     | @bsky.app                               | `3n2mkgfb4tk2d` (press item)                |
| `soundcloud/*`, demo                                                | keep Forss _Flickermood_, _Soulhack_, `forss`                                                                   | Forss, co-founder                       | —                                           |
| `applemusic/*`, demo                                                | album `1357820591` _Birds of Oaks Bottom: Piano Solos_, song `1357820597` "Great Blue Heron"                    | Chad Crouch, little-known               | Jack Johnson `1440857781`                   |
| `applepodcasts/share-episode`, demo show                            | show `id947965068`, episode `1000430702647` "Monument Valley: Meet the Developer"                               | Apple                                   | _The Daily_ `id1200361736` (news)           |
| `tumblr/oembed`, demo                                               | `staff.tumblr.com/post/828009069026721792` "Premium just got better"                                            | @staff                                  | `832577330595643392` (news event)           |
| `kick/player-channel` (derived), demo                               | channel `kick`                                                                                                  | Kick                                    | `xqc` (streamer, 18+ gate)                  |
| `giphy/*`, demo                                                     | `l41YlHs99JsSptZf2`, a cat over the GIPHY logo                                                                  | @originals, GIPHY Studios               | `JIX9t2j0ZTN9S` (no uploader)               |

- **@X:** no usable post from `@X` itself was found; `@XDevelopers` is X's official developer account.
- **Music:** neither Spotify nor Apple has a track of its own. A royalty-free (Kevin MacLeod) and a little-known (Chad Crouch) artist were chosen; MacLeod's Apple Music album is a 2026 re-upload, so Apple uses Crouch. Spotify's track fixture keeps a track rather than an episode, so the track path stays tested (maintainer, 2026-11-20).
- **Apple Podcasts:** Apple's keynote podcast features its executives, so a developer-interview episode was chosen.
- **Giphy:** `giphy.com/giphy` is a search page, not an account; GIPHY Studios is Giphy's own studio.
- **Threads:** every recent `@threads` post shows "Thread not available" on its `/embed` page, logged out; `@instagram`'s Threads posts embed. The maintainer's Embed dialog code for `@threads/post/Df7kSgBJVNz` was kept, with the permalink and element id changed to `@instagram/post/Df5MmLBm0O7` and its Bulgarian link text changed to "View on Threads". The maintainer approved the text change (2026-11-20); the switch to the `@instagram` post was the executor's call. `threads/oembed*.html` keep the oEmbed form (`/t/{code}` permalink with `utm_` query, `data-theme`), derived from the previous oEmbed fixtures with the new post's code.
- **Browser check** (2026-11-20, `next build` + `next start`, each embed brought into view): every platform page shows only the documented `onError` samples (Bluesky's handle URL, Dailymotion without a Player ID). On `/many` all 38 embeds rendered; Threads renders the `@instagram` post. One Reddit frame reported no height while the browser pane was hidden, and the same post rendered at 316 px elsewhere on the page.
- **Pasted by the maintainer:** LinkedIn, Facebook post and reel, TikTok share dialog, Reddit post and comment, Threads.

## Cleanup after 0.5.2 (2026-11-20)

### D81. The height timeout waits for the frame to be near

Frames that report their height (Telegram, Reddit, Bluesky, Tumblr) post it only once painted (D70). With `lazy={false}` the iframe is created at once, so a frame far below the fold timed out after 15 s and called `onError`, then took its height when scrolled to (D78). The message listener still starts when the iframe is created, but the 15 s timeout now starts when the frame comes within 200 px of the viewport. With `lazy` on, both happen together. The extra observer is created only with `lazy` off and a frame that reports its height.

## Web component (2026-11-20)

### D82. Shared plans, separate frame code

Each platform's knowledge (the iframe URL, allowed features, aspect ratio, height messages, options and script markup) moved into plain "plan" functions in `src/core/` that the React components and the `<social-embed>` element both call, so a platform fix is made once. The frame behaviour (lazy loading, height messages, the 15 s timeouts and retries) is written twice, in the React hooks and in DOM code, because sharing it would have rewritten the code that D28 and D81 depend on. The numbers both sides use live in one shared constants module.

### D83. The element renders into the light DOM

The platform scripts (X, Instagram, Threads, Facebook, Pinterest) scan the page's document for their markup and cannot see into a shadow root. The element therefore renders inside itself, as the components render inside their wrapper. D107 adds a shadow root that only selects what shows; the output stays in the light DOM.

### D84. Input order and the template

The `html` property wins over the first `<template>` child, which wins over the `url` attribute (D107 puts the `html` attribute after the property), mirroring `<SocialEmbed>`'s embed-code-first rule. A template keeps the embed code inert, so the platform's script tag never runs and the blockquote is never shown raw. The element builds markup only from a verified embed and escaped values (D68); unrecognised embed code renders nothing and fires `error`.

### D85. Events

`load` is a plain `Event` and `error` an `ErrorEvent` whose `error` is the `Error` React's `onError` receives, with the same message. Neither bubbles, like `<img>` and `<iframe>` events. Both dispatch in a microtask, so a listener added right after the element is created still hears an outcome that is known at once, and only while the element is connected, so a removed element never fires.

### D86. `eager`

`eager` is a boolean attribute that loads at once instead of when near the viewport. It is the inverse of React's `lazy`, because HTML boolean attributes default to off. The height timeout still starts when the frame is near (D81).

### D87. One self-contained `element.js`

Subresource Integrity checks only the file a script tag names, not the modules it imports, so `dist/element.js` has no chunks shared with the other entries and one `integrity` hash covers all of its code. It is minified, unlike the other entries, and about 20 KB gzipped, under the 30 KB budget, against about 45 KB for React alone. `scripts/check-element.mjs` fails the build if the file has any import or is over 30 KB gzipped; it finds imports with a lexer, so a string or comment that merely says `import` does not fail it. It also imports the file in Node, which must export `SocialEmbedElement` and define nothing. The entry is listed in `sideEffects` because importing it registers the tag.

### D88. Per-platform defaults live in the plans

A component that sets a default `maxWidth`, a fixed `height` or a `borderRadius` for its platform now sets it in the plan, so the element sizes and rounds each embed the same as React. The components keep only prop typing and option names; a prop or `style` the host passes still replaces the plan's value.

### D89. Waiting for `DOMContentLoaded`

An element in the HTML can connect while the parser is still reading, before its children and `<template>` exist. If the document is still loading when it connects, it waits for `DOMContentLoaded` before capturing its children and starting, so a template or placeholder written inside it is never missed.

### D90. Script embeds measure a box the host cannot lay out

The wrapper of a script embed takes the host's `className` and `style`. Up to 0.6.0 the platform container and the skeleton were its direct children, so the host's layout classes applied to them. novini.bg gives every embed block `flex items-center justify-center`. In that flex row the container shrank to fit its content and was 0 px wide when the Facebook SDK read it, beside a `width:100%` skeleton. The SDK sent `container_width=0`, Facebook drew its default 552 px post, and at 375 px the iframe sat at x = -88, cut off on both sides (2026-11-20, live article, `data-width="500"` from iframe embed code). D33's fluid-width check had used a block box only.

The same post rendered in the live page at 375 px, in four boxes:

| Wrapper                         | Container    | `container_width` | iframe            |
| ------------------------------- | ------------ | ----------------- | ----------------- |
| flex row, `justify-center`      | as before    | 0                 | 552 px at x = -88 |
| block                           | as before    | 375               | 375 px            |
| flex column, children stretched | as before    | 375               | 375 px            |
| flex row, `justify-center`      | `width:100%` | 188               | 350 px            |

The container and the skeleton now sit in one package-owned `<div style="width:100%">` inside the wrapper. As the wrapper's only child, it takes the wrapper's full width in a block wrapper and in a flex row or column, so the container is as wide as the wrapper when the script reads it.

Evidence (playground, 375 px viewport, 343 px column, wrapper `display:flex; align-items:center; justify-content:center`): the old structure rebuilt in the page got `container_width=0` and a 552 px iframe at x = -88; `FacebookEmbed` and `<social-embed>` both got `container_width=343` and a 350 px iframe at x = 16. 350 px is the smallest post Facebook draws, so a column narrower than that still overflows on the right, as in a block box.

- **Not `display:block` on the wrapper:** an inline `display` overrides the host's `hidden` attribute and responsive classes such as `hidden md:block`.
- **Not `width:100%` on the container alone:** in a flex row it shares the row with the skeleton, so it was 188 px and Facebook drew its 350 px minimum (last row).
- **The element has the same box.** Its wrapper is package-owned and the host's classes land on `<social-embed>`, so it never had the bug; the box keeps one DOM for both, which the parity test compares.

### D91. Iframe embeds time out when they do not load

Iframe embeds that do not report their height (all but Telegram, Reddit, Bluesky and Tumblr) called `onLoad` on the iframe's `load` event and had no timeout. In Firefox on the `/element` demo, TikTok, Snapchat and LinkedIn stayed at "waiting" (reported by the maintainer, 2026-11-20). The same page showed X's `widgets.js did not initialise` and Facebook's `could not load …/sdk.js`, which fits Firefox's tracking protection blocking those hosts; its shield panel was not checked. The frames never fired `load`, and an iframe fires no `error`, so the host could not show a fallback.

These frames now get the D81 timeout, started the same way: 15 s from when the frame comes within 200 px of the viewport, also with `lazy={false}`. Without a `load` by then, the placeholder goes and `onError` (the element's `error` event) reports `social-embeds: {title} did not load`. A `load` that arrives later still calls `onLoad`, as a late height does (D78). With `lazy` off, the near-viewport observer for the timeout is now created for every iframe embed. The constant is renamed `FRAME_TIMEOUT_MS`.

Checked in Firefox 161 on 2026-12-01, on the demo running 0.9.4, with tracking protection on and TikTok, Snapchat and LinkedIn on its block list. On `/element` and on the TikTok, Snapchat, LinkedIn and Reddit pages, every blocked frame reported `did not load` (Reddit: `did not report its height`) 15 s after it came near, and its placeholder went. With Firefox's standard tracking protection every frame loaded and none timed out. Under tracking protection Firefox swaps X's `widgets.js` for its SmartBlock shim; X embeds then report `the X embed did not render` after three render attempts, about 49 s.

## Wave 5 research (Milestone 1, 2026-11-21)

The VERIFY items of [wave-5-brief.md](./wave-5-brief.md). Frames were probed in Chrome on a static page on `localhost:4173` with a `message` listener, as in waves 2–4. Embed and Share dialog code was read from each platform's own page, logged out; cookie banners were declined. Platform scripts were read as served on 2026-11-21.

### D92. Generic iframe fixtures: what each code carries

One real code per source in `test/fixtures/generic/`, checked against the rules of brief §3:

| Fixture              | `src` host                    | Size by §3                                          | Kept                                                                    | Dropped                                                                            |
| -------------------- | ----------------------------- | --------------------------------------------------- | ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `google-maps-embed`  | `www.google.com/maps/embed`   | 600×450, ratio box                                  | `allowfullscreen=""`, `referrerpolicy`                                  | `style`, `loading`                                                                 |
| `datawrapper-oembed` | `datawrapper.dwcdn.net`       | full width at 200 (no `width`)                      | `title`, `scrolling="no"`                                               | `aria-label`, `id`, `frameborder`, `style`, `data-external`, the resize `<script>` |
| `deezer-oembed`      | `widget.deezer.com`           | 420×420                                             | `allowfullscreen="true"`, `allow="encrypted-media"`                     | `id`, `allowtransparency`                                                          |
| `mixcloud-oembed`    | `www.mixcloud.com/widget`     | full width at 120 (`width="100%"`)                  | `allow`: `encrypted-media`, `fullscreen`, `autoplay`, `web-share`       | `allow`: `idle-detection`, `speaker-selection`; `frameborder`                      |
| `loom-responsive`    | `www.loom.com/embed`          | wrapper `padding-bottom: 56.074766355140184%`       | `allowfullscreen`                                                       | `frameborder`, `webkitallowfullscreen`, `mozallowfullscreen`, `style`              |
| `ted-oembed`         | `embed.ted.com`               | 560×315                                             | `title`, all four `allow` features, `referrerpolicy`, `allowfullscreen` | `frameborder`, `loading`                                                           |
| `codepen-oembed`     | `codepen.io/…/embed/preview`  | full width at 300 (no `width`; `style` has no `px`) | `title`, `scrolling="no"`, `allowfullscreen="true"`                     | `id`, `frameborder`, `allowtransparency`, `allowpaymentrequest`, `class`, `style`  |
| `bandcamp-embed`     | `bandcamp.com/EmbeddedPlayer` | 350×470 from `style` `px`                           | —                                                                       | `style`, `seamless`, the link inside the iframe                                    |

None is rejected by the §3 rules, provided the generic parser does the following (Task 2):

- **Children of the iframe:** Bandcamp's iframe holds an `<a>` (fallback text for browsers without frames). The package's HTML parser reads it as a child element; it must be accepted and dropped.
- **No `title`:** Google Maps, Deezer, Mixcloud, Loom and Bandcamp get `Embedded content`.
- **An empty `allow` entry:** Mixcloud's list ends with `;`.
- **Loom's wrapper** is `position: relative; padding-bottom: {n}%; height: 0;` with a long fraction. None of the Vimeo, Dailymotion or Giphy wrapper patterns matches it.
- **A raw `&` in `src`** (Deezer, Loom), and `&amp;` (Mixcloud): both reach the parser as `&` and must be escaped again when the iframe is rebuilt.
- **`width: 0` in Datawrapper's `style`:** it has no `px` and `pixels()` rejects `0`, so the `height` attribute alone decides: full width at 200.
- **Text after the iframe:** Mixcloud's code ends with a newline; Datawrapper's with a `<script>`. Both are dropped.

Height messages, for the record (§6 leaves them for later): the Datawrapper frame posts `{"datawrapper-height":{"9kGOy":216}}` about every second from `https://datawrapper.dwcdn.net`, beside `{"sentinel":"amp","type":"embed-size","height":216}`. Its code says `height="200"`, so without its script the chart is clipped by 16 px at 600 and at 320 px wide.

### D93. Truth Social: the embed iframe posts its height without being asked

- **Embed code** (`truthsocial/embed-dialog-video.html`, post ⋯ → Embed Truth): `<iframe src="https://truthsocial.com/@{user}/{id}/embed" class="truthsocial-embed truthsocial-video" style="max-width: 100%; border: 0" width="600" allowfullscreen="allowfullscreen"></iframe><script src="https://truthsocial.com/embed.js" async="async"></script>`. `truthsocial.com/api/oembed?url=…` returns the same code. Text and image posts lack the class `truthsocial-video` (`oembed-text.html`).
- **`embed.js`** gives each `iframe.truthsocial-embed` a random `id`. It sets `scrolling="no"`, an 8 px radius and a `1px solid rgb(237 237 239)` border, and posts `{type: 'setHeight', id}` to the frame with `'*'` on `load`. On a `setHeight` message whose `id` it knows and whose `source` is that frame, it sets the `height`, plus 165 px for `truthsocial-video`.
- **The frame does not wait to be asked.** Its bundle stores the `id` of the last `setHeight` message it receives, from any origin. It posts `{type: 'setHeight', id, height}` to its parent with `'*'` whenever the post's state changes (loading, then loaded), with `height` its `scrollHeight`. Without an ask it posts the same object with `id` undefined. A second ask after load gets no answer until the content changes. Messages come from `https://truthsocial.com`.
- **Heights, 600 px wide:** a text post reported 216, then 221, and fits; a two-image post 506 and fits. **Video posts report their height before the video is sized:** 530 for a page 1,246 px tall (a vertical 480×854 video shown at 568×1010), 586 for another vertical one. Truth Social's own script gives 695 and cuts the video off as well.
- **Ruling (controller, 2026-11-21): video posts get 165 px more,** as Truth Social's script does. Embed code whose iframe has the class `truthsocial-video` adds 165 px to every reported height; a URL cannot tell a video post and takes the reported height. Vertical videos stay cut off, in the package as in Truth Social's own embed.
- **Paths:** `/@{user}/{id}/embed` has no `frame-ancestors` and loads in a frame; the app then rewrites the address to `/embed/{id}` without a new load. `truthsocial.com/embed/{id}` itself is served with `frame-ancestors 'none'` and cannot be framed. The frame reads only the post id from the path, never the user name.
- **URLs:** the web app writes `truthsocial.com/@{user}/posts/{id}` (`www.` redirects 301 to it); the API's `url` is `truthsocial.com/@{user}/{id}`, the only form oEmbed accepts. Quote posts link `truthsocial.com/users/{user}/statuses/{id}`. Ids are 18 digits, beyond 2⁵³: strings only.
- **Parser:** canonical `https://truthsocial.com/@{user}/posts/{id}`, `id` the post number as a string, `kind: 'post'`, `variant: 'iframe'` (D100). `src` template `https://truthsocial.com/@{user}/{id}/embed`; `maxWidth` 600, from the code's `width`, also for a URL. Height from the frame; until its first message the frame is 300 px high (150 px since D102), as Telegram and Bluesky start (the frame's own loading state reported 216 to 316, a finished text post 221). If no message arrives, the frame stays at 300 px and the D81 timeout reports `social-embeds: {title} did not report its height` 15 s after it comes near; a later message still sets the height (D78). Video code (`truthsocial-video`) starts at 300 as well; the 165 px are added to reported heights only. Options: `video` only; the code's `class`, `style` and `allowfullscreen` are dropped. The parser records video code (`truthsocial-video`) as the option `video: true`, and the plan adds 165 px to reported heights for it.
- **Frames the parser accepts (`ownsFrame`):** `truthsocial.com` with path prefix `/@`.
- **A missing post** shows "Not found — This resource could not be found — Go back" and posts its own viewport height, so the frame keeps the height it has (300 px from the start height; the probe frame was also 300 px); `load` fires.
- **Cloudflare:** not verified for real visitors. Nine frame loads in Chrome showed no challenge, and curl with a browser user agent got 200 for `/@…/embed` and `embed.js`. Cloudflare answered 403 to curl for `/api/v1/…`, and the logged-out web app got 429 after about six paginated API calls.
- **Sample:** `@truthsocial`'s pinned "Meet the new Watch tab." (`117529982042129746`), a product feature. The account's 2026 text posts are about the company's finances, its merger or politics; the fixture's text post was its Independence Day greeting (`116862065232992052`), the only text-only 2026 post found that is none of these, until D102 replaced it.

### D94. Imgur: blockquote code, a frame that posts its height once

- **Embed dialog** (`imgur/embed-dialog-album.html`, post ⋯ → Embed): `<blockquote class="imgur-embed-pub" lang="en" data-id="a/{hash}"  ><a href="//imgur.com/a/{hash}">{title}</a></blockquote><script async src="//s.imgur.com/min/embed.js" charset="utf-8"></script>`. The link is protocol-relative, the title is escaped (`It&#39;s`), and two spaces precede `>`. "Hide Title" adds `data-context="false"` (`embed-dialog-album-hide-title.html`); it hides the title and description, not shows them.
- **oEmbed** (`oembed-album.html`, `oembed-image.html`): `href="https://imgur.com/a/{hash}"`, the title unescaped; an image is `data-id="{hash}"` with the text "View post on imgur.com". oEmbed returns 404 for gallery URLs with a slug and for `i.imgur.com` file URLs.
- **`embed.js`** loads `imgur.com/min/embed-controller.js`. That script replaces each `blockquote.imgur-embed-pub` with an iframe `//imgur.com/{data-id}/embed?pub=true&ref={page URL}[&context=false][&analytics=false]&w={width}`, using the protocol of its own `src`. The width is the parent's, at most 540 and at least 400 (300 on touch screens); the initial height is 500. It listens, with no origin check, for JSON strings with `message: 'resize_imgur'` (sets the height) or `'404_imgur_embed'` (sets 200).
- **The frame** posts one JSON string, at `load`, unasked, from `https://imgur.com`: `{"message":"resize_imgur","href":"{frame URL}","height":415,"width":360,"context":true}`. It lays itself out to its own width; `w` changes nothing (415 at 360 px with `w=540`, `w=360` or none) and no message follows a resize. Album: 415 at 400 and 360 px, 485 at 540 px; image 363 at 400 px; `context=false` 315 at 400 px. **Without `pub=true`** it shows Imgur's old dark gallery viewer and posts nothing.
- **Gallery and album ids are the same:** `imgur.com/gallery/{slug}-04b1CmA` is `data-id="a/04b1CmA"`. `imgur.com/gallery/{hash}/embed` redirects (301) to the home page, which refuses framing, so a gallery post is framed as `a/{hash}`. Not checked: an old gallery post of a single image (`gallery/{hash}`), which may need `{hash}` without `a/`.
- **Parser:** `id` is the `data-id`, `a/` included for albums and gallery posts: `a/04b1CmA` for `imgur.com/a/04b1CmA`, `imgur.com/gallery/04b1CmA` and `imgur.com/gallery/{slug}-04b1CmA`; `yOBT04V` for `imgur.com/yOBT04V` and `i.imgur.com/yOBT04V.{ext}`. Every template uses that `id` whole: canonical `https://imgur.com/{id}`, `src` `https://imgur.com/{id}/embed?pub=true`, plus `&context=false` when kept. The hash is 5 to 7 letters or digits, the pattern Imgur's own `embed-controller.js` checks (`/^(a\-)?[a-z0-9]{5,7}$/i`); both samples have 7. `kind: 'post'`, `variant: 'iframe'` (D100). 500 px until the message; `maxWidth` 540, also for a URL. Kept options: `context` (`false`) from `data-context`, `analytics` (`false`) from `data-analytics`. Dropped: `ref`, `w`, `lang`.
- **Fallback link:** the dialog's `href` is protocol-relative. The fallback whitelist keeps only `http(s)` URLs, so the link must be read as `https:` or it loses its `href`.
- **Frames the parser accepts (`ownsFrame`):** none; Imgur's code has no iframe.
- **A missing post** (`a/zzzzzzZ`) answers 404 with `X-Frame-Options: DENY`: the frame stays blank, `load` fires and no message arrives, so the D81 height timeout reports it.
- **Mature posts:** not verified. No neutral mature post exists to test with (D80).
- **Sample:** `@imgur`'s "It's Imgur's 16th Birthday Week! Share Memories and Reminisce." (`04b1CmA`) and its first image `yOBT04V`.

### D95. Tenor: the iframe works without `embed.js`

- **Embed dialog** (`tenor/embed-dialog.html`, the `</>` button, which also copies the code): `<div class="tenor-gif-embed" data-postid="{id}" data-share-method="host" data-aspect-ratio="1" data-width="100%"><a href="https://tenor.com/view/{slug}-gif-{id}">{title}</a>from <a href="https://tenor.com/search/{term}-stickers">{term} Stickers</a></div> <script type="text/javascript" async src="https://tenor.com/embed.js"></script>`. The second link ("from …") is part of the fallback content.
- **oEmbed** (`tenor/oembed.html`): `<iframe src="https://tenor.com/embed/{id}" width="600" height="400" frameborder="0"></iframe>`, 600×400 for a square sticker: oEmbed's size is not the GIF's.
- **`embed.js`** builds `https://tenor.com/embed/{data-postid}`, adding `?canonicalurl={page}` for `data-share-method="host"`. With `data-height` it uses `data-width`×`data-height`; otherwise a wrapper with `padding-top: (1 / ratio) × 100%`, the ratio `data-aspect-ratio` or 1.33.
- **The frame renders on its own:** `tenor.com/embed/{id}` without `embed.js` showed the sticker. It posts only player.js's `ready` event, from `https://tenor.com`, and sends no `frame-ancestors` or `X-Frame-Options`.
- **Ids are up to 20 digits** (`12328062661350661133`), beyond 2⁵³: strings only.
- **URLs:** `tenor.com/view/{slug}-gif-{id}`, also for stickers, and `tenor.com/{locale}/view/…` (`en-GB`). `tenor.com/view/{id}` redirects (301) to the full URL.
- **Parser:** canonical `https://tenor.com/view/{id}`, `kind: 'video'`, `variant: 'iframe'`, `src` `https://tenor.com/embed/{id}`. Ratio from `data-aspect-ratio`, else `width`/`height`. **Default for a URL: 1.33**, `embed.js`'s own default, instead of the brief's 1:1 (controller ruling, 2026-11-21). `maxWidth`: none (the code's `data-width` is `100%`). Options: none kept; dropped `data-share-method`, `canonicalurl`, `data-width`.
- **Frames the parser accepts (`ownsFrame`):** `tenor.com` with path prefix `/embed/`.
- **A missing GIF** shows plain "404 Not Found"; `load` fires.
- **Sample:** every item on Tenor's own account (tenor.com/official/tenor, first 25 checked) is a sticker. The fixture uses "Happy Cat Day" (`12328062661350661133`); stickers embed exactly as GIFs.

### D96. Streamable: two player paths, four code shapes

- **Codes seen:**
  - `streamable/api-embed-code.html`, the `embed_code` of `api.streamable.com/videos/{id}`: a wrapper `width: 100%; height: 0px; position: relative; padding-bottom: 56.25%;` around `<iframe class="streamable-embed" src="https://streamable.com/o/{id}" frameborder="0" scrolling="no" style="…" allowfullscreen>`.
  - `streamable/oembed.html`, `api.streamable.com/oembed.json`: the same iframe at `width="1280" height="720"`, no wrapper.
  - `streamable/player-copy-embed.html`, the player's right-click → Copy embed code: `<iframe src="https://streamable.com/e/{id}" width="100%" height="100%" … style="…position:absolute…"></iframe></div>`. It closes a `div` it never opens, and the package's HTML parser rejects any unmatched end tag. **Ruling (controller, 2026-11-21): accepted.** The Streamable parser tolerates exactly one trailing unmatched `</div>` after its iframe, for Streamable only (Task 4); every other unmatched end tag is still rejected.
  - `streamable/embed-docs.html`, derived from the help center's "Editing the Embed Code": a wrapper `width: 100%; height: 0px; position: relative; padding-bottom: 56.250%;` around an `/e/{id}` iframe.
- **Not seen:** the dashboard's Embed button ("Build Embed Code"), which needs the video's owner signed in. The code the brief expects (`allow="fullscreen;autoplay"`, wrapper `position:relative; width:100%; height:0px; padding-bottom:56.250%`) was in none of the sources.
- **Both paths play:** `streamable.com/e/{id}` and `/o/{id}` (another control skin). `/e/` posts player.js's `ready` from `https://streamable.com`; neither posts a height or refuses framing.
- **Player parameters** (help center): `loop=0`, `autoplay=1`/`0`, `nocontrols=1`, `hd=1`, `muted=1`. Not tested one by one.
- **Parser:** canonical `https://streamable.com/{id}`, `id` the short code, matched by `/^[a-z0-9]{4,8}$/`. Ids are lower case and case-sensitive: oEmbed answers 404 for `streamable.com/LTTG48`. The home page's nine clips have 6 characters and the API docs' `hn8hq` (live on 2026-11-21) has 5; the bounds 4 and 8 leave room for older and newer ids, `kind: 'video'`, `variant: 'iframe'`. `src` template `https://streamable.com/e/{id}` plus kept options. Ratio from the wrapper's padding, else `width`/`height`, else 16:9; `maxWidth`: none. Kept options: `loop`, `autoplay`, `nocontrols`, `hd`, `muted`. Dropped: everything else. The two wrapper styles above are the D14 exceptions.
- **Frames the parser accepts (`ownsFrame`):** `streamable.com` with path prefixes `/e/` and `/o/`.
- **A missing video** shows "Oops! We couldn't find your video." An expired one: not verified, as no expired id was known.
- **Sample:** "chameleon" (`lttg48`), one of nine clips that Streamable's own home page plays; Streamable has no public account page. The others are a podcast, a donut, a fair, friends reacting, guitar, online gaming, fireworks and football.

### D97. Strava: a placeholder, a frame that posts its height once

- **Embed code:** Strava's dialogs need a signed-in account and were not seen. Public pages show `<div class="strava-embed-placeholder" data-embed-type="activity" data-embed-id="{id}" data-style="standard" data-from-embed="false"></div><script src="https://strava-embeds.com/embed.js"></script>`, and an older form with single quotes and no `data-style`. `strava/route-derived.html` is that form with a route.
- **`embed.js`** (last modified 2026-11-05) replaces each `.strava-embed-placeholder` with an iframe `https://strava-embeds.com/{type}/{id}?{params}#ns={uuid}&hostOrigin=…&hostPath=…&hostTitle=…[&mapHash=…]`. Every data attribute but `embed-type`, `embed-id` and `map-hash` becomes a query parameter under its camel-case name (`style`, `fromEmbed`, `fullWidth`). The frame is 554 px wide (100% for a route with `fullWidth=true`), 250 px at least, at most 100%, and 650 px high. It listens, with no origin or source check, for arrays whose first item is the `ns`; `BROADCAST_IFRAME_HEIGHT` sets the height. On window focus it posts `[ns, 'BROADCAST_HOST_FOCUS', {}]`.
- **The frame** posts `[ns, "BROADCAST_IFRAME_HEIGHT", height]` once, unasked, before `load`, from `https://strava-embeds.com`; `ns` is `null` without `#ns=`. No message follows a width change. Route: 571 at 554 px; 694 at 760 px with `style=minimal&fullWidth=true`.
- **Types:** `activity` and `route` render; `segment` returns 404. The profile and club cards of Strava's support article are other widgets.
- **Ids:** curated routes have 19 digits (`3247927232574435836`), so strings; small ids exist too (`route/1`).
- **Parser:** canonical `https://www.strava.com/activities/{id}` and `https://www.strava.com/routes/{id}`; `id` the number as a string; `kind: 'post'`, `variant: 'iframe'` (D100). `src` template `https://strava-embeds.com/{type}/{id}?style={style}[&fullWidth=true]#ns={token}[&mapHash=…]`; 650 px until the message; `maxWidth` 554, none for a full-width route. Kept options: `style` (`standard`, `minimal`; both render), `fullWidth` (routes), `mapHash`. Dropped: `fromEmbed` (the frame renders the same without it) and anything else. `data-embed-type` and `data-embed-id` are content (D68).
- **Frames the parser accepts (`ownsFrame`):** none; Strava's code has no iframe.
- **A missing or private item** (`activity/1`, an unknown route id) shows "This content is unavailable." with "View on Strava" and "Error code: 9CF", 521 px high. A private item was not checked separately.
- **Sample:** "Wonderland Trail" in Acadia National Park, a route Strava curates (its page reads "See Strava's Route"; logged out it asks to log in, but the embed renders). **No activity** from Strava's own account was found logged out, and no private person's activity was used, so the activity sample is open.

### D98. Flickr: the script writes the frame itself; the package builds the frame from the id

- **Share → Embed** (`flickr/embed-dialog*.html`): `<a data-flickr-embed="true" href="https://www.flickr.com/photos/{user}/{id}/" title="{title}"><img src="https://live.staticflickr.com/{server}/{id}_{secret}_{size}.jpg" width="…" height="…" alt="{title}"/></a><script async src="//embedr.flickr.com/assets/client-code.js" charset="utf-8"></script>`. The default size is the largest (X-Large 4096 × 2301, with the secret of the large sizes); the list runs from 75 × 75 up. Header, Footer and Slideshow add `data-header="true"`, `data-footer="true"` and `data-context="true"`. An album links to `…/albums/{albumId}` and shows its cover.
- **oEmbed** (`flickr/oembed.html`, `oembed-album.html`): the title gains "by Flickr, on Flickr", the script is `https:`, the image is the 1024 px `_b`, and `<img …>` is not self-closed. The album's oEmbed uses single quotes and the cover photo's own title as `alt`.
- **The script does not create a framed URL.** `client-code.js` loads `embedr-loader.js`, which loads `widgets.flickr.com/embedr/embedr-{hash}.js`. For each `[data-flickr-embed="true"] img` wider than 150 px it fetches `https://embedr.flickr.com/photos/{id}?width={w}&height={h}&secret={secret}&{options}` (albums: `/photosets/{albumId}`) with the header `X-Embedr-Referrer: {page URL}`. It then `document.write`s the answer into an iframe that has no `src`. Flickr's HTML therefore runs in the host page's origin: in the probe, its messages came from `http://localhost:4173`. The frame took the image's pixel size (1024 × 575, `max-width: none`).
- **Options** the script reads from data attributes: `header`, `footer`, `comment-count`, `fave-count`, `branding`, `truncate`, `letterbox`, `context`, `lang`, `sharing`, `vr`, `gp`.
- **The frame URL works from the photo id alone,** with no user and no secret: `https://embedr.flickr.com/photos/55618331478?width=800&height=449` rendered in an iframe. It sends no `X-Frame-Options` or `frame-ancestors`. **`width` and `height` are required:** without them the image is `width="NaN"` and broken. They set the content's pixel size, so they must match the frame: a 400 × 225 frame with 800 × 449 showed its top-left quarter. A later resize of the frame does not reflow it. A ratio that differs from the photo's letterboxes in black (600 × 600). `header=true` overlays the photo, adding no height. `/photosets/{albumId}?width=…&height=…` renders the album as a slideshow.
- **Messages:** `{name: 'loaded', data: '{photoId}'}` when the image loads; the album frame posted it about 25 times in 1.5 s. `update:resize` and `update:height` exist in the frame's code (on window resize, on opening the description) and were not seen. No height on load.
- **`flic.kr/p/{code}`:** `2sJNueC` decodes to `55618331478` in the alphabet `123456789abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ`, and `flic.kr/p/2sJNueC` redirects (302) to `www.flickr.com/photo.gne?short=2sJNueC`.
- **Parser:** `id` the photo or album number; `kind: 'post'`, `variant: 'iframe'` (D100).
  - **Canonical URL:** `https://www.flickr.com/photos/{user}/{id}/` when the input names the user (embed code, photo pages with or without `/in/…`); `https://www.flickr.com/photos/{user}/albums/{albumId}` for an album. A `flic.kr/p/{code}` URL carries no user, so its canonical URL is `https://flic.kr/p/{code}`, with `{code}` encoded again from the id: `matchUrl` gives back the same URL (D57). A code with a leading `1` (a base-58 zero) does not survive that and is rejected.
  - **Frame:** `https://embedr.flickr.com/photos/{id}?width={px}&height={px}`, or `/photosets/{albumId}?…` for an album, built on the client at the box's pixel width and the photo's ratio and rebuilt when the box width changes (D100). Kept options are added as `&header=true`, `&footer=true` and `&context=true`: Flickr's script sends each display option under its data-attribute name. Tested on a package-built URL: `header=true`, whose bar overlays the photo, together with `footer=true`, whose bar was outside the probed area and not seen. `context=true` was not tested.
  - **Size:** ratio from the image's `width` and `height`; for a URL, 4:3, the size Flickr's oEmbed gives albums (800 × 600), with letterboxing for other photos. `maxWidth`: the image's `width` for embed code (4096 for the dialog's default size); none for a URL.
  - **Options:** kept `header`, `footer`, `context`. Dropped: the secret, the size suffix, the other display options.
- **Frames the parser accepts (`ownsFrame`):** none; Flickr's code has no iframe.
- **A missing photo:** `embedr.flickr.com/photos/{id}` answers 404 with the text "Photo not found".
- **Sample:** "Flickr for the Planet Feature - Rio Arrayanes, Patagonia Argentina" (`55618331478`), a landscape posted by Flickr's own account (a member's photo it features), and the album "Flickr Fundamentals and Flickr FAQs" (`72157716823987722`), Flickr's help videos and graphics.

### D99. Rumble: page and embed ids differ; iframe only

- **Embed dialog** (`rumble/embed-dialog-iframe.html`, video → Embed, logged out, "IFRAME"): `<iframe class="rumble" width="640" height="360" src="https://rumble.com/embed/{embedId}/?pub=4" frameborder="0" allowfullscreen></iframe>`. Logged out the dialog writes `pub=4`.
- **The "JavaScript" option** (`rumble/embed-dialog-js.html`): an inline loader that adds `https://rumble.com/embedJS/u4…`, then `<div id="rumble_{embedId}"></div>` and `Rumble("play", {"video":"{embedId}","div":"rumble_{embedId}"})`. It has no iframe, so neither the Rumble parser (iframe only, brief §4.7) nor the generic path accepts it.
- **oEmbed** (`rumble/oembed.html`): `<iframe src="https://rumble.com/embed/{embedId}/" width="3840" height="2160" frameborder="0" title="{title}" webkitallowfullscreen mozallowfullscreen allowfullscreen></iframe>`, the video's own size.
- **The ids differ:** the page `rumble.com/v15atp3-….html` embeds as `v12onr1`, and `rumble.com/embed/v15atp3/` shows "Video not found". The page's JSON-LD `embedUrl` holds the embed id. A URL therefore needs a lookup, as the brief says.
- **The frame** plays with or without `pub`. It posts the string `get` and Google IMA messages, never a height.
- **Player parameters:** none found. The dialog writes only `pub`, and Rumble's player docs (`player.rumble.com/developers`) answered HTTP 421.
- **Parser:** canonical `https://rumble.com/embed/{embedId}/`; `id` the embed id (`v` and lowercase letters or digits); `kind: 'video'`, `variant: 'iframe'`. `src` template `https://rumble.com/embed/{embedId}/`, plus `?pub=` when given; ratio from `width`/`height`, else 16:9; `maxWidth`: none. Kept: `pub`, as given and never added. Dropped: everything else.
- **Frames the parser accepts (`ownsFrame`):** `rumble.com` with path prefix `/embed/`.
- **A missing video** shows "Video not found" (`v12onzz`).
- **Sample:** "Rumble Basics: How to Upload a Video (iOS App)", a help video that Rumble's help center (rumble.support) links to, uploaded by the verified account `rumble.com/user/Mario`. Rumble's `c/Rumble` and `user/Rumble` have no videos, and `c/HowtoRumble` and `c/RumbleHelpVideos` listed none logged out.

### D100. Script or frame: the mechanism per platform

| Platform     | Mechanism                      | Frame URL                                                              | Height message (origin, data)                                                    | Ask first?              |
| ------------ | ------------------------------ | ---------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ----------------------- |
| Truth Social | `iframe`                       | `https://truthsocial.com/@{user}/{id}/embed`                           | `https://truthsocial.com`, the object `{type: 'setHeight', id, height}`          | no (D93)                |
| Imgur        | `iframe`                       | `https://imgur.com/{id}/embed?pub=true[&context=false]` (`id` per D94) | `https://imgur.com`, a JSON string with `message: 'resize_imgur'` and `height`   | no; once, at `load`     |
| Strava       | `iframe`                       | `https://strava-embeds.com/{type}/{id}?style=…#ns={token}`             | `https://strava-embeds.com`, the array `[ns, 'BROADCAST_IFRAME_HEIGHT', height]` | no; once, before `load` |
| Flickr       | `iframe`, built by the package | `https://embedr.flickr.com/photos/{id}?width={px}&height={px}`         | none on load; size from the image's ratio                                        | —                       |

- **Truth Social, Imgur, Strava: the frame directly.** Each frame posts its height unasked from a fixed origin, so the existing message path (D55) checks origin and source and needs no request. **Ruling (controller, 2026-11-21): `MessageHeight` gains no request;** the optional request of brief §4.1 is dropped. Truth Social's frame would also answer `{type: 'setHeight', id}` posted to it with `'*'` by tagging its later messages with that `id`; the origin and source check makes that unnecessary. Strava's `ns` only has to be in the fragment for the frame to echo it; any token will do.
- **Truth Social video posts (controller, 2026-11-21):** their reported height leaves out the video. Embed code with `truthsocial-video` adds 165 px to it, as Truth Social's script does; a URL takes the reported height. Vertical videos stay cut off (D93). Not chosen: the reported height alone, and a scrolling frame for videos.
- **Flickr: the package builds the frame (maintainer, 2026-11-21).** The brief expected a frame at `embedr.flickr.com/photos/{id}`, but Flickr's script frames no URL: it writes Flickr's HTML into a same-origin iframe (D98). The package instead builds `https://embedr.flickr.com/photos/{id}?width={px}&height={px}` on the client, from the box's pixel width and the photo's ratio, and rebuilds it when the box width changes. URL input works, at 4:3 by default. Mechanism `iframe`; Flickr's script is accepted in embed code and never loaded. The frame URL is undocumented. Not chosen:
  - running Flickr's script, which runs Flickr's code in the host's origin and makes the frame as wide as the image (4096 px for the dialog's default);
  - a frame at the code's fixed pixel size, which is not responsive.
- **Flickr from an id alone:** yes, given any `width` and `height`; the user name and the secret are not needed (D98).
- **Rumble page and embed ids differ:** yes (D99).

## Wave 5 dispatcher and playground (2026-11-21)

### D101. `<SocialEmbed>` and `<social-embed>` route the wave 5 platforms and generic iframes

- **Routing:** `truthsocial`, `imgur`, `tenor`, `streamable`, `strava`, `flickr` and `rumble` go to their components in `<SocialEmbed>` and through `planEmbed` in `<social-embed>`. `height` and `maxHeight` reach Tenor, Streamable, Rumble and Flickr. Truth Social, Imgur and Strava take their height from the frame, starting at 300, 500 and 650 px.
- **Generic iframes:** embed code that `parseEmbed` rejects but that holds one safe iframe renders as `GenericIframeEmbed`. Anything else goes to `fallback`, or to `onError` and the element's `error` event. Rumble's script-player code has no iframe, so it goes to `fallback` too. The parity test covers every fixture except that one: 74 parse to a platform and 8 render generically. Its 48 URL samples bring it to 130 cases: 103 iframe, 23 script and 4 errors.
- **A Rumble page URL** renders nothing in both entries. It reports `social-embeds: a Rumble URL needs a lookup: use the embed code`.
- **Props left off the dispatcher** join the D36 list:
  - Streamable's `autoplay`, `hd`, `loop`, `muted` and `nocontrols`.
  - Imgur's and Flickr's `context`, and Flickr's `header` and `footer`.
  - Strava's `embedStyle`, `fullWidth` and `mapHash`.
- **Playground:** each new platform has a page with every fixture and URL sample, from the samples of D93–D99. Strava has a route only. `/iframe` renders every `test/fixtures/generic/` code with its last `onLoad` or `onError`. `/many` and `/element` add one embed per new platform and Google Maps' generic code. A `code` element now wraps anywhere: at 375 px, the long URLs in headings made pages 604 px wide.

Choices made during implementation that no earlier decision records:

- **Generic `referrerpolicy` (ruling after a security review, 2026-11-21):** only `no-referrer`, `origin`, `same-origin`, `strict-origin` and `strict-origin-when-cross-origin` are kept. These are at least as strict as the browser default. Any other policy is dropped and the default applies.
- **Generic `src`:** besides the brief's rules, the check rejects a backslash, a percent-encoded or non-ASCII host, a dot segment (also escaped), `//` in the path, a percent-escaped unreserved character in the path and a malformed `%` escape in the query. Browsers and servers rewrite all but the last, so the frame could load another URL than the one checked; a malformed escape leaves the query unreadable. Before the named-platform guard, the path is lower-cased, cut at its first `;` and read with `%2F` as `/`, so a path parameter or an escaped slash cannot hide a platform's frame.
- **Generic size with only a numeric `width`:** 16:9, at most that width.
- **`IframePlan.allowFullscreen`** defaults to `true`. A generic iframe gets `allowfullscreen` only when its code has it.
- **Streamable:**
  - Twenty short `streamable.com` paths are pages, never video ids: `about`, `login`, `signup` and the like.
  - The player's Copy embed code ends with a stray `</div>`. It goes through `PlatformParser.repair`, which runs only after strict parsing fails. Exactly one trailing `</div>` is removed, and what remains must start with `<iframe`.
- **Tenor size:** div code takes `data-aspect-ratio`, else 1.33. oEmbed iframe code takes its own `width` and `height`. A URL takes 1.33. There is no maximum width.
- **`allow` and `scrolling`:** Truth Social, Imgur, Strava and Flickr have no `allow` and `scrolling="no"`. Tenor and Rumble allow `fullscreen`; Streamable allows `autoplay; fullscreen`.
- **Strava's `ns`:** the fixed token `#ns=social-embeds`. The frame echoes it, and the reader checks origin, source and message type.
- **Placeholders:** Imgur's title link and Flickr's linked image show until the frame loads. The Flickr image is styled to fill the box.
- **Strava's style option** is the prop `embedStyle`, because `style` would shadow the CSS prop; the embed option key stays `style`.
- **Flickr rebuilds:** each new width builds a fresh iframe, keyed by its `src`. A navigated frame would add a history entry; a new frame adds none. The first width builds at once; later widths wait until the box width has held for 200 ms. A fixed host `height` may crop or letterbox the photo; `maxHeight` does not.
- **Truth Social video posts:** a reported height of 0 or less is ignored before the 165 px are added. The browser check found that the frame posts 0 before it is painted, which had shrunk a video post to 165 px.

Checked in Chrome on 2026-11-21, against `next build` and `next start` on port 3100. Desktop is a 1280 × 900 viewport, with a 760 px column. Mobile is 375 × 812, with a 343 px column. Each page was loaded directly and scrolled through, with every section brought into view. The browser pane was hidden, so frames were painted by screenshots, as in D78.

| Platform     | Desktop                                                                                                                                  | 375 px                                                                 |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Truth Social | video code 600×695 (530 + 165), text 600×316, video URL 600×530                                                                          | 343×735, 343×316, 343×570                                              |
| Imgur        | album 540×485, Hide Title 540×385, image 540×433                                                                                         | 343×415, 343×315, 343×363                                              |
| Tenor        | Embed dialog 760×760, oEmbed 760×507, URL 760×571                                                                                        | 343×343, 343×229, 343×258                                              |
| Streamable   | all four codes and the URL 760×428                                                                                                       | 343×193                                                                |
| Strava       | 554×571                                                                                                                                  | 343×489                                                                |
| Flickr       | photo code 760×427, album code and URLs 760×570                                                                                          | 343×193, 343×257                                                       |
| Rumble       | 760×428; the page URL shows the lookup error                                                                                             | 343×193; the same error                                                |
| Generic      | Bandcamp 350×470, CodePen 760×300, Datawrapper 760×200, Deezer 420×420, Google Maps 600×450, Loom 760×426, Mixcloud 760×120, TED 560×315 | 343×461, 343×300, 343×200, 343×343, 343×257, 343×192, 343×120, 343×193 |

- **Results:** at both widths, every wave 5 embed and every generic iframe left its placeholder and fired `load`. Nothing was wider than the viewport. The only errors from wave 5 samples were the documented Rumble lookups. No wave 5 platform added a script. On `/many` and `/element`, each platform script was on the page once.
- **Flickr:** six width steps from 730 to 580 px took 251 ms. Each of the 10 frames was rebuilt once, at 580 px, 216 ms after the last step. A viewport change from 1280 to 375 px rebuilt each frame once, at 343 px. `history.length` stayed at 10 throughout.
- **Hidden-pane artefacts:** on `/many` and `/element`, frames that post their height only once painted timed out: Telegram, Reddit, Bluesky, Tumblr and Threads. The released 0.6.1 demo on GitHub Pages behaves the same in this pane. Frames that loaded while unpainted also misbehaved. The Imgur image frame posted height 0. Imgur's Hide Title frame posted 200, but 315 when loaded in view. A Rumble frame stayed blank until it was reloaded in view.

## Wave 5 follow-ups (2026-11-22)

### D102. Truth Social: a new text sample and a 150 px start; Imgur in a visible browser

- **Truth Social sample:** the maintainer asked to replace the Independence Day greeting, a national-holiday post that sits badly with D80. The new text post is `@truthsocial`'s notice that image uploads work again (`108318911610590772`, 2022-05-17), English and neutral. The account's text posts from 2023 to 2026 were company finance, the merger, politics, sport or the greeting. Its Web App launch post (`108330075459173041`) was the other candidate; it renders with a "Show More" button, and its frame reports 304 px, which cuts off its action row. Both posts' oEmbed `html` is byte for byte the old fixture's shape with the new id.
- **Truth Social start height 150 px, was 300:** the frame reports its document height, and a document is never shorter than the frame. In 300 px frames, short posts kept 300 px with about 116 px of blank space under them (the new sample, in `<social-embed>`, 2026-11-22). Started at 150 px (an iframe's default, which Truth Social's own code leaves in place), the same post reported 184 px and fits. Longer posts grow from 150 as before. Posts with "Show More" are still reported about 30 px short; that comes from the frame, not the package.
- **Imgur, checked in a visible Chrome:** on the deployed 0.7.0 `/imgur` page, scrolled slowly to the bottom, every Imgur frame posted its real height, including those created below the fold: album 485, image 433, Hide Title 385, all at 540 px wide. None reported `did not report its height`. The height 0 and the Hide Title 200 in D101 were hidden-pane artefacts, so the code is unchanged.

## Review fixes (2026-11-22)

A review of 0.7.1 for bugs a user would hit, and for what an app pays to bundle it. Each bug below was reproduced first: in happy-dom tests, against `dist`, or in Chrome on the deployed demo and in a scratch Next.js 16 app that installed the package.

### D103. A platform component bundles only its own parser

In 0.7.1 an app that imported only `YouTubeEmbed` bundled all 29 platform parsers: `resolveEmbed` called `matchUrl` and `verifyEmbed`, which walk the whole registry. Measured with esbuild (minified, gzipped, React external), against the published package and then against this change installed from its tarball:

| Import                        | 0.7.1   | Now     |
| ----------------------------- | ------- | ------- |
| `SocialEmbed`                 | 26.4 KB | 27.2 KB |
| `YouTubeEmbed`                | 16.6 KB | 5.7 KB  |
| `XEmbed`                      | 16.8 KB | 6.4 KB  |
| `TikTokEmbed`                 | 16.4 KB | 5.4 KB  |
| `social-embeds/parser`        | 13.4 KB | 13.5 KB |
| `social-embeds/element` (D87) | 25.5 KB | 26.1 KB |

`SocialEmbed` grew by the fixes in D104 to D106; it needs every parser by design.

- **One parser:** `resolveEmbed` takes the platform's parser instead of its name, and matches and verifies with `matchWith` and `verifyWith`. `verifyEmbed` and `matchUrl` keep their behaviour and look the parser up in the registry; `parserFor` does that lookup for the element.
- **Still the same check:** verifying with one parser equals verifying with all of them only while no URL belongs to two platforms. `test/parser/one-parser.test.ts` checks every URL literal in the playground samples and the parser tests (over 200) and every fixture's canonical URL against all parsers.
- **Message:** a URL of another platform now gets `social-embeds: not a {Platform} post URL: {url}`; telling which platform it is needs the other parsers. An `embed` of another platform still gets `expected a {Platform} embed, got {Other}`.
- **One file per module:** with the parsers in one shared `dist` chunk, bundlers still kept each unused parser's ``new RegExp(`…${ID}…`)``: a template with substitutions may run code, and `/* @__PURE__ */` on the call does not cover its arguments. `YouTubeEmbed` was 7.0 KB that way. The `index` and `parser` entries now build with tsdown's `unbundle`, one file per source module, so `sideEffects` lets a bundler drop a whole unused module: 5.7 KB. Only `dist/index.js` carries `'use client'` (D2); `element.js` stays one file (D87). The package has 174 files, 381 kB unpacked.

### D104. A host's platform tag no longer blocks the loader

D27 waited up to 15 s for the global of any matching `<script src>` on the page and never added its own tag. Tags written through `innerHTML` or React's `dangerouslySetInnerHTML` never run: the README's own `fallback` example and CMS article HTML carry them, and after a client-side navigation such a tag is always inert. A host tag blocked by a content blocker never sets the global either. Every embed of that platform then failed with `… did not initialise` until a full reload. This fits the novini.bg report of an Instagram post missing after homepage to article navigation; the live build was not rechecked.

The global is the only sign that the host's tag ran. The loader now waits for the page's `load` event (15 s at most), which waits for parser-inserted async scripts, then 3 s more (`HOST_GRACE_MS`) for a tag added after load that is still downloading. If the global is still missing, or a host tag fires `error`, it adds its own tag with the usual retries, ready callback and D46 handling. The D38 and D46 case of a host page adding the Facebook SDK and then Instagram's script itself now works and is tested.

Evidence: Chrome, a Next.js 16 production build, client navigation to a page whose HTML holds X's blockquote and `widgets.js` tag through `dangerouslySetInnerHTML`, beside an `<SocialEmbed>` X post. The package added its own `widgets.js` and the post rendered at 697 px about 4.5 s after the click, with no console error.

- **Risk:** a host tag added after page load that takes over 3 s to download runs next to the package's copy. The platform scripts are believed to guard against a second run; that is not verified.

### D105. Iframe embeds report their timeout and start over on a new source

- **`onError` on timeout:** TikTok, YouTube, Vimeo, Spotify, Twitch, Dailymotion, LinkedIn, Snapchat and Facebook's video iframe took `onError` for invalid input but never passed it to `IframeEmbed`, so D91's 15 s `did not load` never reached the host, also through `<SocialEmbed>`. They pass it now. `test/components/frame-timeout.test.tsx` renders every iframe component and fails if a new exported `*Embed` is left out of its table.
- **A new source remounts the frame:** a changed `url` or `embed` set a new `src` on the same iframe. No placeholder showed, `onLoad` did not fire for the new post, the timeout did not restart, a message-sized frame kept the old height (Telegram stayed at 900 px), and a new `src` on a loaded frame adds a history entry. `IframeEmbed` now keys its frame by the plan's `src`: a new source gets a new wrapper, iframe, placeholder, starting height and timeout, as `<social-embed>` already did. Layout props never remount, and in a plan that puts the width in the `src` (Flickr) a width change still swaps only the iframe.

### D106. Script embeds that fail

A script embed whose script never loaded or never rendered the post kept its skeleton for good, 250 to 680 px of grey, and URL input left only `<blockquote><a></a></blockquote>`, with no way to the post. Content blockers, Brave and Firefox's tracking protection block X's and Facebook's scripts (D91 saw this).

After the final failure the placeholder goes, as for iframes (D91). URL input gets a link, "View this post on {Platform}", to the verified URL read from the markup before the script runs (`src/core/post-link.ts`). Embed code keeps its fallback content. A render signal that arrives later removes the link. React and the element behave the same, and the parity test compares 23 failure cases.

- **Not in the plan markup:** visible link text there would show while the post loads, against D34.
- **1.0.0:** replaced by D124: a script embed that fails for good renders nothing.

### D107. The element's children and the `html` attribute

- **`html` attribute:** before the tag is defined, React 19, Vue 3 and Svelte 5 write `html` as an attribute, since it is not yet a property, and server HTML carries it the same way. The element read only the property, so it rendered nothing and fired no `error`. The order is now: `html` property, `html` attribute, first `<template>`, `url`. An attribute written before the upgrade stays if the framework later removes the prop.
- **Children are never moved:** the element took its children out at connect to use as the placeholder. A framework that still owned them then failed: React's `{loading && <p/>}` threw `NotFoundError` from `removeChild` when the condition flipped, which unmounts the React root; Lit and Vue marker comments break the same way. The element now has an open shadow root holding only `<slot name="embed">`, and its output wrapper has `slot="embed"`. The output stays in the light DOM, where the platform scripts find it (D83). The host's own children stay where they are and are simply not rendered, text included. The placeholder is copies of them, taken each time the embed starts.
- **Output removed from outside:** a React text child update, htmx's idiomorph, Turbo 8 morphing and LiveView's morphdom replace the element's children. The wrapper went with them, and the input had not changed, so the element stayed blank. It now starts again when its wrapper is no longer its child. A `slot="embed"` child that is not its own output, from `cloneNode` or saved HTML, is removed so it neither shows nor loads twice.

Evidence: Chrome, the Next.js 16 app, `<social-embed>` with an X URL and a React conditional child, a YouTube URL with a React text child, and Instagram code passed as `html` before the module loaded. All three rendered (X 225 px, YouTube 408 px, Instagram 927 px), the X and Instagram scripts found their markup in the light DOM, and two flips of the children threw nothing and kept every embed.

### D108. More URL shapes, and Tenor's ratios

- **Tenor:** the Embed dialog writes ratios such as `1.33333`, `1.77778` and `2.3380281690140845`; only up to 4 decimals were accepted, so most Tenor code returned `null`. Up to 20 decimals are read now, rounded to 4 as before, from 0.01 to 100.
- **X:** the media viewer's `/status/{id}/photo/{n}` and `/video/{n}`, and `x.com/i/web/status/{id}`, which names no author and becomes `https://x.com/i/status/{id}`, as `/i/status/` already did. URL input only; embed code still needs the plain status link (D16). `/i/status/` with widgets.js was not checked live.
- **Facebook:** `web.facebook.com`, where Facebook sends some regions, in URLs and in plugin `href`s; the canonical URL is on `www.` (D21).
- **Giphy:** `giphy.com/stickers/…`, the "Copy GIF link" form `media.giphy.com/media/v1.{token}/{id}/giphy.gif`, other rendition files, and `i.giphy.com/{id}.gif` (D76). A sticker's canonical URL is `giphy.com/gifs/{id}`; not checked live.
- **Streamable:** a page URL may end in `/` (D96).

## Low-severity fixes and the generic iframe's size (2026-11-22, after 0.8.0)

The rest of the 0.7.1 review, and bundlephobia's analysis of 0.8.0: every platform component 4.8 to 6.1 kB gzipped, `FacebookEmbed` 8.2 kB, but `GenericIframeEmbed` 15.5 kB.

### D109. More URL and embed code shapes

- **`&amp;` in URLs:** a URL copied from HTML source keeps `&amp;`. `parseUrl` reads it as `&`, so YouTube's `watch?v={id}&amp;t=30` keeps its start time. A percent-encoded `%26amp%3B` stays inside its value. Canonical URLs never contain `&amp;`, so D57 is unaffected.
- **YouTube `#t=`:** URL input reads a `#t=` fragment as the start time, after the query's `start` and `t`, as Vimeo already did.
- **YouTube playlists and a channel's stream:** `/embed/videoseries?list={id}` and `/embed/live_stream?channel={UC…}` parsed as a video with the id `live_stream`, or not at all. They now have canonical URLs `/playlist?list={id}` and `/channel/{UC…}/live`, which URL input accepts too, and the id is the list or channel id. The plan chooses `videoseries` or `live_stream` from the verified URL and sets `list` or `channel` from the id alone; options and props never do (D68).
- **Facebook albums:** `/{page}/photos/{album}/{id}/` allows `-` and up to 80 characters, for photostream albums (`pb.{id}.-2207520000`) and old `a.{id}.{id}.{id}` albums.
- **Older embed code:** Vimeo's credit paragraph after the iframe (its video link must name the embed's id), Reddit's `blockquote.reddit-card` with `embed.redditmedia.com/widgets/platform.js`, Tumblr frames without `/v2` and its `secure.assets.tumblr.com/post.js`, and X's `blockquote.twitter-video` are accepted and render as today's embed. The Tumblr token is not checked, as before; the post id is.
- **Entities between elements:** `&nbsp;`, `&#160;` and `&#xA0;` between a blockquote and its script count as whitespace (D14).
- **No fixtures:** the real old codes found were posts by private people, against D80, so the tests use inline code of the same structure with existing sample ids.

### D110. Frame ownership lives apart from the parsers

The generic iframe check refuses a frame that a named platform serves (D92). It asked each parser's `ownsFrame`, so `GenericIframeEmbed` bundled every parser: 15.9 kB gzipped in a consumer bundle. The 18 frame checks and the host constants they share with the parsers now live in `src/parser/frames.ts`; each parser imports its constants and sets `ownsFrame` to the shared check, and `checkIframe` calls `ownedFrame` alone. `test/parser/own-frames.test.ts` checks that `ownedFrame` agrees with the parsers' `ownsFrame` on every fixture frame.

Measured with esbuild from `dist` (minified, gzipped, React external), 0.8.0 against this change:

| Import               | 0.8.0   | Now     |
| -------------------- | ------- | ------- |
| `GenericIframeEmbed` | 15.9 KB | 5.3 KB  |
| `YouTubeEmbed`       | 5.7 KB  | 6.1 KB  |
| `XEmbed`             | 6.4 KB  | 6.5 KB  |
| `FacebookEmbed`      | 8.4 KB  | 8.8 KB  |
| `SocialEmbed`        | 27.2 KB | 28.1 KB |

The other rows grew by the fixes in D109, D111 and D112: YouTube by its playlists and streams.

### D111. React: `<Activity>`, StrictMode and a CSP nonce

- **`<Activity>`:** Next.js 16's `cacheComponents` hides a page with `<Activity>`, which cleans up its effects and runs them again when shown, keeping the DOM. A script embed then rendered into its container a second time and called `onLoad` twice. One that has rendered now skips that second run. An embed hidden while loading, or one that failed, starts over when shown.
- **`onError` once:** StrictMode and `<Activity>` ran `useReportError` again for the same message. One message is now reported once while it lasts; a new message, or the same one after valid input, is reported again.
- **Nonce:** with a nonce-only CSP (no `'strict-dynamic'`), the tags the loader adds were blocked, with no way to pass a nonce. The loader now copies the nonce of the page's first `script[nonce]`, read from the property because browsers empty the attribute, as webpack, Emotion and Vite do. There is no new API.
- **Shadow roots:** React's script embeds fail at once on the error D112 adds, instead of after two retries.

### D112. The element: layout in place, `eager`, children as code, shadow roots

- **Layout in place:** a change to `width`, `max-width`, `height`, `max-height` or `eager` tore the embed down and started it again: a playing video restarted and `load` fired again. Only a new source does that now, as in React (D105). Layout changes restyle the mounted wrapper, keeping a height the frame reported, and `eager` turned on before the embed started starts it. Checked in Chrome: a `max-width` change from 400 to 300 kept the same iframe node.
- **`eager`:** React 19 sets the property to `''`, which turned it off, and Vue and Svelte write `eager="false"` before the tag is defined, which turned it on. It is read like a boolean attribute now, except that `"false"` is off.
- **Children as code:** embed code written straight inside the element, without a `<template>` or after a CMS sanitizer stripped it, rendered nothing and fired no `error`. When there is no other input and the children are code that `parseEmbed` or `parseIframe` recognises, they are the `html` input, with no placeholder. The code is read once and kept until the output is removed, because Instagram's `process()` renders the host's own copy of the blockquote into an iframe that `parseIframe` would accept. That hidden copy still loads; it is the host's markup.
- **Shadow roots:** Instagram's and Threads' `process()` scans only the document, so inside another component's shadow root (Lit, Stencil) their embeds never rendered, and the element fired `error` only after about 48 s of retries. The driver now fails at once with `social-embeds: the {label} embed cannot render inside a shadow root`. X's `widgets.load(el)`, Facebook's `XFBML.parse(el)` and Pinterest's `build(el)` take the container and still work.
- **ids:** placeholder copies no longer duplicate the children's `id`s.

## `createSocialEmbed` (2026-11-22, after 0.8.1)

### D113. An opt-in platform list for `<SocialEmbed>`

`<SocialEmbed>` was 28.0 KB gzipped in 0.8.1, and 71% of that was per-platform code: parsers 42%, plans 17%, components 12%. Trimming the shared code (strings, regexes) could save about 5% at most; every error message together is 405 bytes. The other way, a host lookup that lazy-loads each platform's parser, plan and component, would need `Suspense`, an extra request and a placeholder flash, and `renderToString` would lose the server-side fallback content (D29). The maintainer chose an opt-in list.

- **API:** `createSocialEmbed(list)` returns a component with `<SocialEmbed>`'s props that recognises only the listed platforms. Each platform is exported from the main entry under its id (`youtube`, `x`, `applemusic`, …), and `genericIframe` adds generic iframes. `<SocialEmbed>` is the same router over every platform, built on first render, so a page that imports only `createSocialEmbed` bundles none of the platforms it does not list.
- **Pure exports:** the platform values are object literals and the list a plain array, never calls, so bundlers can drop them; `parseEmbedWith` and `matchUrlWith` take the parsers, and `genericIframe` carries `parseIframe`, so without it the iframe check is left out too. Only frame ownership (`ownedFrame`, D110) stays global: code that a named platform serves never renders as a generic iframe, even when that platform is not in the list.
- **Order does not matter:** no fixture's element is embed code of two platforms, and no URL belongs to two (D103), so the first parser that matches is the only one. `test/parser/one-parser.test.ts` checks both, and `test/components/create-social-embed.test.tsx` renders every fixture and every playground URL through `<SocialEmbed>` and through `createSocialEmbed` with every platform, forwards and reversed, and compares the markup.
- **A client module:** in the Next.js App Router a Server Component cannot call a function from a client module, so the README has the call at the top of a `'use client'` module. Checked in Chrome on a Next.js 16 production build: a Server Component rendered the component from such a module with YouTube, X and a generic iframe; the server HTML held the embeds' wrappers, all three rendered, and Vimeo code, not in the list, rendered nothing.

Measured with esbuild from `dist`, minified, gzipped, React external:

| Import                                                         | Gzipped |
| -------------------------------------------------------------- | ------- |
| `createSocialEmbed([youtube])`                                 | 6.9 KB  |
| `createSocialEmbed([youtube, x])`                              | 10.1 KB |
| `createSocialEmbed([youtube, x, instagram, facebook, tiktok])` | 13.1 KB |
| the same five and `genericIframe`                              | 14.9 KB |
| `<SocialEmbed>`                                                | 28.3 KB |

`<SocialEmbed>` grew by 0.2 KB, for the platform table.

- **Not done:** a script platform still bundles the script descriptors and drivers of all five script platforms (X, Instagram, Threads, Facebook, Pinterest), because `loadPlatformScript` picks one by name. That is about 1 KB, also in `XEmbed` alone.

## Bundle size pass (2026-11-22, after 0.9.0)

### D114. Per-platform data in the parsers, one loader per script, Flickr's sizing in its plan

Profiling `YouTubeEmbed` and `XEmbed` by module (esbuild from `dist`, minified) after 0.9.0 showed shared code that carried every platform:

- **The HTML parser in every component:** `verifyWith` imported `parseHtml` and `rebuild` to check `fallbackHtml`, so `parser/html.js` (2.5 KB) sat in YouTube's and TikTok's bundles, which never have fallback content. Each parser that writes fallback content now has `trustsFallback` (X's also checks that the blockquote's last status link names the post, which `verify.ts` did before), and `verify.ts` imports no HTML code. `fallback?: Whitelist` on the parser is gone.
- **Tables of all 29 platforms:** `verify.ts` had every platform's shapes, `resolve.ts` every display name, and `lookup.ts` (Bluesky and Rumble) was in every component. Each parser now carries its `name` and `shapes`, and Bluesky's and Rumble's carry `needsLookup`. `lookup.ts` remains for `<SocialEmbed>`'s message about an unknown URL. An `embed` of another platform is reported as `expected a {Platform} embed, got {id}`, with the other platform's id rather than its name, so a component needs no other platform's name.
- **One loader for five scripts:** `loadPlatformScript(name)` switched over X, Instagram, Threads, Facebook and Pinterest, so `XEmbed` bundled all five descriptors and the Facebook SDK workarounds of D38 and D46. Each platform now has its own loader (`loadX` … `loadFacebook(locale)`) and each driver imports only its own; the descriptors make no calls at module level, so bundlers drop the unused ones. In `XEmbed`'s bundle `platform-scripts.js` went from 1908 to 328 bytes.
- **Flickr's sizing in every iframe component:** `srcWithSize` and `watchWidth` sat in `core/layout.ts`, which every iframe embed imports. They moved to `core/size-in-src.ts`, and Flickr's plan carries `sizeInSrc: { watch, src(width) }`; `IframeEmbed` and the element call those. The React frame watches once per frame even though the plan, and so `sizeInSrc`, is rebuilt on every render.

Measured with esbuild from `dist`, minified, gzipped, React external:

| Import                                                         | 0.9.0   | Now     |
| -------------------------------------------------------------- | ------- | ------- |
| `YouTubeEmbed`                                                 | 6.1 KB  | 4.2 KB  |
| `TikTokEmbed`                                                  | 5.5 KB  | 3.6 KB  |
| `XEmbed`                                                       | 6.5 KB  | 5.3 KB  |
| `InstagramEmbed`                                               | 6.3 KB  | 5.2 KB  |
| `FacebookEmbed`                                                | 8.8 KB  | 7.5 KB  |
| `GenericIframeEmbed`                                           | 5.3 KB  | 5.1 KB  |
| `createSocialEmbed([youtube])`                                 | 6.9 KB  | 6.1 KB  |
| `createSocialEmbed([youtube, x, instagram, facebook, tiktok])` | 13.1 KB | 12.4 KB |
| `<SocialEmbed>`                                                | 28.3 KB | 28.3 KB |
| `social-embeds/parser` (`parseEmbed`, `matchUrl`)              | 14.1 KB | 14.6 KB |
| `social-embeds/element`                                        | 26.7 KB | 26.6 KB |

- **The parser entry grew by 0.4 KB:** names, shapes and the fallback checks now ride on every parser object, which `parseEmbed` keeps whole. The parser entry runs mostly on servers; keeping them apart would need a second object per platform.
- **Not done:** splitting each parser's embed-code half from its URL half. YouTube's `parse` is about 20 lines; across the platforms it would save roughly 100 to 300 bytes per component for a change to every parser. `<SocialEmbed>` and the element hold every platform by design, so only rewriting parsers would shrink them.

Checked in Chrome on a Next.js 16 production build: X, Instagram, Threads, Facebook, Pinterest, Flickr, YouTube and TikTok on one page all rendered, with Instagram and Threads beside the Facebook SDK, Flickr's frame at `width=560&height=420` in its 560 px box, and no console error.

### D115. Height messages and Twitch's `parent` in the plans

A second profile after D114 found two pieces of `IframeEmbed` and `mountIframe` that only some platforms use:

- **Height messages:** the `message` listener, with its origin, source and range checks (D55), served only the 7 frames that post their height (Telegram, Reddit, Bluesky, Tumblr, Truth Social, Imgur, Strava). It moved to `core/message-height.ts` as `listenForHeight`, and those plans' `MessageHeight` objects carry it as `listen`; the checks are unchanged. The element registers it once per embed instead of once per created iframe.
- **Twitch's `parent`:** `hostParam` and `withHost` were in every iframe embed. Twitch's plan now carries `clientSrc: withParent`, which adds the page's host when the iframe is created, still never on the server (D28).

Measured from `dist` as in D114, gzipped: `YouTubeEmbed` 4.2 to 4.1 KB, `TikTokEmbed` 3.6 to 3.4 KB, `FacebookEmbed` 7.5 to 7.4 KB, `GenericIframeEmbed` 5.1 to 4.9 KB, `createSocialEmbed` with five platforms 12.4 to 12.3 KB; `<SocialEmbed>` and the element are unchanged within 30 bytes. Checked in Chrome on the Next.js 16 build: Telegram, Reddit, Bluesky, Truth Social and Imgur frames took the heights they posted (384, 316, 896, 204 and 433 px), and Twitch's frame had `parent=localhost`, with no console error.

- **Not done:** the 29 React wrappers repeat the same steps (resolve, plan, report, render) and list each option twice. One shared helper would save an estimated 0.5 to 1 KB gzipped in `<SocialEmbed>` and about 100 bytes in a single component, for a change to every component.

### D116. One body for every platform component

The 29 React wrappers repeated the same steps (resolve the input, plan it, report errors, render the frame or the script embed) and listed each option twice, once to take it out of the props and once to pass it to the plan. They now call `usePlan(props, parser, OPTIONS, plan)` and render with `frameOf` or `scriptOf`; each lists its options once, in an `as const` array that the type checker requires to name every key of the plan's options, so no option prop can reach the wrapper `<div>`. The host's `maxWidth` and `height` win over the plan's, as each component did by hand; only Bluesky, Flickr and Imgur pass `fallbackPlaceholder`, so the others never bundle it. `frameOf` lives beside `IframeEmbed` and `scriptOf` beside `ScriptEmbed`, so an iframe component still bundles no script code.

Measured from `dist` as in D114, gzipped: `<SocialEmbed>` 28.3 to 27.4 KB and `createSocialEmbed` with five platforms 12.3 to 12.2 KB, but a single component grows by 65 to 98 bytes (`YouTubeEmbed` 4.07 to 4.13 KB, `FacebookEmbed` 7.37 to 7.47 KB): a shared helper pays only once two components share it. The maintainer kept it for the smaller `<SocialEmbed>` and the 570 fewer lines.

### D117. Each parser in two halves: URL and embed code

A platform component needs only half of its parser: matching a URL and verifying an `embed` (`match`, `name`, `shapes`, `trustsFallback`, `needsLookup`, `ownsFrame`). The other half, reading the platform's embed code (`parse`, `parseScript`, `repair`, `isOwnScript`, `scriptOptions`, `allowsFbRoot`, `isOwnExtra`), only `parseEmbed` uses; components take embed code only as an `embed` that `parseEmbed` already made. Each platform now has `src/parser/matchers/<platform>.ts` with a `PlatformMatcher` and the helpers it needs, and `src/parser/platforms/<platform>.ts` spreads that matcher into the full `PlatformParser` with the embed-code half. Components and `usePlan` import the matcher; the registry, `parseEmbed`, `<SocialEmbed>`, `createSocialEmbed`'s platforms and the element keep the full parsers.

- **How it was split:** a script walked each module's syntax tree and put every top-level declaration in the half that uses it; declarations both halves use live in the matcher and are exported. Nothing was rewritten by hand except X: its fallback check called `x.parse`, so the "last status link" lookup became `lastStatus`, which `parse` and `trustsFallback` share.
- **Measured first:** stubbing out the embed-code half of five parsers before the change gave the ceiling (YouTube −256 bytes, TikTok −396, X −322, Instagram −262, Facebook −660), and the split reached it.

Measured from `dist` as in D114, gzipped:

| Import                               | 0.9.2    | Now      |
| ------------------------------------ | -------- | -------- |
| `YouTubeEmbed`                       | 4.13 KB  | 3.86 KB  |
| `TikTokEmbed`                        | 3.51 KB  | 3.09 KB  |
| `XEmbed`                             | 5.40 KB  | 5.12 KB  |
| `InstagramEmbed`                     | 5.31 KB  | 5.03 KB  |
| `FacebookEmbed`                      | 7.47 KB  | 6.79 KB  |
| `createSocialEmbed` with 5 platforms | 12.17 KB | 12.19 KB |
| `<SocialEmbed>`                      | 27.44 KB | 27.66 KB |
| `social-embeds/parser`               | 14.58 KB | 14.78 KB |
| `social-embeds/element`              | 26.67 KB | 26.82 KB |

- **What it costs:** bundles that hold every parser grow by 0.1 to 0.2 KB. Helpers that both halves use are now exported across modules, which a minifier cannot fold away, and each parser object copies its matcher's fields.

### D118. Module-level values a minifier can drop

In a one-page Next.js 16 production app, each platform component, rendered from a Server Component, added at least 15 KB gzipped under Turbopack, against 3 to 7 KB under webpack. `createSocialEmbed([youtube])` in a `'use client'` module added about 17 KB under both. The chunk for a page with only `YouTubeEmbed` held every platform's URL matcher and half the embed-code parsers.

- **Cause:** Turbopack hoists the package's modules into one scope and leaves dead code to the minifier; webpack's module concatenation does the same for `createSocialEmbed`'s modules. A minifier drops an unused `const`, but keeps an initialiser that may have side effects: each parser was `{ ...matcher, parse… }` (D117), and a spread may run getters, so `({ ...{ platform: "soundcloud", … }, parse(t) {…} })` stayed in the chunk with everything it references. Module-level `new RegExp(…)`, `new Set(…)` and `new Map(…)` stayed for the same reason.
- **Fix:** each parser is `/* @__PURE__ */ parserOf(matcher, { … })`, and module-level `new RegExp`, `new Set`, `new Map` and Reddit's `.map` carry `/* @__PURE__ */`. Rolldown keeps the annotations in `dist`, and Turbopack's minifier, terser, esbuild and Rollup honour them. `test/core/removable-modules.test.ts` fails on a module-level call or `new` without the annotation, and on an object literal with a spread, outside the element.
- **Measured first:** patching `dist` in a copy showed which change mattered. Removing the parser registry from `matchWith`'s module changed nothing; the parser spreads were 10 of the 11 KB; the `new` annotations were the rest.

One page per app, Next.js 16.4, page JavaScript added to a page without an embed, gzipped:

| Import                                        | Turbopack before | Turbopack now | webpack before | webpack now |
| --------------------------------------------- | ---------------- | ------------- | -------------- | ----------- |
| `SnapchatEmbed` (smallest)                    | 15.3 KB          | 3.3 KB        | 2.8 KB         | 2.8 KB      |
| `TikTokEmbed`                                 | 15.7 KB          | 3.8 KB        | 3.1 KB         | 3.1 KB      |
| `YouTubeEmbed`                                | 15.8 KB          | 4.5 KB        | 3.9 KB         | 3.9 KB      |
| `XEmbed`                                      | 16.3 KB          | 5.5 KB        | 5.0 KB         | 5.0 KB      |
| `FacebookEmbed`                               | 17.6 KB          | 7.1 KB        | 6.7 KB         | 6.7 KB      |
| `createSocialEmbed([youtube])`, client module | 16.6 KB          | 6.5 KB        | 17.3 KB        | 7.4 KB      |
| `<SocialEmbed>`                               | 26.7 KB          | 26.7 KB       | 27.0 KB        | 27.0 KB     |

- **What it costs:** nothing in esbuild's bundles from `dist`, which already dropped these; `social-embeds/element` grows by 0.1 KB.
- **Not done:** lazy-loading each platform's rendering in `<SocialEmbed>` was built and measured in the same apps, then dropped: Turbopack merged the 30 dynamic imports into one 17 KB chunk that every page importing the package loaded up front, so a `<SocialEmbed>` page grew by 5 KB and a `YouTubeEmbed` page by 15 KB, while webpack saved 7 KB.

## Iframe titles (2026-12-01, after 0.9.5)

### D119. A title for the iframe a platform script adds

Lighthouse's and axe's `frame-title` audit failed on a woman.bg page with an Instagram post: `embed.js` creates `iframe.instagram-media` with no `title`, so screen readers announce an unnamed frame.

- **What the scripts do:** measured in Chromium on the playground's `/eager` and `/many` pages with 0.9.5. Instagram's and Threads' `embed.js` add iframes without a `title`. X's `widgets.js` titles the post `X Post`, and its hidden settings and analytics frames too. Facebook's SDK titles its frames `fb:post Facebook Social Plugin` and `fb:video Facebook Social Plugin`. Pinterest draws the pin into the page, with no iframe. Every iframe the package creates already had a title.
- **Fix:** `titleFrames` gives each iframe under a script embed's container that has no title, or only whitespace, the plan's `title` (`Instagram post`, `Threads post`, `X post`, `Facebook post`, `Facebook video`, `Pinterest pin`). A `MutationObserver` on the container keeps doing so for iframes added or replaced later, from mount to unmount, apart from the driver's render watch: it does not wait for the embed to come near, and it keeps running after `onLoad` and across `<Activity>`. A title the script or the host set is never replaced; a title the package set is replaced when `iframeTitle` changes.
- **Override:** `iframeTitle` sets the title on every embed, and a blank one keeps the default, since an empty `title` fails the audit too: on the package's own iframe, where the plan's title stays in error messages, and on a script's iframe that has none. `<SocialEmbed>` also takes a function of the platform id, `'iframe'` for a generic iframe, so one prop can localise every platform. The element's `iframe-title` attribute does the same and retitles in place.
- **Checked:** axe-core 4.14 `frame-title` on `/eager` (5 script embeds, `lazy` off) and on `/many` after scrolling (38 visible iframes, Instagram, X and TikTok among them): no violations.
- **Firefox:** in headless Firefox 161 on 2026-12-01, against a production build of the playground at 0.10.0, Instagram's and Threads' iframes got `Instagram post` and `Threads post`, X's kept `X Post` and Facebook's kept `fb:post Facebook Social Plugin` and `fb:video Facebook Social Plugin`. With strict tracking protection, the Threads frame that rendered was titled too.
- **What it costs:** `social-embeds/element` grows by about 0.24 KB gzipped.

## Height timeout on screen (2026-12-01, after 0.9.5)

### D120. A frame sized by messages counts its timeout only on screen

Bluesky and Tumblr reported `did not report its height` on every run in the desktop app's browser pane.

- **The frames are unchanged.** Read on 2026-12-01: Bluesky's frame posts `{ height, id }` to `'*'` (D70) and Tumblr's posts `{"method":"tumblr-post:sizeChange","args":[…]}` (D74), both from a `ResizeObserver`. Chrome runs neither painting nor a `ResizeObserver` in a cross-origin frame that is off screen or in a hidden page.
- **Telegram and Reddit post on load.** In a minimized Chrome window their frames still posted (`{"event":"resize","height":384}`, `{"type":"resize.embed","data":316}`). Bluesky and Tumblr posted nothing and timed out at their start heights.
- **The pane:** hidden, it stops painting (rAF ran 81 times in 18 s) but reports `visibilityState: 'visible'`. With paints forced by screenshots, both frames took their heights (949 and 1693 px).
- **The package's part:** D81 started the 15 s when the frame came within 200 px. In headless Chrome 158 with an 813 px viewport, `/tumblr`'s second frame was created near the fold, then pushed to y = 2156 when the first grew from 400 to 1693 px. It posted nothing and reported `onError`, although it sized itself once scrolled to.

For frames sized by messages, the 15 s now run only while the frame's box intersects the viewport and `document.visibilityState` is not `hidden`. Leaving either stops the count, and coming back starts a full 15 s. `onError` fires at most once, and a height that arrives later still calls `onLoad` (D78). Frames timed by `load` keep D91: `load` fires off screen too.

`MessageHeight.onScreen` (`watchOnScreen` in `core/message-height.ts`) does the watching. The 7 plans carry it as they carry `listen` (D115), so the other iframe components bundle only the hook that calls it.

Measured with rolldown from `dist`, minified, gzipped, React external: `BlueskyEmbed` 4.26 to 4.43 KB, `TumblrEmbed` 2.96 to 3.13 KB, `TelegramEmbed` 3.14 to 3.32 KB, `YouTubeEmbed` 3.85 to 3.90 KB, `TikTokEmbed` 3.12 to 3.17 KB, `<SocialEmbed>` 26.88 to 27.03 KB, `social-embeds/element` 26.94 to 27.11 KB.

Checked in headless Chrome 158 against the playground: on `/tumblr` at 813 px the pushed frame reported no error in 20 s, then took 1693 px when scrolled to. `/bluesky` frames took 949 px. In a minimized window `/tumblr` reported no error in 20 s. On `/element` the Bluesky and Tumblr URL samples fired `load` at 949 and 1693 px.

Checked in headless Firefox 161 on 2026-12-01, against a production build of the playground at 0.10.0, with a new profile. Each screen of `/element` stayed in view for 3 s, then each embed still waiting was kept on screen for 18 s:

- **Standard tracking protection:** 48 of the 51 embeds fired `load`, Bluesky at 949 px and Tumblr at 1693 px; the other 3 are the samples meant to fail (Dailymotion without a Player ID, Bluesky's handle URL, Rumble's page URL). On `/many` the only error was the second copy of one Threads post (D122).
- **Strict tracking protection**, after 45 s for the block lists to download: 33 of 51 fired `load`, and none was left waiting. The two Reddit frames were still waiting after the fast pass, then reported `did not report its height` after 18 s on screen. TikTok, Snapchat and LinkedIn reported `did not load` (D91). X's `widgets.js` and Instagram's `embed.js` reported `did not initialise`, and Facebook's SDK `could not load`.

- **Not covered:** a page that stops painting while it reports `visible`, as the hidden pane does; nothing on the page can tell.
- **Reddit's other timeouts:** in headless Chrome `embed.reddit.com` answered every frame with HTTP 403, so no height came. Headful Chrome got 200. The package cannot change that.

## Platforms chosen at runtime (2026-12-01, after 0.10.0)

### D121. No platform selection at runtime in Next.js

The question from 2026-11-23: when embed code comes from a CMS and can be any platform, can a page load the code of only the platforms it holds, instead of the whole `<SocialEmbed>`? `createSocialEmbed` cannot, because its list is fixed when the app is built (D113), and loading each platform on demand inside `<SocialEmbed>` was dropped (D118).

Measured in Next.js 16.4.6 production builds of 0.10.0, one app per setup. Each app had one route, `/[kind]`, prerendered for a page with no embed, an X post, a YouTube video and both, and a page that does not import the package. The table gives the JavaScript the page loaded in Chromium, gzipped, minus that page's:

| Setup                                                                                                 | Turbopack, no embed | Turbopack, embeds | webpack, no embed | webpack, embeds |
| ----------------------------------------------------------------------------------------------------- | ------------------- | ----------------- | ----------------- | --------------- |
| `<SocialEmbed html>` in the page                                                                      | 26.5 KB             | 26.5 KB           | 0                 | 26.8 KB         |
| `parseEmbed` in a Server Component, a switch over all 29 platform components and `GenericIframeEmbed` | 20.7 KB             | 20.7 KB           | 0                 | 21.1 KB         |
| the same switch, each component from its own `'use client'` entry                                     | 23.2 KB             | 23.2 KB           | 0                 | 22.3 KB         |
| the same switch over five platforms and `GenericIframeEmbed`                                          | 11.9 KB             | 11.9 KB           | not measured      | not measured    |
| `<SocialEmbed>` through `next/dynamic` in a client module                                             | 1.8 KB              | 28.8 KB           | not measured      | not measured    |

- **One chunk per route:** the X post, the YouTube video and both loaded the same bytes in every setup. Both bundlers put the client components that a route's Server Components import into one chunk. webpack loads it only when the page renders one of them; Turbopack loads it on every page of the route, also with no embed.
- **Per-platform entries** (`social-embeds/x`, …) were merged back into one chunk and made it 1 to 2.5 KB bigger.
- **Parsing on the server** keeps the embed-code parsers out of the browser, about 6 KB. The rest is the components with their plans, drivers and URL checks, which an `embed` parsed on the server still needs.
- **`next/dynamic`** gives Turbopack a chunk that loads only when an embed renders: 1.8 KB on a page without one, 2.3 KB more on a page with one.

No API chooses platforms at runtime, and the package has no per-platform entries. A `social-embeds/server` component would save the same 6 KB as a switch written in the app, but it could take no `onLoad` or `onError`, which cannot cross into the browser, and it would be a second API to keep. The README's Next.js section shows both recipes; the switch in it was built with Next.js 16.4.6, TypeScript included.

## Threads: the same post twice (2026-12-02, after 0.10.0)

### D122. Each rendered Threads blockquote gets its own id

On the playground's `/many` page, the second embed of the same Threads post reported `the Threads embed did not render`, in Chromium and in Firefox 161.

- **Cause:** `embed.js` (read 2026-12-01) gives each iframe a `data-text-app-payload-id` with the blockquote's `id`, and on every height message removes `document.getElementById` of that id (D32 kept the embed code's `id="ig-tp-{code}"` for this). Both copies of a post carry the same id. In headless Firefox the first copy's frame posted 4 heights (578, 578, 586 px): the first removed its own blockquote, a later one removed the second copy's, which was still waiting off screen with `lazy`. When the second copy came near, its container was empty and `process()` had nothing to render. Two copies that render at once, as with `lazy={false}`, both rendered.
- **Fix:** the Threads driver adds `-{n}` to the blockquote's id, from a counter, just before it adds the class, and only when the blockquote has no class yet, so a retry keeps the id `embed.js` linked (D39). The server HTML and the plan's markup keep `ig-tp-{code}`. React and the element share the driver.

## 1.0.0 (2026-12-02)

### D123. What 1.0.0 promises

Before 1.0.0 the public API was reviewed: the exports, props, the element's attributes and events, the parser's types and the error messages.

- **Timeout errors name the platform.** Iframe embeds reported `social-embeds: {title} did not load` with the iframe's title, such as `TikTok video player` or `Spotify Embed`; for Snapchat and generic iframes that title can come from the embed code, so the post's own text ended up in the message. They now report `social-embeds: the {platform} embed did not load` or `… did not report its height`, as script embeds report `the X embed did not render`. `IframePlan` gets `label`, the platform's name; a generic iframe's is `generic iframe`.
- **Dailymotion:** `… needs a Player ID: pass playerId to DailymotionEmbed` was wrong advice from `<SocialEmbed>` and the element, which take no Player ID. It is now `social-embeds: a Dailymotion embed needs a Player ID`.
- **One message for a rejected generic iframe:** `GenericIframeEmbed` said `not an iframe embed code` where `genericPlan` said `not a generic iframe embed`; both now say the latter.
- **Kept:** `ParsedEmbed.variant` stays `'sdk' | 'iframe'`, although X, Instagram, Threads and Pinterest load scripts that are not SDKs, because renaming it would break code that reads it for little gain. React's `lazy` and the element's `eager` stay inverse (D112).
- **Semver:** the README's Compatibility section covers the exports, components, props, the element's attributes, properties and events, and the shapes of `ParsedEmbed` and `ParsedIframe`. Error messages keep the `social-embeds:` prefix but not their wording. Defaults such as titles, widths, heights and timeouts, what is recognised, and the versions of platform scripts can change in minor releases.
- **Docs:** the README drops its notes on behaviour before 0.7.0 and 0.9.4, which the changelog keeps, and the parser types' field comments are TSDoc, so editors show them.

### D124. A failed script embed renders nothing

On woman.bg on 2026-12-02, Instagram answered `embed.js` for one browser session with a 302 to `/accounts/login/` (`is_from_rle`, likely a rate limit; the same happened on localhost on 2026-11-23). The browser fired `error`, the loader gave up after its attempts, and D106 kept the embed code's fallback content, so the article showed "View this post on Instagram", the caption and "A post shared by …" as a broken block. A reload a minute later rendered all three posts.

- **Rule:** once a script embed (X, Instagram, Threads, Facebook, Pinterest) fails for good, the package removes it: `ScriptEmbed` returns `null`, and `mountScript` runs its cleanup, which removes the wrapper. Failing for good is what D106 counted: the script did not load, all render attempts timed out, or `render` threw a `FinalError`. This replaces D106's "View this post on {Platform}" link for URL input and its kept fallback content for embed code, and `src/core/post-link.ts` is gone.
- **`onError`** still fires once with the same message; the element's `error` event too. A host that wants a link, or wants to drop its own wrapper and margin, does it there.
- **Late signals:** a render signal after the final failure is now ignored and `onLoad` does not fire, since nothing is left to show. Only Facebook's driver, whose `stop` cannot cancel the SDK's parse callback, could signal that late. `<Activity>` showing a failed embed again does not retry it.
- **Render timeouts count only on screen:** a timeout no longer means the post cannot render. In the desktop app's browser pane, which stops painting while hidden, the first three X embeds on `/x` timed out after about 48 s and were removed; before, their iframes stayed and rendered once painted. X waits for a sized iframe, and as D120 found for Bluesky and Tumblr, Chrome does not paint a cross-origin frame off screen or in a hidden page. A reader who scrolls past an X post, or switches tabs, before it renders would lose it. Each attempt's 15 s now count only while the container is on screen and `document.visibilityState` is not `hidden`; leaving either stops the count and coming back starts a full 15 s, as D120 does for frames sized by messages. One `watchOnScreen` per embed serves all its attempts (`src/core/screen-timer.ts`). Instagram was not affected: its signal, `instagram-media-rendered`, came without painting. Loading the script is not gated, so a script that does not load is still removed after the loader's attempts, about 3 to 4 s. `social-embeds/element` grew from 27,365 to 27,514 bytes gzipped with the drawn-frame check below. Measured on 2026-12-03 with rolldown from `dist`, minified, gzipped, React external, from `9c46f87` to 1.0.0: `XEmbed` 5,123 to 5,253 bytes, `InstagramEmbed` 5,021 to 5,171, `ThreadsEmbed` 5,005 to 5,163, `FacebookEmbed` 6,875 to 7,026, `PinterestEmbed` 3,802 to 3,945, `<SocialEmbed>` 27,494 to 27,545.
- **Element:** the element treated a missing output as removed by outside code and mounted it again, which looped forever once the platform script kept failing. A failed script mount now clears the element's mounted embed, so the same input stays empty and a new `html` or `url` mounts as usual. `update` on a failed mount does nothing.
- **A drawn frame stays:** at the final failure, a container holding an iframe with a height inside its border (`clientHeight > 0` since D129, `hasDrawnFrame` in `src/core/drivers.ts`) keeps its content; only the placeholder goes and `onError` fires. The review of this change found that the drivers' signals are platform markup (`instagram-media-rendered`, Threads removing its blockquote, Pinterest's `span[data-pin-id]`): if a platform renamed one, every post of that platform would render and then be removed after about 48 s on screen. Before, the same change cost only a stray link and a false `onError`. X's unpainted frame is 0 px tall and is still removed, and a script that never loaded leaves no frame. The element keeps such an output mounted, so attribute changes still restyle it.
- **Firefox tracking protection:** Firefox swaps X's `widgets.js` for its SmartBlock shim (D123), so X posts never render there; X embed code's fallback text is removed after about 48 s on screen. Accepted by the maintainer: no half-built embed stays in an article.
- **Checked in Firefox 161** on 2026-12-03, headless, with a new profile and strict tracking protection, against a production build of the playground at 1.0.0. On `/x`, `widgets.js` was requested but `twttr` never appeared, so all 6 X embeds reported `social-embeds: https://platform.twitter.com/widgets.js did not initialise` after the loader's attempts and were removed by 60 s; embed code's quoted post showed until then. On `/instagram` the same happened with `embed.js` and `instgrm` (3 embeds). Unlike D123's run, where the shim defined `twttr` and X failed at rendering, both failed at loading, which is not gated by the screen. No SmartBlock placeholder appeared in any container: the blockquote gets `instagram-media` only when the driver renders it (D39), and here it never did. Whether Firefox's webcompat add-on ran in this automated profile was not checked.
- **Kept:** fallback content still shows from the server HTML until the script upgrades it or fails (D34), so crawlers and visitors without JavaScript still see it. Iframe embeds keep D91: a frame that has not loaded or not reported its height may still show the post, as Bluesky's and Tumblr's do (D120), so its failure is not certain enough to remove it.

### D125. `hasFixedBox`: which embeds load lazily without moving the page

The nbg-nextjs sites render every article embed with `lazy={false}`, because a lazy embed grew on screen and moved the page. Measured on 2026-12-07 with two hotnews.bg articles' embed code in a local copy of their mobile layout (412 px wide, 4x CPU slowdown, Chrome, slow 4G while scrolling at reading speed):

- **Cost of `lazy={false}`:** every embed loads with the page. The TikTok player was 2.0 MB and 3.2 s of main-thread work (+1.2 s Total Blocking Time), without its video, which TikTok refused to the automated browser. A Facebook reel's `video.php` frame was 2.9 to 10 MB, 1.5 to 8.7 MB of it video fetched while off screen. YouTube was 1.2 MB, Instagram 1.4 MB, X 0.4 to 1.2 MB and a Facebook post 0.6 MB.
- **Which embeds move the page with `lazy`:** none of the players. TikTok, YouTube and the reel kept the `aspect-ratio` box of the server HTML and scored 0 CLS. The posts that size themselves grew on screen: a Facebook post scored 0.212 (300 to 578 px), X posts 0.108 (96 to 245 and 336 to 693 px), and Instagram moved the page as much as 0.90 (its 120 px fallback content to 881 px). Chrome marks Instagram's shift `hadRecentInput`, so CLS left it out; why was not found. A reader scrolls 200 px in about 1.3 s, and those posts took 3 to 11 s to render after they came near.
- **Rule:** `hasFixedBox(embed)` from `social-embeds/parser` is false for X, Instagram, Threads and Pinterest, which a platform script sizes, and for Telegram, Reddit, Bluesky, Tumblr, Truth Social, Imgur and Strava, whose frames post their height. Facebook is true only for the two inputs that skip the SDK (D45). Every other platform is true. It describes the components without option props: Facebook's `showText` can move a video from the SDK to an iframe.
- **No plans in the parser:** `planEmbed` would give the answer, but it imports every plan and driver, which per-platform bundles leave out (D118). The rule is a set of 11 platforms and Facebook's condition. `test/parser/fixed-box.test.ts` checks it against `planEmbed` for every fixture that renders, and requires a fixture of every platform, so a new platform, or a plan that changes how it sizes, fails the test. A plan error, such as Dailymotion's embed code without a Player ID, renders nothing and is left out.
- **Size:** measured with Vite 8 from `dist`, minified, gzipped: `parseEmbed` alone 16,002 bytes before and 16,001 after; with `hasFixedBox` 16,133. The main entry and `social-embeds/element` are unchanged.
- **Hosts:** `lazy={!embed || hasFixedBox(embed)}` loads players lazily and posts at once. Posts still load with the page: making them lazy without moving it needs a reserved height and an earlier start, which this change does not include.

### D126. A click-to-load facade for players

D125 measured the players as the heavy part of an article's embeds: the TikTok player 2.0 MB and 3.2 s of main-thread work before its video, a Facebook reel 2.9 to 10 MB, most of it video fetched off screen. `lazy` only delays them until they come near; a reader who scrolls past still loads them. Their box is known before they load (D125), so a stand-in of the same size moves nothing.

- **API:** `facade` (default `false`) and `poster` on the iframe components and `<SocialEmbed>`, which passes them only to platforms that can render an iframe, like `height`. The element takes `facade` (a boolean attribute; `"false"` is off) and `poster`, with reflecting properties; a change to either mounts the embed again, as a new `url` does. Script embeds drop both, so neither reaches their wrapper.
- **Which players:** a plan that can be tapped has `play`: its `src` with playback on, and a poster where there is one. YouTube, TikTok, Facebook video iframes (embed code without the post text, and D45's route), Vimeo, Twitch, Kick and Streamable, each with a documented autoplay parameter: `autoplay=1`, or `autoplay=true` for Facebook, Twitch and Kick. Left out: Dailymotion, whose autoplay is a setting of the Player ID; Rumble, with no documented parameter; audio players; and posts, which size themselves, so loading one on a tap would move the page more than 500 ms after the tap, which CLS counts.
- **The tap's `src`:** the plan's own query with `autoplay` added last; `query` keeps the parameter's first position and its last value. The embed code's other parameters stay, `muted` included, so TikTok's share code, which has `autoplay=1&muted=1`, plays muted after the tap.
- **Poster:** only YouTube serves one at a URL built from the id: `https://i.ytimg.com/vi/{id}/hqdefault.jpg`, 480×360 with letterbox bars that `object-fit: cover` crops. It is requested from Google in privacy-enhanced mode too; `i.ytimg.com` sets no cookies. Playlists and live streams have none. TikTok's and Vimeo's need an oEmbed request, Facebook's a Graph API token, and Twitch, Kick and Streamable document no static URL, so they show the platform's name unless the host passes `poster`.
- **Look and behaviour:** a `<button>` fills the box: `#111`, the poster with `object-fit: cover`, a 64 px play circle, and the platform's name where there is no poster. Its name is the iframe title (`iframeTitle`); the icon is `aria-hidden` and the image's `alt` is empty, loaded with `loading="lazy"`. It renders on the server. The tap replaces it with the same picture as an `aria-hidden` `<div>` until the player's `load`, so nothing flashes, creates the iframe whatever `lazy` says, and moves focus into it. `onLoad` and the 15 s timeout start with the tap; before it nothing of the platform loads and no observer runs in the element.
- **Element:** the same elements and inline styles as React, from `src/core/facade.ts`. `test/element/facade.test.tsx` compares the facade and the tapped iframe with React for a fixture of each of the seven platforms.
- **Size:** measured with Vite 8 from `dist`, minified, gzipped, React external, before and after: `YouTubeEmbed` 5,199 to 5,869 bytes, `TikTokEmbed` 4,354 to 4,981, `XEmbed` 6,783 to 6,797, `<SocialEmbed>` 30,792 to 31,592. `social-embeds/element` 27,662 to 28,511 (zlib default, as `check:element`). The facade is bundled with every iframe component, used or not.
- **Checked in Chrome** on 2026-12-07, in the desktop app's browser pane, on the playground's new `/facade` page with a development build: before any tap the page had no iframe, and the only platform request was YouTube's poster. A real click on each of the seven loaded the player with its autoplay parameter in the same box, with Twitch's `parent` added; focus moved into YouTube's frame, YouTube played to the end and Vimeo played. TikTok's player showed its own cookie dialog before playing, as it does without the facade. Twitch's channel was offline. No console errors.

### D127. Posts load lazily without moving the page: a reserved height and an earlier start

D125 found that only posts that size themselves move the page with `lazy`: their box before the render is fallback content or a skeleton, and they render 3 to 11 s after they come within 200 px, on a phone on slow 4G. D34 rendered no skeleton when embed code had fallback content, so an Instagram post's box was its two lines of fallback text, 120 px, until it grew to 881 px.

- **Reserved height:** fallback content now sits in a box with the skeleton's `minHeight` (D34's per-platform values: X 250, Instagram 680, Threads 240, Facebook post 300 and video 200, Pinterest 270) until the post renders or fails. A host placeholder keeps its own height, as before. `placeholderHeight` replaces the value, for the skeleton too, and replaces the starting height of the frames that report their height (D55). Fixed boxes ignore it. The minimum goes when the post renders, so a post smaller than it shrinks; the values are close to the smallest post of each kind (D34), so that is rare and small: an X text post went from 250 to 245 px.
- **Earlier start:** `rootMargin` sets the margin of the observer that starts a lazy embed; the default stays `'200px 0px'`. The 15 s timeout of an eager frame still waits for 200 px (D81, D91). The element reads `root-margin` when the embed starts, so a change never reloads one that has loaded; `placeholder-height` restyles in place.
- **Measured** on 2026-12-07 in the setup of D125 (412 px, 4x CPU, Chrome, slow 4G while scrolling, one run each), with the production build and the host config `lazy` on, `facade` on and `rootMargin: '1000px 0px'` for embeds without a fixed box, against the hotnews.bg articles' embed code:
  - **Page load, no scrolling (as PageSpeed loads it):** no embed bytes and no embed main-thread work on either article. With `lazy={false}`, the article with a TikTok player and an Instagram post loaded 3.5 MB and 3.6 s of main-thread work, and the one with a Facebook reel 2.9 to 10 MB.
  - **Reading speed:** the article with a TikTok player and an Instagram post moved 0.008 (0.921 with `lazy` alone); Instagram alone 0.009 (0.907), X 0 (0.108), a Facebook post 0 (0.212). The reserved height alone took Instagram from 0.907 to 0.279, a 1000 px margin alone to 0.439; both are needed on a phone, where Instagram takes about 11 s.
  - **Flicking to the end:** posts finish above the viewport. Chrome's scroll anchoring kept X and Facebook still, but not always Instagram, whose growth above the viewport still moved the page 0.27 (0.90 before); Chrome reports Instagram's shifts with `hadRecentInput`, so CLS leaves them out (D125). A Facebook post that the wider margin had started at page load finished while the flick passed over it: 0.298, against 0 in a run with the 200 px default.
- **Off screen:** Instagram's frame reports its height below the viewport too: started at page load 500 px below it, the box went from 680 to 881 px there, with nothing on screen moving. In a page that is not painted, such as a hidden tab or the desktop app's hidden browser pane, Instagram marks its post rendered while its frame is still 2 px tall (D124), so the box shrinks to it and grows when the page is shown, as it did from the fallback content's height before this change.
- **Size:** measured as in D126, before and after: `XEmbed` 6,797 to 6,840 bytes, `InstagramEmbed` 6,707 to 6,756, `TelegramEmbed` 5,170 to 5,213, `YouTubeEmbed` 5,869 to 5,911, `<SocialEmbed>` 31,592 to 31,673; `social-embeds/element` 28,511 to 28,668.

### D128. A script embed holds its reserved height, with the skeleton behind the post

A host that renders Facebook embeds as D127 suggests (`facade`, `rootMargin: '1000px 0px'` for embeds without a fixed box) reported shift while scrolling an article of 24 Facebook posts and videos at 412 px: about 0.23, with Facebook boxes changing height after their first render, up to four times (300, 492, 456, 630, 456 px).

- **What changes a Facebook box's height** (Chrome, 412 px, the plugin's messages logged in the page): `FB.XFBML.parse` first adds a `span` and an `iframe` with `height: auto` to the `fb-post` or `fb-video` div, so the frame takes the browser's default 150 px (posts) or a 24 px line (videos). The plugin then posts `type=resize&width=…&height=…`, and the SDK sets that height on the span and the frame: 0.4 to 0.9 s after the frame was added, 1 to 2 s on slow 4G, up to 7 s for embeds that start together at page load. The parse callback, the render signal, follows: 20 to 100 ms after the resize for posts, but 0.6 s, and 1.6 to 7 s on slow 4G, for a video without fallback content. For Meta's SDK video code with fallback content it comes with the first resize, 124 px, and a second resize, 214 px, follows 100 to 250 ms later.
- **The cause:** the skeleton sat below the platform markup until the render signal (D34). Facebook's frame shows before that signal, so the box was the frame plus the skeleton: a post from its URL went 300 → 456 → 878 → 578 px, a video 200 → 224 → 414 → 214. A video's last change waited for the late callback, by which time the reader had often scrolled to it. X, Instagram and Threads from a URL did the same (X 250 → 266 → 485 → 225, Instagram 680 → 1,449 → 714); embed code with fallback content did not, because D127 gave that a `min-height`.
- **Change:** until the post renders, the box holds the reserved height as its `min-height`, and the skeleton fills it from behind the markup (`position: absolute`, `inset: 0`, `z-index: -1`, in a box with `isolation: isolate`). The box is the taller of the two, so it changes once, when the platform sets the frame's height, and the render signal no longer moves anything when the post is taller than the reserve. A host `placeholder` keeps its own height below the markup, as before.
- **Facebook video embed code with the player's size** (the `width` and `height` of its `video.php` query, which the parser reads as `size`) holds the player's aspect ratio instead of 200 px, as `aspect-ratio` without a `min-height`, so taller content still grows the box: a reel's 267×476 holds 677 px at 380 px, against 881 px once rendered with its post text. `placeholderHeight` still wins. Post embed code has no height the parser reads, so posts keep 300.
- **Not done:** holding the tallest height seen would leave space under a post that shrinks (one went 630 → 456). A Facebook video with a known size is not a fixed box: with its post text it sizes itself, and without it is already the plain iframe (D45). Loading eagerly moved nothing in the measurement below, but loaded about 846 requests with the page against 87. The callback that comes with a video's first resize still shrinks its box from 200 to 124 px before it grows to 214; holding the reserve past the render signal would need a settle timer, and the shift is small. Raising Facebook's default heights (D34) is left to the maintainer.
- **Measured** on 2026-12-09 with `scripts/measure-scroll-cls.mjs` and the playground's `/facebook-scroll` (24 Facebook embeds of the six inputs, and 4 YouTube facades), Chrome at 412×900, DPR 1.75, mobile, the development server, two runs each, one for the last column: in its second run Facebook had stopped serving its video plugin to the automated browser, and Meta's own SDK code on a bare page drew no video either, while posts still rendered. CLS is the largest session window of layout shifts without recent input:

  | Scroll                                      | 1.1.0         | holding the height | and the aspect ratio |
  | ------------------------------------------- | ------------- | ------------------ | -------------------- |
  | 300 px every 1 s                            | 0 and 0.053   | 0 and 0            | 0                    |
  | 600 px every 350 ms                         | 1.11 and 1.15 | 0.60 and 0.68      | 0                    |
  | 300 px every 1 s, 4x CPU, slow 4G           | 0.86 and 0.65 | 0.57 and 0.59      | 0.53                 |
  | `lazy={false}`, no facade, 300 px every 1 s | 0.053 (both)  | 0 (both)           | 0                    |

  On slow 4G each Facebook box changed height 3 times before (once for video code with fallback content), and once after. What is left there comes from the four embeds that start at page load and render about 7 s later, when the reader has reached them. The 0.23 the host measured without throttling did not reproduce with Facebook's own posts: there, 1.1.0 scored 0 and 0.053. On a page of X, Instagram, Threads and Pinterest posts with YouTube and TikTok players (`/scroll-posts`, not kept), CLS went from 0.097 and 0.091 to 0.002 and 0.002, and on slow 4G from 1.54 to 0.06.

- **Size:** measured with Vite 8 as a library build of each export from `dist`, minified, gzipped, React external; before and after: `XEmbed` 6,186 to 6,309 bytes, `InstagramEmbed` 6,108 to 6,227, `FacebookEmbed` 8,958 to 9,090, `YouTubeEmbed` 5,278 to 5,265, `<SocialEmbed>` 31,870 to 32,017; `social-embeds/element` 28,668 to 28,795.

### D129. A frame's border is not a drawn frame

On woman.bg on 2026-12-16 an Instagram reel left its embed code's fallback text, "View this post on Instagram" and "A post shared by …" in Bulgarian, in the article, the broken block D124 removes. Instagram served its broken-media page for that reel ("The link to this photo or video may be broken, or the post may have been removed", `EmbedBrokenMedia`). That frame posts `LOADING` and never `MEASURE`, so embed.js keeps the blockquote visible and leaves its iframe at `height="0"`, `position: absolute`, with a 1 px border. A post in the same article rendered.

- **The cause:** the iframe's border box was 2 px tall, so `getBoundingClientRect().height > 0` counted it as drawn, and D124 kept the container with its fallback content after the three render attempts.
- **Change:** `hasDrawnFrame` reads `clientHeight`, which leaves out the border. Checked in Chrome: a frame of `height="0"` with a 1 px border gives a box of 2 and a `clientHeight` of 0; a frame of 300 px gives 300 for both, also when `display: inline` inside a `span`, as Facebook's frame is. The broken reel is now removed and `onError` fires, as for any other failed post.
- **Not done:** how Instagram decides a post cannot be embedded is not visible from the host: it gives the same message for a removed post, a private account and an owner who turned embedding off.

## Open VERIFY items

| ID  | Item                                            | Milestone | Status                                          |
| --- | ----------------------------------------------- | --------- | ----------------------------------------------- |
| V1  | Threads manual initialisation (§3)              | 5         | resolved: `instgrm.Embeds.process()` (D25, D32) |
| V2  | TikTok manual initialisation (§3)               | —         | no longer applies (D11)                         |
| V3  | Facebook post URL shapes the SDK accepts (§4.2) | 2         | resolved (D21)                                  |
| V4  | Default `maxWidth` per platform (§6)            | 4, 5      | resolved (D30, D33)                             |
| V5  | Fluid-width attribute per platform (§6.1)       | 5         | resolved (D33)                                  |
