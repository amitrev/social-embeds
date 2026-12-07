---
'social-embeds': minor
---

Posts that size themselves can load lazily without moving the page. Embed code's fallback content now sits in a box with the platform's skeleton height (Instagram 680 px, X 250, Facebook post 300, …) until the post renders, so the post grows only past that height. `placeholderHeight` sets that height, and `rootMargin` sets how near the viewport a lazy embed starts loading, so a post can finish below the viewport: `<SocialEmbed html={code} rootMargin="1000px 0px" />`. The element takes `placeholder-height` and `root-margin`.
