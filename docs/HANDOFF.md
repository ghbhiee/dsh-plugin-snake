# Handoff — dsh-plugin-snake

Continuation brief for a fresh session working on this repo. Read this, then
`~/dsh/OPS-dsh.md` (install / service restart / dsh upgrade runbook) and, for
the plugin-system pitfalls the siblings hit, `~/dsh/PLAN-dsh-plugins.md` (local
machine only, NOT in git). Public repo: keep secrets out.


## Working agreement — git is the source of truth

This repo is edited from more than one place: a parked continuation session for
this repo, and whichever session the user happens to be in. That drifted once —
the same repo had uncommitted work in one place while another session was
building on top of it — so:

**Commit and push as soon as a change is finished. Do not leave finished work
sitting uncommitted, and never assume the working tree is what git has.**

Before starting anything: `git pull` (or at minimum `git status && git log --oneline -3`).
Whatever is on `main` is what everyone else — and every `github:` install —
sees. `lib/` is committed here (it *is* the source — there is no build), so a git
install serves whatever is on `main`.

## What this is

A Snake game panel for the DeepSeek Harness web UI: a floating 🐍 button in the
frame overlay opens a self-contained game (arrow keys / WASD, Space to pause,
touch swipe; high score in `localStorage`). Written on server 15 and published
here so it installs like its siblings — `dsh-plugin-workbench`,
`dsh-plugin-mobile-shell`, `dsh-plugin-cli-session`.

## Shape — deliberately the simplest possible plugin

**No build, no dependencies, no tests.** `lib/*.js` is hand-written source, not
output: `lib/index.js` is ESM (Node), `lib/client.js` is hand-rolled CJS already
wrapped in the loader envelope. That is why it has no `src/`, no tsdown, and no
lockfile — and why the browser half uses `React.createElement(...)` rather than
JSX. `npm run check` is a `node --check` syntax pass on both entries.

If it ever grows enough to want TS/JSX, copy a sibling's `scripts/tsdown-preset.ts`
+ tsconfig and add a real build — at which point `lib/` becomes output and the
"edit lib directly" rule below inverts.

## The contract it has to keep

- **Host half: named exports only** (`name` / `inject` / `apply`), never
  `export default` — the loader unwraps `exports.default ?? exports`, so a
  default export silently drops the namespace (including `inject`).
- **Browser half**: wrapped in `window.__ModuleLoader__.load({ id, factory })`
  with **`id` exactly equal to the package name**, CJS inside, and `require()`
  limited to the shared externals (it only needs `react` — bundling a second
  React would break hooks).
- **`package.json` pairing**: `dsh.client` and `exports["./client"]` must both
  exist. dsh reads the literal subpath `"./client"`; declaring `dsh.client`
  without it throws `declares dsh.client but exports no "./client" bundle`.
- **`cordis.patch.yml`** contributes the single host row; without it the package
  is never imported and the browser half is never discovered.
- Styling should prefer `--dsw-alias-*` theme tokens (it already does, with
  hard-coded fallbacks) so it tracks light/dark.

## Things already verified (don't re-litigate)

- **The floating button does not need `pointer-events: auto`.** The overlay
  layer is `pointer-events: none`, but ui-layout also ships
  `.overlayLayer > * { pointer-events: auto }` — the button is a direct child
  (the component returns a Fragment), so it is clickable as-is.
- Sharing the `shell.overlay` seat with `dsh-plugin-workbench` is fine: it is a
  *list* seat, and the ids differ (`snake` vs `workbench`).

## Edit / verify loop

```sh
npm run check                       # syntax only
# deploy: it is installed link: on server 15 from /root/ds/dsh-plugin-snake,
# or from GitHub — either way plugins are assembled at boot:
systemctl restart dsh-web           # server 15
curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:3080/plugins/dsh-plugin-snake/client.js
```

Then load the UI and click the 🐍 button. A client-half failure does **not**
appear in the service journal — the process stays healthy and the browser shows
"Failed to load plugins" instead, so check the page/console, not systemd.

Because `lib/` is the source and is committed, a `github:` install serves
whatever is on `main` — no build step to forget, but also no CI catching a typo
beyond `node --check`.
