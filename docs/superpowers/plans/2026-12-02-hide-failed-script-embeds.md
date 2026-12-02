# A failed script embed renders nothing: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** after its final failure, a script embed (X, Instagram, Threads, Facebook, Pinterest) leaves nothing in the page, in React and in `<social-embed>`.

**Architecture:** `ScriptEmbed` returns `null` once it has failed and ignores later render signals. `mountScript`'s `fail` runs its own `cleanup` (which removes the wrapper) before `onError`. The failure link and `src/core/post-link.ts` go.

**Tech Stack:** TypeScript, React 19, Vitest with jsdom, Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-02-hide-failed-script-embeds-design.md`

## Global Constraints

- Branch `release/1.0` (PR #65): this ships in 1.0.0.
- Iframe embeds do not change.
- `onError` and the element's `error` event still fire exactly once per failure, with unchanged messages.
- An embed that rendered (`onLoad` fired) never disappears.
- Commit messages: Conventional Commits, no AI attribution lines.
- Comments: rare, one-line gotchas only.

## Review Focus

- Facebook's late SDK parse callback after the final failure: nothing reappears and `onLoad` does not fire (React and element tests below).
- `<Activity>` hiding and showing a failed React embed: it stays empty and does not retry or report again.
- Embed code with fallback content (Instagram's "View this post on Instagram" blockquote): removed on failure, not kept.
- An element whose attributes change after a failure (`iframe-title`, `width`): `update` on the removed wrapper must not throw or re-attach it.
- A new `html` or `url` after a failure mounts a fresh embed as usual.

---

### Task 1: React renders nothing after the final failure

**Files:**

- Modify: `src/components/script-embed.tsx`
- Test: `test/components/script-embeds.test.tsx`

**Interfaces:**

- Consumes: nothing new.
- Produces: `ScriptEmbed` returns `null` once failed. `postUrl` and `postLinkText` are no longer imported here.

- [ ] **Step 1: Change the failure tests to expect nothing rendered**

In `test/components/script-embeds.test.tsx`:

- The retry test ending at line 175: replace the link assertion with `expect(container.innerHTML).toBe('')`.
- `'keeps the fallback content of embed code when the script fails'` becomes `'removes the fallback content of embed code when the script fails'`: `expect(onError).toHaveBeenCalledOnce()` and `expect(container.innerHTML).toBe('')`.
- `'replaces the %s placeholder with a link to the post'` becomes `'renders nothing for %s once the script fails'`: keep the placeholder-present check before `enter()`, then `expect(onError).toHaveBeenCalledOnce()` and `expect(container.innerHTML).toBe('')`. The `href` column of `cases` goes.
- New `'ignores a render signal after the final failure'`: a driver whose `render` keeps its `done` and returns a no-op `stop` (as Facebook's does); advance `RENDER_TIMEOUT_MS * RENDER_ATTEMPTS + RETRY_DELAY_MS * 3`; then call the kept `done` inside `act`; `expect(container.innerHTML).toBe('')`, `expect(onLoad).not.toHaveBeenCalled()`, `expect(onError).toHaveBeenCalledOnce()`.
- New `'stays empty when <Activity> hides and shows a failed embed'`: load rejects, `enter()`, rerender with `mode="hidden"` then `"visible"`; `expect(container.textContent).toBe('')` and `expect(onError).toHaveBeenCalledOnce()` and `load` called once.

- [ ] **Step 2: Run and watch them fail**

Run: `pnpm vitest run test/components/script-embeds.test.tsx`
Expected: the changed and new tests FAIL (link or fallback text still present, late `onLoad` fires).

- [ ] **Step 3: Implement in `src/components/script-embed.tsx`**

`failure` state becomes `const [failed, setFailed] = useState(false)`. `fail` sets `done.current = true`, then `setFailed(true)`, then calls `onError`. After the hooks, `if (failed) return null;`. Drop `postUrl`, `href`, the link branch and the `post-link` import; the placeholder line becomes `!hasFallback && !rendered && (placeholder ?? <Skeleton minHeight={minHeight} />)`.

- [ ] **Step 4: Run the file and the type check**

Run: `pnpm vitest run test/components && pnpm typecheck`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/script-embed.tsx test/components/script-embeds.test.tsx
git commit -m "feat!: a failed script embed renders nothing in React"
```

### Task 2: The element removes a failed embed; docs

**Files:**

- Modify: `src/element/mount-script.ts`
- Delete: `src/core/post-link.ts`
- Test: `test/element/mount-script.test.ts`, `test/element/social-embed-element.test.ts`, `test/element/parity.test.tsx`
- Docs: `README.md:358`, `docs/decisions.md` (new D124 under "1.0.0", after D123), `.changeset/one-point-zero.md`

**Interfaces:**

- Consumes: Task 1's React behaviour, for the parity test.
- Produces: `mountScript`'s `fail(error)` calls `cleanup()` then `onError(error)`; `update` after that is a no-op on a detached wrapper.

- [ ] **Step 1: Change the element tests**

- `mount-script.test.ts` line ~280 (load rejects, fallback markup): `expect(onError).toHaveBeenCalledTimes(1)`, `expect(wrapper.isConnected).toBe(false)`, `expect(host.childNodes).toHaveLength(0)`.
- `'drops the link when a render signal arrives after the final failure'` becomes `'ignores a render signal after the final failure'`: after the timeouts `expect(host.textContent).toBe('')`; after `late?.()` still `''` and `expect(onLoad).not.toHaveBeenCalled()`.
- New in `mount-script.test.ts`: `'keeps a failed embed removed when update runs'`: after the failure, `update({ width: 300 }, true, 'Post')` does not throw and `expect(wrapper.isConnected).toBe(false)`.
- `social-embed-element.test.ts`: `'replaces the skeleton with a link…'` becomes `'renders nothing when the platform script fails'`: one `error` with message `blocked`, `expect(element.querySelector('[slot="embed"]')).toBeNull()`, `expect(element.querySelector('a')).toBeNull()`. `'keeps the fallback content…'` becomes `'removes the fallback content of embed code when the platform script fails'`: `expect(outputs(element)).toHaveLength(0)`.
- `parity.test.tsx`: `seen.failed` becomes a number. In `'fails the same for %s'`, skip a case when `react.kind === 'iframe'`; otherwise `expect(react).toMatchObject({ kind: 'error', container: null, iframe: null, placeholder: 'none', error: 'blocked' })` and count it. The coverage test expects `seen.failed` to be `23`.

- [ ] **Step 2: Run and watch them fail**

Run: `pnpm vitest run test/element`
Expected: the changed tests FAIL; parity fails on the React/element mismatch.

- [ ] **Step 3: Implement in `src/element/mount-script.ts`**

`fail(error)` becomes `cleanup(); onError(error);` (move `cleanup` above `fail` or hoist it as a function). Drop `href`, the link and the `post-link` import. Delete `src/core/post-link.ts`.

- [ ] **Step 4: Run all checks**

Run: `pnpm test && pnpm typecheck && pnpm lint && pnpm format:check && pnpm build && pnpm check:element`
Expected: all PASS; `grep -rn "post-link\|postLinkText" src test` prints nothing.

- [ ] **Step 5: Docs**

- `README.md:358`: a script embed that fails for good (its script did not load, or the post did not render after three attempts) is removed: nothing stays in the page, neither embed code's fallback content nor a link; `onError` (the element's `error` event) is the place to show something instead or to drop the host's own wrapper. Keep the sentence on a host `<script>` tag.
- `docs/decisions.md` D124 "A failed script embed renders nothing", under "1.0.0": the woman.bg case (Instagram's `embed.js` 302 to `/accounts/login/`, `is_from_rle`, fallback text left in the article), the rule, that it replaces D106's link and kept fallback content, that late signals are now ignored, that iframe embeds keep D91 and why, and that `post-link.ts` is gone.
- `.changeset/one-point-zero.md`: a breaking change outside error messages, so add a short section: a script embed that fails for good now renders nothing instead of a "View this post on {Platform}" link or the embed code's fallback content; use `onError` to show something.

- [ ] **Step 6: Commit**

```bash
git add -A src test README.md docs/decisions.md .changeset/one-point-zero.md docs/superpowers
git commit -m "feat!: a failed script embed renders nothing in <social-embed>"
```

### Task 3: Live check

- [ ] **Step 1:** Build the playground against the branch and open a page with an Instagram embed code sample. Block `https://www.instagram.com/embed.js` in the browser (request blocking or DevTools), reload, and confirm the fallback text shows, then disappears once `onError` fires (about 3 to 4 s), with nothing left in the article flow.
- [ ] **Step 2:** Unblock and reload: the post renders as before.
