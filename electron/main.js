import { app, BrowserWindow, shell, protocol, net } from 'electron';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
import fs from 'fs';

import { ConfigStore } from './config.js';
import { DaemonSupervisor } from './daemon.js';
import { UpdateManager } from './updater.js';
import { registerIpc } from './ipc.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BUILD_DIR = path.join(__dirname, '../build');
const DEV = process.env.NODE_ENV === 'development';

// Native Wayland where available, matching the other neoworks electron apps.
app.commandLine.appendSwitch('ozone-platform-hint', 'auto');

protocol.registerSchemesAsPrivileged([
	{
		scheme: 'app',
		privileges: { standard: true, secure: true, supportFetchAPI: true }
	}
]);

let mainWindow = null;
let config = null;
let daemon = null;
let updater = null;

function createWindow() {
	const win = new BrowserWindow({
		width: 1100,
		height: 760,
		minWidth: 720,
		minHeight: 520,
		frame: false,
		backgroundColor: '#0b0b0d',
		webPreferences: {
			nodeIntegration: false,
			contextIsolation: true,
			preload: path.join(__dirname, 'preload.cjs')
		}
	});
	mainWindow = win;

	win.on('closed', () => {
		if (mainWindow === win) mainWindow = null;
	});

	// External links open in the user's browser, never inside the shell.
	win.webContents.setWindowOpenHandler(({ url }) => {
		if (url.startsWith('http://') || url.startsWith('https://')) shell.openExternal(url);
		return { action: 'deny' };
	});

	if (DEV) {
		const devUrl = process.env.NEO_DEV_SERVER ?? 'http://localhost:5173';
		loadWithRetry(win, devUrl);
		win.webContents.openDevTools();
	} else {
		win.loadURL('app://neo/');
	}
}

function loadWithRetry(win, url, attempt = 0) {
	win.loadURL(url).catch(() => {
		if (attempt < 30) setTimeout(() => loadWithRetry(win, url, attempt + 1), 500);
	});
}

// Single-instance: a second launch just focuses the existing window.
if (!app.requestSingleInstanceLock()) {
	app.quit();
} else {
	app.on('second-instance', () => {
		if (mainWindow) {
			if (mainWindow.isMinimized()) mainWindow.restore();
			mainWindow.focus();
		}
	});

	app.whenReady().then(() => {
		config = new ConfigStore();
		daemon = new DaemonSupervisor(config);
		updater = new UpdateManager(config, daemon);
		registerIpc({ config, daemon, updater });

		protocol.handle('app', (request) => {
			const { pathname } = new URL(request.url);
			const filePath = path.join(BUILD_DIR, pathname);
			const resolved =
				fs.existsSync(filePath) && fs.statSync(filePath).isFile()
					? filePath
					: path.join(BUILD_DIR, 'index.html');
			return net.fetch(pathToFileURL(resolved).href);
		});

		createWindow();
		bootstrap();
	});
}

// Start the daemon and check for updates once the shell is up. Both are
// best-effort: failures surface in the UI, they never block launch.
async function bootstrap() {
	if (config.get('autoStartDaemon')) {
		daemon.start().catch(() => {});
	}
	if (config.get('autoUpdate')) {
		updater.checkAndInstall().catch(() => {});
	}
}

app.on('window-all-closed', () => {
	if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
	if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

// Stop the daemon cleanly before the shell exits.
app.on('before-quit', (event) => {
	if (daemon && daemon.state !== 'stopped' && !daemon.stoppedByUser) {
		event.preventDefault();
		daemon.stop().finally(() => app.exit(0));
	}
});
