---
'social-embeds': patch
---

An Instagram post that Instagram will not embed is now removed when it fails, like any other post that fails. Instagram's `embed.js` leaves a 0 px iframe with a 1 px border for such a post and keeps its link text visible; the package counted that 2 px border as a drawn frame and kept the link text in the article. A frame now counts as drawn only when it has a height inside its border.
