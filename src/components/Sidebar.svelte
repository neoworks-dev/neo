<script lang="ts">
	import { page } from '$app/state';
	import { neo } from '$lib/neo.svelte';
	import GaugeIcon from 'phosphor-svelte/lib/Gauge';
	import GearIcon from 'phosphor-svelte/lib/GearSix';
	import DownloadIcon from 'phosphor-svelte/lib/DownloadSimple';
	import ShieldIcon from 'phosphor-svelte/lib/ShieldCheck';
	import StorefrontIcon from 'phosphor-svelte/lib/Storefront';
	import type { IconComponent } from '@neoworks-dev/ui';
	import type { DaemonState } from '$lib/types';

	type Item = { label: string; href: string; icon: IconComponent };

	const items: Item[] = [
		{ label: 'Overview', href: '/', icon: GaugeIcon },
		{ label: 'Settings', href: '/settings', icon: GearIcon },
		{ label: 'Updates', href: '/updates', icon: DownloadIcon },
		{ label: 'Authenticator', href: '/authenticator', icon: ShieldIcon },
		{ label: 'Apps', href: '/apps', icon: StorefrontIcon }
	];

	function isActive(href: string): boolean {
		const path = page.url.pathname;
		if (href === '/') return path === '/';
		return path === href || path.startsWith(href + '/');
	}

	const dotColor: Record<DaemonState, string> = {
		running: 'bg-green',
		starting: 'bg-amber',
		stopped: 'bg-faint',
		crashed: 'bg-red',
		missing: 'bg-red'
	};

	const state = $derived(neo.daemon?.state ?? 'stopped');
</script>

<aside class="border-line-faint bg-surface flex w-52 shrink-0 flex-col border-r">
	<div class="flex items-center gap-2 px-4 py-4">
		<div class="bg-action text-action-fg flex h-8 w-8 items-center justify-center rounded-lg">
			<span class="text-sm font-bold">N</span>
		</div>
		<span class="text-default text-sm font-semibold">Neo</span>
	</div>

	<nav class="flex flex-1 flex-col gap-0.5 px-2">
		{#each items as item (item.href)}
			{@const active = isActive(item.href)}
			<a
				href={item.href}
				class="duration-fast flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition {active
					? 'bg-raised text-default'
					: 'text-muted hover:bg-hover hover:text-default'}"
			>
				<item.icon size={18} weight={active ? 'fill' : 'regular'} />
				<span class="font-medium">{item.label}</span>
			</a>
		{/each}
	</nav>

	<a
		href="/"
		class="text-muted hover:bg-hover m-2 flex items-center gap-2 rounded-lg px-3 py-2 text-xs"
	>
		<span class="h-2 w-2 shrink-0 rounded-full {dotColor[state]}"></span>
		<span class="truncate">neod · {state}</span>
	</a>
</aside>
