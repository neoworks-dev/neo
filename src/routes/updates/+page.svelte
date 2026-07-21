<script lang="ts">
	import { neo } from '$lib/neo.svelte';
	import { Card, Button, StatusBadge, SectionHeader } from '@neoworks-dev/ui';
	import DownloadIcon from 'phosphor-svelte/lib/DownloadSimple';

	let checking = $state(false);
	let installing = $state(false);
	let error = $state('');

	const info = $derived(neo.update);
	const progress = $derived(neo.progress);

	async function check() {
		checking = true;
		error = '';
		try {
			await neo.checkUpdate();
		} catch (e) {
			error = e instanceof Error ? e.message : String(e);
		} finally {
			checking = false;
		}
	}

	async function install() {
		installing = true;
		error = '';
		try {
			await neo.installUpdate();
		} catch (e) {
			error = e instanceof Error ? e.message : String(e);
		} finally {
			installing = false;
		}
	}

	function percent(): number {
		if (!progress || progress.ratio === undefined) return 0;
		return Math.round(progress.ratio * 100);
	}
</script>

<div class="mx-auto flex max-w-3xl flex-col gap-6 p-8">
	<div>
		<h1 class="text-default text-xl font-semibold">Updates</h1>
		<p class="text-muted text-sm">Keep the neod daemon current.</p>
	</div>

	{#if !neo.available}
		<Card>
			<p class="text-muted text-sm">Updates are managed inside the desktop shell.</p>
		</Card>
	{:else}
		<Card padding="lg">
			<div class="flex items-center justify-between">
				<div class="flex flex-col gap-1">
					<span class="text-faint text-xs">Installed version</span>
					<span class="text-default font-mono text-lg">
						{neo.daemon?.version ? `v${neo.daemon.version}` : 'not installed'}
					</span>
				</div>
				<Button size="sm" disabled={checking} onclick={check}>
					{checking ? 'Checking…' : 'Check for updates'}
				</Button>
			</div>

			{#if info}
				<div class="border-line-faint mt-5 border-t pt-4">
					{#if info.available && info.asset}
						<div class="flex items-center justify-between">
							<div class="flex items-center gap-2">
								<StatusBadge tone="amber">Update available</StatusBadge>
								<span class="text-default font-mono text-sm">v{info.latest}</span>
							</div>
							<Button
								variant="primary"
								size="sm"
								icon={DownloadIcon}
								disabled={installing}
								onclick={install}
							>
								{installing ? 'Installing…' : 'Install'}
							</Button>
						</div>
						{#if info.notes}
							<p class="text-muted mt-3 text-sm">{info.notes}</p>
						{/if}
					{:else if !info.asset}
						<p class="text-muted text-sm">
							No build available for this platform ({info.platform}).
						</p>
					{:else}
						<div class="flex items-center gap-2">
							<StatusBadge tone="green">Up to date</StatusBadge>
							<span class="text-muted text-sm">Running the latest release.</span>
						</div>
					{/if}
				</div>
			{/if}

			{#if progress && installing}
				<div class="mt-4 flex flex-col gap-1.5">
					<div class="text-muted flex justify-between text-xs">
						<span>{progress.phase}</span>
						{#if progress.ratio !== undefined}<span>{percent()}%</span>{/if}
					</div>
					<div class="bg-raised h-1.5 overflow-hidden rounded-full">
						<div class="bg-action h-full transition-all" style="width: {percent()}%"></div>
					</div>
				</div>
			{/if}

			{#if error}
				<p class="bg-red-soft text-red mt-4 rounded-lg px-3 py-2 text-xs">{error}</p>
			{/if}
		</Card>

		<div>
			<SectionHeader title="Source" />
			<Card>
				<p class="text-muted text-sm">
					Updates are fetched from the manifest configured in
					<a href="/settings" class="text-action hover:underline">Settings</a>. During development,
					a locally built <code class="bg-raised rounded px-1 font-mono text-xs">apps/neod</code>
					binary is used automatically when present.
				</p>
			</Card>
		</div>
	{/if}
</div>
