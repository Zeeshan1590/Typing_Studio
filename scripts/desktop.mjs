import { build } from 'esbuild'
await build({entryPoints: ['apps/desktop/electron/main.ts','apps/desktop/electron/preload.ts'], outdir: 'build/electron', outExtension: {'.js': '.cjs'}, bundle: true, platform: 'node', target: 'node24', format: 'cjs', external: ['electron']})
