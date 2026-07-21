// Shared shapes for the renderer <-> main bridge (window.neo). These mirror the
// snapshots and payloads produced by electron/daemon.js and electron/updater.js.

export type DaemonState = 'stopped' | 'starting' | 'running' | 'crashed' | 'missing';

export interface DaemonSnapshot {
	state: DaemonState;
	pid: number | null;
	port: number;
	version: string | null;
	binaryPath: string | null;
	dataDir: string;
	lastError: string;
}

export interface NeoConfig {
	port: number;
	anthropicApiKey: string;
	ollamaUrl: string;
	approval: 'prompt' | 'deny';
	issuerUrl: string;
	allowedOrigin: string;
	keyPath: string;
	autoStartDaemon: boolean;
	autoUpdate: boolean;
	updateUrl: string;
}

export interface UpdateAsset {
	url: string;
	sha256?: string;
}

export interface UpdateInfo {
	current: string | null;
	latest: string | null;
	notes: string;
	platform: string;
	asset: UpdateAsset | null;
	available: boolean;
}

export type UpdatePhase =
	'downloading' | 'verifying' | 'installing' | 'restarting' | 'done' | 'error';

export interface UpdateProgress {
	phase: UpdatePhase;
	version?: string;
	received?: number;
	total?: number;
	ratio?: number;
	message?: string;
}

export interface NeoBridge {
	daemon: {
		snapshot(): Promise<DaemonSnapshot>;
		logs(): Promise<string[]>;
		start(): Promise<DaemonSnapshot>;
		stop(): Promise<DaemonSnapshot>;
		restart(): Promise<DaemonSnapshot>;
		onStatus(callback: (snapshot: DaemonSnapshot) => void): () => void;
	};
	config: {
		get(): Promise<NeoConfig>;
		set(patch: Partial<NeoConfig>): Promise<NeoConfig>;
	};
	update: {
		check(): Promise<UpdateInfo>;
		install(asset: UpdateAsset, version: string): Promise<{ version: string; installed: boolean }>;
		checkAndInstall(): Promise<UpdateInfo & { installed: boolean }>;
		onProgress(callback: (progress: UpdateProgress) => void): () => void;
	};
	window: {
		minimize(): Promise<void>;
		toggleMaximize(): Promise<boolean>;
		close(): Promise<void>;
	};
	system: {
		platform: string;
		arch: string;
	};
}
