---
'social-embeds': patch
---

Facebook posts and videos no longer move the page several times while they load. Until a post that sizes itself has rendered, its box now holds the reserved height, and the skeleton sits behind the platform's markup instead of below it. A Facebook post loaded from its URL used to go from 300 to 456, 878 and then 578 px; it now goes from 300 to 578 px once, as soon as Facebook reports its height. Facebook video embed code that gives the player's size holds the player's aspect ratio instead of 200 px. X, Instagram, Threads and Pinterest posts get the same box; a host `placeholder` still keeps its own height.
