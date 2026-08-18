// Host half of dsh-plugin-snake.
//
// The snake game is purely a browser-side surface — no server routes, no
// configuration — so the host half is an empty cordis plugin. It exists only so
// the bundle row resolves and the loader can discover this package's
// `dsh.client` browser half (lib/client.js).

/** Cordis plugin name. */
export const name = "snake";

/** Services the host half needs. */
export const inject = [];

/** No-op host half. */
export function apply(ctx) {}
