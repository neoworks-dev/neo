<script lang="ts">
	import { Card } from '@neoworks-dev/ui';
	import StorefrontIcon from 'phosphor-svelte/lib/Storefront';
</script>

<div class="mx-auto flex max-w-3xl flex-col gap-6 p-8">
	<div>
		<h1 class="text-default text-xl font-semibold">Apps</h1>
		<p class="text-muted text-sm">Discover and install NeoWorks apps.</p>
	</div>

	<Card padding="lg">
		<div class="flex flex-col items-center gap-3 py-8 text-center">
			<div class="bg-raised text-muted flex h-12 w-12 items-center justify-center rounded-xl">
				<StorefrontIcon size={26} />
			</div>
			<p class="text-default text-sm font-medium">App store coming soon</p>
			<p class="text-faint max-w-sm text-xs">
				Browse NeoWorks apps — Muse, Chat, Calendar, and more — and install them straight from Neo.
				They'll share the daemon and your signed-in session automatically.
			</p>
		</div>
	</Card>
</div>
