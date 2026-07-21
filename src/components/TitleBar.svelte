<script lang="ts">
	import MinusIcon from 'phosphor-svelte/lib/Minus';
	import SquareIcon from 'phosphor-svelte/lib/Square';
	import XIcon from 'phosphor-svelte/lib/X';

	// The custom titlebar for the frameless window. The bar itself is a drag
	// region; the buttons opt out via .app-no-drag so clicks register.
	function minimize() {
		window.neo?.window.minimize();
	}
	function toggleMaximize() {
		window.neo?.window.toggleMaximize();
	}
	function close() {
		window.neo?.window.close();
	}
</script>

<header
	class="app-drag border-line-faint flex h-10 shrink-0 items-center justify-between border-b pl-4"
>
	<span class="text-muted text-xs font-semibold tracking-wide">NeoWorks</span>

	<div class="app-no-drag flex h-full items-stretch">
		<button
			class="text-faint hover:bg-hover hover:text-default flex w-11 items-center justify-center transition"
			aria-label="Minimize"
			onclick={minimize}
		>
			<MinusIcon size={15} />
		</button>
		<button
			class="text-faint hover:bg-hover hover:text-default flex w-11 items-center justify-center transition"
			aria-label="Maximize"
			onclick={toggleMaximize}
		>
			<SquareIcon size={13} />
		</button>
		<button
			class="text-faint hover:bg-red flex w-11 items-center justify-center transition hover:text-white"
			aria-label="Close"
			onclick={close}
		>
			<XIcon size={15} />
		</button>
	</div>
</header>
