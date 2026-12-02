# A failed script embed renders nothing

## Intent

On woman.bg, Instagram answered `embed.js` with a 302 to `/accounts/login/` for one browser session. The script never ran, and the article showed the embed code's fallback text ("View this post on Instagram" …) as a broken block in its body. The maintainer wants an embed that is known to have failed to leave nothing behind, so an article never shows a half-built post.

## Goals

- When a script embed (X, Instagram, Threads, Facebook, Pinterest) fails for good, the package renders nothing for it, in `<SocialEmbed>`, the platform components and `<social-embed>`.
- This is the default in 1.0.0, with no option to turn it off.

## Non-goals

- Iframe embeds keep today's behaviour. A frame that times out may still show the post (Bluesky and Tumblr report their height late, D120), so their failure is not certain.
- The fallback content still shows from first paint until the script upgrades it or fails (D34). Hiding it from the start is a separate change.
- The host's own wrapper around the embed is the host's: it can drop it from `onError` or the element's `error` event.

## Anti-goals

- An embed that rendered must never disappear.
- `onError` and the `error` event must still fire once, with the same messages.

## Approaches

1. **Remove it on failure, no new API (chosen).** After the last attempt fails, `ScriptEmbed` returns `null` and `mountScript` removes its wrapper. The "View this post on {Platform}" link and the kept fallback content both go. `onError` is the hook for a host that wants its own link. It deletes code.
2. Remove by default, with a `fallback?: ReactNode` prop and an element slot to show something instead. More API for a need no consumer has, and `onError` covers it.
3. Hide with `hidden` and keep the DOM. The wrapper and its host classes stay, and a later `instgrm.Embeds.process()` could upgrade the post out of sight.

## Design

- **React (`src/components/script-embed.tsx`):** once `fail` runs, the component renders `null` instead of the wrapper. The container and whatever the script left in it go with it.
- **Element (`src/element/mount-script.ts`):** `fail` removes the wrapper from the host; `cleanup` still works after that.
- **Failure means:** `driver.load()` rejected, or all `RENDER_ATTEMPTS` failed, or a `FinalError`. A render signal after that is ignored. Until now (D106) a late signal removed the link and called `onLoad`; once the container is gone there is nothing left to show. In practice only Facebook's driver, whose `stop` cannot cancel the SDK's parse callback, could signal that late.
- **Render timeouts count only on screen** (added after the live check): each attempt's 15 s run only while the container is on screen in a visible page, and start again after leaving either, as D120 does for frames sized by messages. Otherwise an X post that a reader scrolled past, or left in a background tab, timed out unpainted and was removed. Script loading is not gated.
- **Removed:** `src/core/post-link.ts` (`postUrl`, `postLinkText`): the failure link was its only use.
- **Docs:** README's paragraph on failure (line 358) and the Instagram note on fallback text, a new decision D124 under 1.0.0, and a line in `.changeset/one-point-zero.md`.
- **Tests:** the existing tests that expect the link (`test/components/script-embeds.test.tsx`, `test/element/mount-script.test.ts`, `test/element/social-embed-element.test.ts`, the 23 failure cases of `test/element/parity.test.tsx`) change to expect nothing rendered, for URL input and for embed code with fallback content, after a load failure and after a render timeout; `onError` still fires once.

## Left to the builder

- The exact wording of D124 and the changeset line.
