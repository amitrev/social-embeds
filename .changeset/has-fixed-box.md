---
'social-embeds': minor
---

`hasFixedBox(embed)` from `social-embeds/parser` says whether an embed renders in a box whose size is known before it loads. Such an embed loads lazily without moving the page, so a host that turned `lazy` off to avoid layout shift can turn it back on for those: `<SocialEmbed html={code} lazy={!embed || hasFixedBox(embed)} />`. It is `true` for players such as TikTok, YouTube and a Facebook video iframe, and `false` for posts that size themselves once loaded, such as X, Instagram and Facebook posts.
