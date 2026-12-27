import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import { crx } from '@crxjs/vite-plugin'
import manifest from './src/extension/manifest.json'
import packageJson from './package.json'

const projectRoot = process.cwd()
const extensionRoot = resolve(projectRoot, 'src/extension')
const outputDirectory = resolve(projectRoot, 'dist')
const version = packageJson.version
const versionedManifest = { ...manifest, version }

export default defineConfig({
  root: extensionRoot,
  base: './',
  define: {
    __APP_VERSION__: JSON.stringify(version)
  },
  build: {
    outDir: outputDirectory,
    emptyOutDir: true,
    rollupOptions: {
      input: {
        offscreen: resolve(extensionRoot, 'offscreen.html')
      }
    }
  },
  plugins: [
    crx({ manifest: versionedManifest })
  ]
})