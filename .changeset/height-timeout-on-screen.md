---
'social-embeds': patch
---

Telegram, Reddit, Bluesky, Tumblr, Truth Social, Imgur and Strava embeds no longer report `did not report its height` for a frame that is not on screen. Browsers do not paint such a frame, and Bluesky's and Tumblr's post their height only once painted, so a frame pushed below the fold by a taller embed above it, or in a tab the reader switched away from, timed out. The 15 s now count only while the frame is on screen in a visible tab, and start again when it leaves. Each of these components grows by about 0.17 KB gzipped, other iframe components by 0.05 KB.
