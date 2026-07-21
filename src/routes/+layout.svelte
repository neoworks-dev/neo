<script lang="ts">
	import './layout.css';
	import { onMount, onDestroy } from 'svelte';
	import { neo } from '$lib/neo.svelte';
	import TitleBar from '../components/TitleBar.svelte';
	import Sidebar from '../components/Sidebar.svelte';

	let { children } = $props();

	onMount(() => {
		neo.init();
	});

	onDestroy(() => {
		neo.dispose();
	});
</script>

<div class="bg-canvas text-default flex h-screen w-screen flex-col overflow-hidden">
	<TitleBar />
	<div class="flex min-h-0 flex-1">
		<Sidebar />
		<main class="min-w-0 flex-1 overflow-y-auto">
			{@render children()}
		</main>
	</div>
</div>
