import adapter from '@sveltejs/adapter-static';

/** @type {import('@sveltejs/kit').Config} */
const config = {
	kit: {
		// SPA build: everything is client-rendered inside the electron shell, so a
		// single index.html fallback serves every route via the app:// protocol.
		adapter: adapter({ fallback: 'index.html' }),
		paths: { relative: true }
	}
};

export default config;
