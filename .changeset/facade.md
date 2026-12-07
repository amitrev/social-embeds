---
'social-embeds': minor
---

`facade` puts a play button in place of a player, which loads and plays only when it is tapped: `<SocialEmbed html={code} facade />`, or `<social-embed facade>`. It works for YouTube, TikTok, Facebook video iframes, Vimeo, Twitch, Kick and Streamable; other embeds ignore it. Nothing of the platform loads before the tap, and the button has the player's size, so the page does not move. YouTube shows the video's poster; for the other players, pass `poster` with an image URL, or the button shows the platform's name.
