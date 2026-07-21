import { app } from 'electron';
import fs from 'fs';
import path from 'path';

// Persistent settings for the desktop shell and the neod daemon it supervises.
// Stored as plain JSON in the OS-standard userData directory. The daemon reads
// these as environment variables on every (re)start — see daemon.js#buildEnv.

const DEFAULTS = {
	// Daemon
	port: 8087,
	anthropicApiKey: '',
	ollamaUrl: 'http://127.0.0.1:11434/v1',
	// 'prompt' raises a native dialog per dangerous tool call; 'deny' hard-disables them.
	approval: 'prompt',
	issuerUrl: '',
	allowedOrigin: '',
	keyPath: '',

	// Shell
	autoStartDaemon: true,
	autoUpdate: true,
	// Where release manifests + binaries are fetched from. Overridable so a dev
	// can point at a staging server or a file:// manifest.
	updateUrl: 'https://downloads.neoworks.dev/neod/manifest.json'
};

export class ConfigStore {
	constructor() {
		this.filePath = path.join(app.getPath('userData'), 'config.json');
		this.values = this.load();
	}

	load() {
		try {
			const raw = fs.readFileSync(this.filePath, 'utf8');
			return { ...DEFAULTS, ...JSON.parse(raw) };
		} catch {
			// Missing or corrupt file: fall back to defaults, don't crash the shell.
			return { ...DEFAULTS };
		}
	}

	all() {
		return { ...this.values };
	}

	get(key) {
		return this.values[key];
	}

	// Merge a partial patch, persist, return the full config.
	merge(patch) {
		this.values = { ...this.values, ...patch };
		this.save();
		return this.all();
	}

	save() {
		fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
		fs.writeFileSync(this.filePath, JSON.stringify(this.values, null, 2));
	}
}

// The env keys the daemon actually consumes. Used to decide whether a config
// change requires restarting the daemon.
export const DAEMON_KEYS = [
	'port',
	'anthropicApiKey',
	'ollamaUrl',
	'approval',
	'issuerUrl',
	'allowedOrigin',
	'keyPath'
];
