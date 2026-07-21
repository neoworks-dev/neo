const { contextBridge, ipcRenderer } = require('electron');

// The single API surface the renderer sees. Everything is funneled through the
// context bridge; the renderer never touches Node or ipcRenderer directly.
contextBridge.exposeInMainWorld('neo', {
	daemon: {
		snapshot() {
			return ipcRenderer.invoke('neo:daemon:snapshot');
		},
		logs() {
			return ipcRenderer.invoke('neo:daemon:logs');
		},
		start() {
			return ipcRenderer.invoke('neo:daemon:start');
		},
		stop() {
			return ipcRenderer.invoke('neo:daemon:stop');
		},
		restart() {
			return ipcRenderer.invoke('neo:daemon:restart');
		},
		// Live status pushes. Returns an unsubscribe function.
		onStatus(callback) {
			const listener = (_event, snapshot) => callback(snapshot);
			ipcRenderer.on('neo:daemon:status', listener);
			return () => ipcRenderer.removeListener('neo:daemon:status', listener);
		}
	},

	config: {
		get() {
			return ipcRenderer.invoke('neo:config:get');
		},
		set(patch) {
			return ipcRenderer.invoke('neo:config:set', patch);
		}
	},

	update: {
		check() {
			return ipcRenderer.invoke('neo:update:check');
		},
		install(asset, version) {
			return ipcRenderer.invoke('neo:update:install', { asset, version });
		},
		checkAndInstall() {
			return ipcRenderer.invoke('neo:update:checkAndInstall');
		},
		onProgress(callback) {
			const listener = (_event, progress) => callback(progress);
			ipcRenderer.on('neo:update:progress', listener);
			return () => ipcRenderer.removeListener('neo:update:progress', listener);
		}
	},

	window: {
		minimize() {
			return ipcRenderer.invoke('neo:win:minimize');
		},
		toggleMaximize() {
			return ipcRenderer.invoke('neo:win:toggleMaximize');
		},
		close() {
			return ipcRenderer.invoke('neo:win:close');
		}
	},

	system: {
		platform: process.platform,
		arch: process.arch
	}
});
