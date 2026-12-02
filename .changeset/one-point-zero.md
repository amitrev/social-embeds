---
'social-embeds': major
---

1.0.0: the API is stable. The README's new Compatibility section says what a major release protects: the exports, components, props, the element's attributes, properties and events, and the shapes of `ParsedEmbed` and `ParsedIframe`. Error messages keep their `social-embeds:` prefix, but their wording can change in a minor release.

Breaking changes, all in error messages:

- Iframe embeds that time out name the platform instead of the iframe's title: `social-embeds: the TikTok embed did not load` instead of `social-embeds: TikTok video player did not load`, and `social-embeds: the Telegram embed did not report its height` instead of `social-embeds: Telegram post did not report its height`.
- A Dailymotion embed without a Player ID reports `social-embeds: a Dailymotion embed needs a Player ID`, without the advice to pass `playerId`, which `<SocialEmbed>` and the element do not take.
- `GenericIframeEmbed` with code that is not an iframe reports `social-embeds: not a generic iframe embed`, the same message as for a rejected iframe.

Code that matches these messages needs updating; match on the `social-embeds:` prefix instead.
