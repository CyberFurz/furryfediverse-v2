// @ts-check
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';

import react from '@astrojs/react';
import node from '@astrojs/node';

import tailwindcss from '@tailwindcss/vite';

// https://astro.build/config
export default defineConfig({
  integrations: [react()],
  output: 'server',
  adapter: node({ mode: 'standalone' }),

  // Astro 7 defaults to JSX whitespace rules, which drop the space between
  // text and a link on the next line ("by" + "Withelias"). Keep those spaces.
  compressHTML: true,

  vite: {
    plugins: [tailwindcss()],
    resolve: {
      alias: {
        "@": fileURLToPath(new URL("./src", import.meta.url))
      }
    },
    // Dev only: allow extra hostnames (e.g. the TLS test proxy) without
    // editing this file — run with DEV_ALLOWED_HOSTS=elk.maw.best pnpm dev.
    // Vite blocks non-localhost hosts by default (DNS-rebinding protection);
    // the setting has no effect on production builds.
    ...(process.env.DEV_ALLOWED_HOSTS
      ? { server: { allowedHosts: process.env.DEV_ALLOWED_HOSTS.split(",") } }
      : {}),
  },

  security: {
    checkOrigin: false,
  }
});
