---
'social-embeds': major
---

1.0.0: the API is stable. The README's new Compatibility section says what a major release protects: the exports, components, props, the element's attributes, properties and events, and the shapes of `ParsedEmbed` and `ParsedIframe`. Error messages keep their `social-embeds:` prefix, but their wording can change in a minor release.

Breaking changes in error messages:

- Iframe embeds that time out name the platform instead of the iframe's title: `social-embeds: the TikTok embed did not load` instead of `social-embeds: TikTok video player did not load`, and `social-embeds: the Telegram embed did not report its height` instead of `social-embeds: Telegram post did not report its height`.
- A Dailymotion embed without a Player ID reports `social-embeds: a Dailymotion embed needs a Player ID`, without the advice to pass `playerId`, which `<SocialEmbed>` and the element do not take.
- `GenericIframeEmbed` with code that is not an iframe reports `social-embeds: not a generic iframe embed`, the same message as for a rejected iframe.

Code that matches these messages needs updating; match on the `social-embeds:` prefix instead.

Breaking change in behaviour:

- A script embed (X, Instagram, Threads, Facebook, Pinterest) that fails for good, because its script did not load or the post did not render, now renders nothing. It used to leave a "View this post on {Platform}" link for a URL, or the embed code's fallback content, in the page. `onError` and the element's `error` event still fire; show a link or remove the host's wrapper there if you need to. A frame the platform has already drawn stays. A script embed's 15 s render timeout now counts only while it is on screen in a visible tab, so a post that has not rendered yet is not removed while the reader looks elsewhere.
