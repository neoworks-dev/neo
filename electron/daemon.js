import { app } from 'electron';
import { spawn } from 'child_process';
import { EventEmitter } from 'events';
import fs from 'fs';
import path from 'path';

// DaemonSupervisor owns the neod process lifecycle: it locates the binary,
// starts it with config-derived env, health-checks it, restarts it on crash
// (with backoff), and stops it cleanly on quit. It emits a 'status' event with
// the current snapshot whenever anything changes so the renderer stays live.
//
// States: 'stopped' | 'starting' | 'running' | 'crashed' | 'missing'
//   missing  -> no binary installed yet (updater must fetch one)
//   crashed  -> exited non-zero; auto-restart is scheduled unless stopped by us

const HEALTH_TIMEOUT_MS = 15_000;
const HEALTH_INTERVAL_MS = 400;
const RESTART_BACKOFF_MS = 2_000;
const MAX_LOG_LINES = 500;

export class DaemonSupervisor extends EventEmitter {
	constructor(config) {
		super();
		this.config = config;
		this.child = null;
		this.state = 'stopped';
		this.lastError = '';
		this.logLines = [];
		this.stoppedByUser = false;
		this.restartTimer = null;

		this.binDir = path.join(app.getPath('userData'), 'bin');
		this.dataDir = path.join(app.getPath('userData'), 'neod-data');
		this.versionFile = path.join(this.binDir, 'version.json');
	}

	binaryName() {
		return process.platform === 'win32' ? 'neod.exe' : 'neod';
	}

	// Installed binary path (managed by the updater).
	installedBinary() {
		return path.join(this.binDir, this.binaryName());
	}

	// Resolve which binary to run. Explicit override wins, then a locally built
	// dev binary, then the updater-managed install. Returns null if none exist.
	resolveBinary() {
		const override = process.env.NEO_NEOD_BIN;
		if (override && fs.existsSync(override)) return override;

		const devBinary = path.join(app.getAppPath(), '..', 'neod', 'tmp', 'neod');
		if (fs.existsSync(devBinary)) return devBinary;

		const installed = this.installedBinary();
		if (fs.existsSync(installed)) return installed;

		return null;
	}

	installedVersion() {
		try {
			return JSON.parse(fs.readFileSync(this.versionFile, 'utf8')).version;
		} catch {
			return null;
		}
	}

	// Env passed to neod. Only non-empty values are set so the daemon keeps its
	// own sensible defaults for anything left blank.
	buildEnv() {
		const cfg = this.config.all();
		const env = { ...process.env };

		const set = (key, value) => {
			if (value !== undefined && value !== null && String(value) !== '') env[key] = String(value);
		};

		set('PORT', cfg.port);
		set('ANTHROPIC_API_KEY', cfg.anthropicApiKey);
		set('OLLAMA_URL', cfg.ollamaUrl);
		set('ISSUER_URL', cfg.issuerUrl);
		set('KEY_PATH', cfg.keyPath);
		set('NEOD_ALLOWED_ORIGIN', cfg.allowedOrigin);
		set('NEOD_DATA_DIR', this.dataDir);
		// 'prompt' is the daemon's default (unset); only 'deny' is an explicit value.
		if (cfg.approval === 'deny') env.NEOD_APPROVAL = 'deny';

		return env;
	}

	port() {
		return Number(this.config.get('port')) || 8087;
	}

	snapshot() {
		return {
			state: this.state,
			pid: this.child ? this.child.pid : null,
			port: this.port(),
			version: this.installedVersion(),
			binaryPath: this.resolveBinary(),
			dataDir: this.dataDir,
			lastError: this.lastError
		};
	}

	setState(state) {
		this.state = state;
		this.emit('status', this.snapshot());
	}

	appendLog(chunk) {
		const text = chunk.toString();
		for (const line of text.split(/\r?\n/)) {
			if (line.trim() === '') continue;
			this.logLines.push(line);
		}
		if (this.logLines.length > MAX_LOG_LINES) {
			this.logLines = this.logLines.slice(-MAX_LOG_LINES);
		}
	}

	logs() {
		return this.logLines.slice();
	}

	async start() {
		if (this.child) return this.snapshot();

		const binary = this.resolveBinary();
		if (!binary) {
			this.lastError = 'neod binary not installed';
			this.setState('missing');
			return this.snapshot();
		}

		fs.mkdirSync(this.binDir, { recursive: true });
		fs.mkdirSync(this.dataDir, { recursive: true });

		this.stoppedByUser = false;
		this.lastError = '';
		this.setState('starting');

		const child = spawn(binary, [], {
			cwd: this.binDir,
			env: this.buildEnv(),
			stdio: ['ignore', 'pipe', 'pipe']
		});
		this.child = child;

		child.stdout.on('data', (d) => this.appendLog(d));
		child.stderr.on('data', (d) => this.appendLog(d));

		child.on('exit', (code, signal) => {
			this.child = null;
			if (this.stoppedByUser) {
				this.setState('stopped');
				return;
			}
			this.lastError = `neod exited (code ${code ?? 'null'}, signal ${signal ?? 'none'})`;
			this.setState('crashed');
			this.scheduleRestart();
		});

		child.on('error', (err) => {
			this.child = null;
			this.lastError = err.message;
			this.setState('crashed');
		});

		this.waitForHealth();
		return this.snapshot();
	}

	async waitForHealth() {
		const deadline = Date.now() + HEALTH_TIMEOUT_MS;
		while (Date.now() < deadline) {
			if (!this.child) return; // exited while we waited
			if (await this.pingHealth()) {
				if (this.state !== 'running') this.setState('running');
				return;
			}
			await delay(HEALTH_INTERVAL_MS);
		}
		// Started but never reported healthy — surface it without killing the process.
		this.lastError = 'daemon did not become healthy within timeout';
		this.emit('status', this.snapshot());
	}

	async pingHealth() {
		try {
			const res = await fetch(`http://127.0.0.1:${this.port()}/health`, {
				signal: AbortSignal.timeout(2_000)
			});
			return res.ok;
		} catch {
			return false;
		}
	}

	scheduleRestart() {
		if (this.stoppedByUser) return;
		if (!this.config.get('autoStartDaemon')) return;
		if (this.restartTimer) return;
		this.restartTimer = setTimeout(() => {
			this.restartTimer = null;
			this.start();
		}, RESTART_BACKOFF_MS);
	}

	async stop() {
		this.stoppedByUser = true;
		if (this.restartTimer) {
			clearTimeout(this.restartTimer);
			this.restartTimer = null;
		}
		if (!this.child) {
			this.setState('stopped');
			return this.snapshot();
		}
		const child = this.child;
		child.kill('SIGTERM');
		// Escalate if it ignores SIGTERM.
		setTimeout(() => {
			if (this.child === child) child.kill('SIGKILL');
		}, 4_000);
		return this.snapshot();
	}

	async restart() {
		await this.stop();
		await delay(300);
		return this.start();
	}
}

function delay(ms) {
	return new Promise((resolve) => setTimeout(resolve, ms));
}
