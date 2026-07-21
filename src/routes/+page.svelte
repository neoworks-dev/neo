<script lang="ts">
	import { neo } from '$lib/neo.svelte';
	import { Card, Button, StatusBadge, SectionHeader } from '@neoworks-dev/ui';
	import type { StatusTone } from '@neoworks-dev/ui';
	import type { DaemonState } from '$lib/types';
	import PlayIcon from 'phosphor-svelte/lib/Play';
	import StopIcon from 'phosphor-svelte/lib/Stop';
	import ArrowsClockwiseIcon from 'phosphor-svelte/lib/ArrowsClockwise';

	let logs = $state<string[]>([]);
	let busy = $state(false);

	const stateTone: Record<DaemonState, StatusTone> = {
		running: 'green',
		starting: 'amber',
		stopped: 'neutral',
		crashed: 'red',
		missing: 'red'
	};

	const snapshot = $derived(neo.daemon);

	async function run(action: () => Promise<void>) {
		busy = true;
		try {
			await action();
		} finally {
			busy = false;
		}
	}

	async function refreshLogs() {
		logs = await neo.logs();
	}
</script>

<div class="mx-auto flex max-w-3xl flex-col gap-6 p-8">
	<div>
		<h1 class="text-default text-xl font-semibold">Overview</h1>
		<p class="text-muted text-sm">The local AI daemon that powers NeoWorks apps.</p>
	</div>

	{#if !neo.available}
		<Card>
			<p class="text-muted text-sm">
				Not running inside the desktop shell. Launch Neo with <code
					class="bg-raised rounded px-1.5 py-0.5 font-mono text-xs">bun run electron:dev</code
				> to control the daemon.
			</p>
		</Card>
	{:else if snapshot}
		<Card padding="lg">
			<div class="flex items-start justify-between">
				<div class="flex flex-col gap-1">
					<span class="text-muted text-xs">Daemon status</span>
					<div class="flex items-center gap-2">
						<StatusBadge tone={stateTone[snapshot.state]}>{snapshot.state}</StatusBadge>
						{#if snapshot.version}
							<span class="text-faint font-mono text-xs">v{snapshot.version}</span>
						{/if}
					</div>
				</div>

				<div class="flex gap-2">
					{#if snapshot.state === 'running' || snapshot.state === 'starting'}
						<Button
							size="sm"
							icon={StopIcon}
							disabled={busy}
							onclick={() => run(() => neo.stopDaemon())}
						>
							Stop
						</Button>
						<Button
							size="sm"
							icon={ArrowsClockwiseIcon}
							disabled={busy}
							onclick={() => run(() => neo.restartDaemon())}
						>
							Restart
						</Button>
					{:else}
						<Button
							size="sm"
							variant="primary"
							icon={PlayIcon}
							disabled={busy}
							onclick={() => run(() => neo.startDaemon())}
						>
							Start
						</Button>
					{/if}
				</div>
			</div>

			<dl class="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
				<div class="flex flex-col">
					<dt class="text-faint text-xs">Port</dt>
					<dd class="text-default font-mono">{snapshot.port}</dd>
				</div>
				<div class="flex flex-col">
					<dt class="text-faint text-xs">PID</dt>
					<dd class="text-default font-mono">{snapshot.pid ?? '—'}</dd>
				</div>
				<div class="col-span-2 flex flex-col">
					<dt class="text-faint text-xs">Binary</dt>
					<dd class="text-muted truncate font-mono text-xs">
						{snapshot.binaryPath ?? 'not installed'}
					</dd>
				</div>
				<div class="col-span-2 flex flex-col">
					<dt class="text-faint text-xs">Data directory</dt>
					<dd class="text-muted truncate font-mono text-xs">{snapshot.dataDir}</dd>
				</div>
			</dl>

			{#if snapshot.lastError}
				<p class="bg-red-soft text-red mt-4 rounded-lg px-3 py-2 text-xs">{snapshot.lastError}</p>
			{/if}
		</Card>

		<div>
			<SectionHeader title="Logs">
				{#snippet action()}
					<button class="text-muted hover:text-default" onclick={refreshLogs}>Refresh</button>
				{/snippet}
			</SectionHeader>
			<Card padding="none">
				<pre
					class="text-muted max-h-64 overflow-auto p-4 font-mono text-xs leading-relaxed">{logs.length
						? logs.join('\n')
						: 'No log lines captured yet — press Refresh.'}</pre>
			</Card>
		</div>
	{/if}
</div>
