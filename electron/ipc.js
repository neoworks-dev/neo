import { ipcMain, BrowserWindow } from 'electron';
import { DAEMON_KEYS } from './config.js';

// Wires the renderer <-> main bridge. Request/response calls go through
// ipcMain.handle; live daemon/update events are pushed to every window.

export function registerIpc({ config, daemon, updater }) {
	const broadcast = (channel, payload) => {
		for (const win of BrowserWindow.getAllWindows()) {
			win.webContents.send(channel, payload);
		}
	};

	daemon.on('status', (snap) => broadcast('neo:daemon:status', snap));
	updater.on('progress', (p) => broadcast('neo:update:progress', p));

	// --- Daemon status + control ---
	ipcMain.handle('neo:daemon:snapshot', () => daemon.snapshot());
	ipcMain.handle('neo:daemon:logs', () => daemon.logs());
	ipcMain.handle('neo:daemon:start', () => daemon.start());
	ipcMain.handle('neo:daemon:stop', () => daemon.stop());
	ipcMain.handle('neo:daemon:restart', () => daemon.restart());

	// --- Config ---
	ipcMain.handle('neo:config:get', () => config.all());
	ipcMain.handle('neo:config:set', async (_event, patch) => {
		const before = config.all();
		const next = config.merge(patch);
		// Restart the daemon only when a key it actually consumes changed and it's running.
		const daemonChanged = DAEMON_KEYS.some((key) => before[key] !== next[key]);
		if (daemonChanged && daemon.state === 'running') {
			await daemon.restart();
		}
		return next;
	});

	// --- Updates ---
	ipcMain.handle('neo:update:check', () => updater.checkForUpdate());
	ipcMain.handle('neo:update:install', (_event, { asset, version }) =>
		updater.install(asset, version)
	);
	ipcMain.handle('neo:update:checkAndInstall', () => updater.checkAndInstall());

	// --- Window controls (frameless) ---
	ipcMain.handle('neo:win:minimize', (event) => {
		BrowserWindow.fromWebContents(event.sender)?.minimize();
	});
	ipcMain.handle('neo:win:toggleMaximize', (event) => {
		const win = BrowserWindow.fromWebContents(event.sender);
		if (!win) return false;
		if (win.isMaximized()) win.unmaximize();
		else win.maximize();
		return win.isMaximized();
	});
	ipcMain.handle('neo:win:close', (event) => {
		BrowserWindow.fromWebContents(event.sender)?.close();
	});
}
