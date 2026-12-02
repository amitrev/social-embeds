---
'social-embeds': patch
---

A Threads post that appears twice on a page now renders both times. Threads' script removes the blockquote with a given id each time a rendered post reports its height, and both copies shared one id, so with lazy loading the second copy was removed before it came near and reported `the Threads embed did not render`. Each Threads embed now gets its own id when it renders.
