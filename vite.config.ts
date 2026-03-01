import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'path'

// Check if we're running E2E tests (browser mode without Tauri)
const isE2ETesting = process.env.E2E_TEST === 'true'

export default defineConfig({
  plugins: [vue()],
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
  },
  envPrefix: ['VITE_', 'TAURI_'],
  resolve: {
    alias: isE2ETesting
      ? {
          // Mock Tauri API for browser/E2E testing
          '@tauri-apps/api/core': resolve(__dirname, 'src/__tests__/mocks/tauri-api.ts'),
        }
      : {},
  },
  build: {
    target: ['es2021', 'chrome100', 'safari13'],
    minify: !process.env.TAURI_DEBUG ? 'esbuild' : false,
    sourcemap: !!process.env.TAURI_DEBUG,
  },
})