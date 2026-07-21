<script lang="ts">
	import { neo } from '$lib/neo.svelte';
	import { Card, Button, Checkbox, Select, SectionHeader } from '@neoworks-dev/ui';
	import type { NeoConfig } from '$lib/types';

	// Local editable copy. Seeded once from the live config, then owned by the form
	// until the user saves. Saving daemon-affecting keys restarts a running daemon.
	let form = $state<NeoConfig | null>(null);
	let saved = $state(false);
	let saving = $state(false);

	$effect(() => {
		if (neo.config && !form) {
			form = { ...neo.config };
		}
	});

	async function save() {
		if (!form) return;
		saving = true;
		try {
			await neo.saveConfig({ ...form });
			saved = true;
			setTimeout(() => (saved = false), 2000);
		} finally {
			saving = false;
		}
	}
</script>

<div class="mx-auto flex max-w-3xl flex-col gap-6 p-8">
	<div>
		<h1 class="text-default text-xl font-semibold">Settings</h1>
		<p class="text-muted text-sm">Configure the daemon and how it stays updated.</p>
	</div>

	{#if !neo.available}
		<Card>
			<p class="text-muted text-sm">Settings are editable only inside the desktop shell.</p>
		</Card>
	{:else if form}
		<section class="flex flex-col gap-3">
			<SectionHeader title="Cloud & local models" />
			<Card padding="lg">
				<div class="flex flex-col gap-4">
					<label class="flex flex-col gap-1.5">
						<span class="text-muted text-xs font-medium">Anthropic API key</span>
						<input
							type="password"
							placeholder="sk-ant-…"
							bind:value={form.anthropicApiKey}
							class="border-line bg-input text-default h-10 rounded-lg border px-3 font-mono text-sm"
						/>
						<span class="text-2xs text-faint"
							>Held by the daemon only. Never forwarded to apps.</span
						>
					</label>

					<label class="flex flex-col gap-1.5">
						<span class="text-muted text-xs font-medium">Ollama URL (local models)</span>
						<input
							type="text"
							bind:value={form.ollamaUrl}
							class="border-line bg-input text-default h-10 rounded-lg border px-3 font-mono text-sm"
						/>
					</label>
				</div>
			</Card>
		</section>

		<section class="flex flex-col gap-3">
			<SectionHeader title="Daemon" />
			<Card padding="lg">
				<div class="flex flex-col gap-4">
					<label class="flex flex-col gap-1.5">
						<span class="text-muted text-xs font-medium">Port</span>
						<input
							type="number"
							bind:value={form.port}
							class="border-line bg-input text-default h-10 w-32 rounded-lg border px-3 font-mono text-sm"
						/>
					</label>

					<div class="flex flex-col gap-1.5">
						<span class="text-muted text-xs font-medium">Dangerous-tool approval</span>
						<div class="w-64">
							<Select
								value={form.approval}
								onChange={(value) => form && (form.approval = value as 'prompt' | 'deny')}
								options={[
									{ value: 'prompt', label: 'Ask each time (native dialog)' },
									{ value: 'deny', label: 'Disable bash & file writes' }
								]}
							/>
						</div>
						<span class="text-2xs text-faint">
							Controls whether the agent may run sandboxed shell commands and write files.
						</span>
					</div>

					<label class="app-no-drag flex items-center gap-3">
						<Checkbox bind:checked={form.autoStartDaemon} />
						<span class="text-default text-sm">Start the daemon when Neo launches</span>
					</label>
				</div>
			</Card>
		</section>

		<section class="flex flex-col gap-3">
			<SectionHeader title="Updates" />
			<Card padding="lg">
				<div class="flex flex-col gap-4">
					<label class="flex items-center gap-3">
						<Checkbox bind:checked={form.autoUpdate} />
						<span class="text-default text-sm">Automatically install daemon updates</span>
					</label>
					<label class="flex flex-col gap-1.5">
						<span class="text-muted text-xs font-medium">Update manifest URL</span>
						<input
							type="text"
							bind:value={form.updateUrl}
							class="border-line bg-input text-default h-10 rounded-lg border px-3 font-mono text-sm"
						/>
					</label>
				</div>
			</Card>
		</section>

		<section class="flex flex-col gap-3">
			<SectionHeader title="Token verification (advanced)" />
			<Card padding="lg">
				<div class="flex flex-col gap-4">
					<label class="flex flex-col gap-1.5">
						<span class="text-muted text-xs font-medium">Issuer URL</span>
						<input
							type="text"
							placeholder="https://oauth.neoworks.dev"
							bind:value={form.issuerUrl}
							class="border-line bg-input text-default h-10 rounded-lg border px-3 font-mono text-sm"
						/>
					</label>
					<label class="flex flex-col gap-1.5">
						<span class="text-muted text-xs font-medium">Allowed browser origin</span>
						<input
							type="text"
							placeholder="https://oauth.neoworks.dev"
							bind:value={form.allowedOrigin}
							class="border-line bg-input text-default h-10 rounded-lg border px-3 font-mono text-sm"
						/>
					</label>
					<label class="flex flex-col gap-1.5">
						<span class="text-muted text-xs font-medium">Signing key path (dev)</span>
						<input
							type="text"
							placeholder="../api/keys/auth.pem"
							bind:value={form.keyPath}
							class="border-line bg-input text-default h-10 rounded-lg border px-3 font-mono text-sm"
						/>
					</label>
				</div>
			</Card>
		</section>

		<div class="flex items-center gap-3">
			<Button variant="primary" disabled={saving} onclick={save}>
				{saving ? 'Saving…' : 'Save changes'}
			</Button>
			{#if saved}
				<span class="text-green text-sm">Saved. Daemon restarted if it was running.</span>
			{/if}
		</div>
	{/if}
</div>
