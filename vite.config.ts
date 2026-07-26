import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

/** Gallery content dirs: keep existing dist copies; do not let build rewrite them from public/. */
const PRESERVED_DIST_DIRS = ['config', 'backgrounds', 'photos'] as const

function preserveGalleryContent(): Plugin {
  let outDir = 'dist'
  let stashRoot: string | null = null

  const stashPreserved = () => {
    stashRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'photo-galerie-stash-'))
    for (const dir of PRESERVED_DIST_DIRS) {
      const from = path.join(outDir, dir)
      if (!fs.existsSync(from)) continue
      fs.cpSync(from, path.join(stashRoot, dir), { recursive: true })
    }
  }

  const restorePreserved = () => {
    if (!stashRoot) return
    for (const dir of PRESERVED_DIST_DIRS) {
      const from = path.join(stashRoot, dir)
      if (!fs.existsSync(from)) continue
      const to = path.join(outDir, dir)
      fs.rmSync(to, { recursive: true, force: true })
      fs.cpSync(from, to, { recursive: true })
    }
    fs.rmSync(stashRoot, { recursive: true, force: true })
    stashRoot = null
  }

  const clearOutDirKeepingNothing = () => {
    if (!fs.existsSync(outDir)) return
    for (const name of fs.readdirSync(outDir)) {
      fs.rmSync(path.join(outDir, name), { recursive: true, force: true })
    }
  }

  return {
    name: 'preserve-gallery-content',
    apply: 'build',
    config() {
      // We empty dist ourselves after stashing preserved dirs (Vite would wipe them first).
      return { build: { emptyOutDir: false } }
    },
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir)
    },
    buildStart() {
      stashPreserved()
      clearOutDirKeepingNothing()
    },
    closeBundle() {
      restorePreserved()
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), preserveGalleryContent()],
})
