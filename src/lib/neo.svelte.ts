import type { DaemonSnapshot, NeoConfig, UpdateInfo, UpdateProgress, NeoBridge } from '$lib/types';

// Reactive facade over window.neo. A single shared instance holds the live
// daemon status, config, and update state so any route can read them. When the
// bridge is absent (plain browser dev) `available` stays false and the UI shows
// a "not running in the desktop shell" notice instead of erroring.

class NeoClient {
	available = $state(false);
	daemon = $state<DaemonSnapshot | null>(null);
	config = $state<NeoConfig | null>(null);
	update = $state<UpdateInfo | null>(null);
	progress = $state<UpdateProgress | null>(null);

	#bridge: NeoBridge | undefined;
	#unsubscribes: Array<() => void> = [];

	// Wire up live subscriptions and load the initial snapshot. Safe to call
	// multiple times; only the first initializes.
	async init() {
		if (this.#bridge) return;
		const bridge = typeof window !== 'undefined' ? window.neo : undefined;
		if (!bridge) return;

		this.#bridge = bridge;
		this.available = true;

		this.#unsubscribes.push(
			bridge.daemon.onStatus((snapshot) => {
				this.daemon = snapshot;
			})
		);
		this.#unsubscribes.push(
			bridge.update.onProgress((progress) => {
				this.progress = progress;
			})
		);

		const [snapshot, config] = await Promise.all([bridge.daemon.snapshot(), bridge.config.get()]);
		this.daemon = snapshot;
		this.config = config;
	}

	dispose() {
		for (const off of this.#unsubscribes) off();
		this.#unsubscribes = [];
	}

	async startDaemon() {
		this.daemon = (await this.#bridge?.daemon.start()) ?? this.daemon;
	}

	async stopDaemon() {
		this.daemon = (await this.#bridge?.daemon.stop()) ?? this.daemon;
	}

	async restartDaemon() {
		this.daemon = (await this.#bridge?.daemon.restart()) ?? this.daemon;
	}

	async saveConfig(patch: Partial<NeoConfig>) {
		if (!this.#bridge) return;
		this.config = await this.#bridge.config.set(patch);
	}

	async checkUpdate() {
		if (!this.#bridge) return null;
		this.update = await this.#bridge.update.check();
		return this.update;
	}

	async installUpdate() {
		if (!this.#bridge || !this.update || !this.update.asset || !this.update.latest) return;
		this.progress = null;
		await this.#bridge.update.install(this.update.asset, this.update.latest);
		this.update = await this.#bridge.update.check();
	}

	async logs() {
		return (await this.#bridge?.daemon.logs()) ?? [];
	}
}

export const neo = new NeoClient();
