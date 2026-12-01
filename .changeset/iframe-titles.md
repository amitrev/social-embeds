---
'social-embeds': minor
---

Instagram and Threads embeds now pass Lighthouse's and axe's `frame-title` audit: the iframe their script adds without a `title` gets `Instagram post` or `Threads post`, also when the script adds or replaces it later. A title the platform's script sets, such as X's `X Post`, is kept. New `iframeTitle` prop on every component sets or localises the iframe's title (`iframeTitle="Публикация в Instagram"`); `<SocialEmbed>` also takes a function of the platform id. `<social-embed>` takes it as the `iframe-title` attribute.
