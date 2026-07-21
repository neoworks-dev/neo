import type { NeoBridge } from '$lib/types';

// See https://svelte.dev/docs/kit/types#app.d.ts
declare global {
	namespace App {
		// interface Error {}
		// interface Locals {}
		// interface PageData {}
		// interface PageState {}
		// interface Platform {}
	}

	interface Window {
		// Injected by electron/preload.cjs. Absent when the SvelteKit app runs in a
		// plain browser (`vite dev`) rather than inside the electron shell.
		neo?: NeoBridge;
	}
}

export {};
