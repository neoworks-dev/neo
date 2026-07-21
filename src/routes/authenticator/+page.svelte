<script lang="ts">
	import { Card } from '@neoworks-dev/ui';
	import ShieldIcon from 'phosphor-svelte/lib/ShieldCheck';
</script>

<div class="mx-auto flex max-w-3xl flex-col gap-6 p-8">
	<div>
		<h1 class="text-default text-xl font-semibold">Authenticator</h1>
		<p class="text-muted text-sm">Sign in to NeoWorks and approve requests from this device.</p>
	</div>

	<Card padding="lg">
		<div class="flex flex-col items-center gap-3 py-8 text-center">
			<div class="bg-raised text-muted flex h-12 w-12 items-center justify-center rounded-xl">
				<ShieldIcon size={26} />
			</div>
			<p class="text-default text-sm font-medium">Desktop authenticator coming soon</p>
			<p class="text-faint max-w-sm text-xs">
				A desktop counterpart to the NeoWorks Authenticator: hold your account session here and
				approve daemon tool prompts and app sign-ins without a phone.
			</p>
		</div>
	</Card>
</div>
