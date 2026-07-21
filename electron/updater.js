import { EventEmitter } from 'events';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import os from 'os';

// UpdateManager keeps the installed neod binary current. It fetches a release
// manifest, compares versions, and (on request or automatically) downloads,
// verifies, and swaps in a new binary — stopping and restarting the daemon
// around the swap. Progress is emitted as 'progress' events.
//
// Manifest shape:
//   {
//     "version": "0.2.0",
//     "notes": "optional changelog string",
//     "assets": {
//       "linux-x64":    { "url": "https://.../neod-linux-x64",  "sha256": "<hex>" },
//       "darwin-arm64": { "url": "https://.../neod-darwin-arm64","sha256": "<hex>" },
//       "win32-x64":    { "url": "https://.../neod-win32-x64.exe","sha256": "<hex>" }
//     }
//   }

export class UpdateManager extends EventEmitter {
	constructor(config, daemon) {
		super();
		this.config = config;
		this.daemon = daemon;
		this.busy = false;
	}

	platformKey() {
		return `${process.platform}-${process.arch}`;
	}

	emitProgress(phase, detail = {}) {
		this.emit('progress', { phase, ...detail });
	}

	async fetchManifest() {
		const url = this.config.get('updateUrl');
		if (!url) throw new Error('no update URL configured');
		const res = await fetch(url, { signal: AbortSignal.timeout(15_000) });
		if (!res.ok) throw new Error(`manifest fetch failed: HTTP ${res.status}`);
		return res.json();
	}

	// Returns { current, latest, available, asset, notes }. `asset` is null when
	// the manifest has no build for this platform.
	async checkForUpdate() {
		const manifest = await this.fetchManifest();
		const current = this.daemon.installedVersion();
		const latest = manifest.version;
		const asset = manifest.assets ? manifest.assets[this.platformKey()] : null;

		return {
			current,
			latest,
			notes: manifest.notes || '',
			platform: this.platformKey(),
			asset: asset || null,
			available: Boolean(asset) && isNewer(latest, current)
		};
	}

	// Download the given asset, verify its sha256, and swap it in atomically
	// around a daemon restart. `version` is recorded for future comparisons.
	async install(asset, version) {
		if (this.busy) throw new Error('an update is already in progress');
		if (!asset || !asset.url) throw new Error('no asset to install');
		this.busy = true;

		try {
			this.emitProgress('downloading', { version });
			const tmpPath = path.join(os.tmpdir(), `neod-download-${version || 'latest'}`);
			await this.download(asset.url, tmpPath);

			this.emitProgress('verifying', { version });
			if (asset.sha256) {
				const actual = await sha256File(tmpPath);
				if (actual.toLowerCase() !== asset.sha256.toLowerCase()) {
					fs.rmSync(tmpPath, { force: true });
					throw new Error('checksum mismatch — refusing to install');
				}
			}

			this.emitProgress('installing', { version });
			await this.daemon.stop();

			const target = this.daemon.installedBinary();
			fs.mkdirSync(path.dirname(target), { recursive: true });
			fs.copyFileSync(tmpPath, target);
			fs.rmSync(tmpPath, { force: true });
			if (process.platform !== 'win32') fs.chmodSync(target, 0o755);

			fs.writeFileSync(
				this.daemon.versionFile,
				JSON.stringify({ version, installedAt: new Date().toISOString() }, null, 2)
			);

			this.emitProgress('restarting', { version });
			await this.daemon.start();

			this.emitProgress('done', { version });
			return { version, installed: true };
		} catch (err) {
			this.emitProgress('error', { message: err.message });
			throw err;
		} finally {
			this.busy = false;
		}
	}

	// Convenience: check, and install if an update is available.
	async checkAndInstall() {
		const info = await this.checkForUpdate();
		if (!info.available) return { ...info, installed: false };
		await this.install(info.asset, info.latest);
		return { ...info, installed: true };
	}

	async download(url, destPath) {
		const res = await fetch(url, { signal: AbortSignal.timeout(120_000) });
		if (!res.ok || !res.body) throw new Error(`download failed: HTTP ${res.status}`);

		const total = Number(res.headers.get('content-length')) || 0;
		let received = 0;

		const fileStream = fs.createWriteStream(destPath);
		const reader = res.body.getReader();

		try {
			for (;;) {
				const { done, value } = await reader.read();
				if (done) break;
				received += value.length;
				fileStream.write(Buffer.from(value));
				if (total > 0) {
					this.emitProgress('downloading', {
						received,
						total,
						ratio: received / total
					});
				}
			}
		} finally {
			fileStream.end();
			await new Promise((resolve) => fileStream.on('close', resolve));
		}
	}
}

// Semver-ish comparison: is `latest` strictly newer than `current`? A null/empty
// current (nothing installed) always counts as needing the update.
function isNewer(latest, current) {
	if (!current) return true;
	if (!latest) return false;
	const a = parseVersion(latest);
	const b = parseVersion(current);
	for (let i = 0; i < Math.max(a.length, b.length); i++) {
		const x = a[i] || 0;
		const y = b[i] || 0;
		if (x > y) return true;
		if (x < y) return false;
	}
	return false;
}

function parseVersion(v) {
	return String(v)
		.replace(/^v/, '')
		.split(/[.-]/)
		.map((part) => parseInt(part, 10))
		.filter((n) => !Number.isNaN(n));
}

function sha256File(filePath) {
	return new Promise((resolve, reject) => {
		const hash = crypto.createHash('sha256');
		const stream = fs.createReadStream(filePath);
		stream.on('data', (chunk) => hash.update(chunk));
		stream.on('end', () => resolve(hash.digest('hex')));
		stream.on('error', reject);
	});
}
