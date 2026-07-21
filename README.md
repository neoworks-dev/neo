# Neo — NeoWorks desktop shell

Neo is the desktop control center for NeoWorks. Today it is the **settings menu
and supervisor for the `neod` local AI daemon**: it installs the daemon, keeps it
updated, starts/stops it, and exposes its configuration. It is designed to grow
into a desktop authenticator and an app store for other NeoWorks apps.

## Stack

- **SvelteKit** (adapter-static, SPA) rendered inside **Electron 42**
- **Electron main** supervises the daemon and owns updates — see `electron/`
- Shared **`@neoworks-dev/ui`** design system, Tailwind v4 + DaisyUI

## Layout

```
electron/
  main.js       # frameless window, app:// protocol, wiring
  preload.cjs   # exposes window.neo (the only renderer <-> main bridge)
  config.js     # persisted settings (userData/config.json)
  daemon.js     # DaemonSupervisor: spawn, health-check, auto-restart
  updater.js    # UpdateManager: fetch manifest, verify sha256, swap binary
  ipc.js        # ipcMain handlers + event forwarding
src/
  lib/
    neo.svelte.ts  # reactive facade over window.neo
    types.ts       # bridge types (also declares window.neo in app.d.ts)
  routes/
    +page.svelte           # Overview: daemon status + logs
    settings/              # Config form
    updates/               # Update manager
    authenticator/         # (stub) future desktop authenticator
    apps/                  # (stub) future app store
```

## Develop

```sh
bun install                 # from the repo root
cd apps/neo
bun run dev                 # terminal 1: SvelteKit dev server on :5173
bun run electron:dev        # terminal 2: electron shell, loads the dev server
```

The shell looks for a neod binary in this order:

1. `NEO_NEOD_BIN` (explicit override)
2. a locally built `apps/neod/tmp/neod` (produced by `air` / `go build`)
3. the updater-managed binary in `userData/bin/`

So during monorepo development it drives the neod you're already building next
door — no download needed.

## Updates

`updater.js` fetches a JSON manifest (`updateUrl` in settings), compares the
version to the installed one, downloads the platform asset, verifies its SHA-256,
and swaps it in around a daemon restart. Manifest shape:

```json
{
	"version": "0.2.0",
	"notes": "changelog…",
	"assets": {
		"linux-x64": { "url": "https://…/neod-linux-x64", "sha256": "…" },
		"darwin-arm64": { "url": "https://…/neod-darwin-arm64", "sha256": "…" },
		"win32-x64": { "url": "https://…/neod-win32-x64.exe", "sha256": "…" }
	}
}
```

## Build

```sh
bun run build            # SvelteKit -> build/
bun run electron:build   # + electron-builder -> AppImage/deb (Linux)
```
