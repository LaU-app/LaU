/// <reference types="vitest" />

import legacy from '@vitejs/plugin-legacy'
import vue from '@vitejs/plugin-vue'
import { createReadStream, readFileSync } from 'fs'
import path from 'path'
import { defineConfig } from 'vite'

/**
 * Recorte de fondo en el dispositivo (foto de la ficha). El motor WASM sale de node_modules y se sirve
 * desde la app: la foto nunca viaja a un tercero. Solo se descarga cuando alguien pide recortar.
 */
const archivosRecorte = ['vision_wasm_internal.js', 'vision_wasm_internal.wasm']
const rutaRecorte = (archivo: string) => path.resolve(__dirname, 'node_modules/@mediapipe/tasks-vision/wasm', archivo)
const recorteLocal = () => ({
  name: 'lau-recorte-local',
  configureServer(server: any) {
    server.middlewares.use('/recorte', (req: any, res: any, next: any) => {
      const archivo = archivosRecorte.find((a) => req.url?.split('?')[0] === `/${a}`)
      if (!archivo) return next()
      res.setHeader('Content-Type', archivo.endsWith('.wasm') ? 'application/wasm' : 'text/javascript')
      createReadStream(rutaRecorte(archivo)).pipe(res)
    })
  },
  generateBundle(this: any) {
    for (const archivo of archivosRecorte) this.emitFile({ type: 'asset', fileName: `recorte/${archivo}`, source: readFileSync(rutaRecorte(archivo)) })
  },
})

// La versión publicada vive en el proyecto Android; Ajustes la muestra también en la web
const gradle = readFileSync(path.resolve(__dirname, 'android/app/build.gradle'), 'utf8')
const version = `${gradle.match(/versionName "([^"]+)"/)?.[1]} (${gradle.match(/versionCode (\d+)/)?.[1]})`

// https://vitejs.dev/config/
export default defineConfig({
  base: './',
  define: { __LAU_VERSION__: JSON.stringify(version) },
  plugins: [
    vue(),
    legacy(),
    recorteLocal()
  ],
  server: {
    proxy: {
      // Cada vez que Vite vea "/uploads", lo mandará a Laragon
      '/uploads': {
        // Con VITE_API_URL local, las imágenes también salen del backend local
        target: (process.env.VITE_API_URL || 'https://api.lauapp.es/').replace(/\/api\/?$/, '') || 'https://api.lauapp.es/',
        changeOrigin: true,
        secure: false,
      }
    }
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    // Node 25+ trae su propio localStorage global y tapa el de jsdom
    poolOptions: { forks: { execArgv: Number(process.versions.node.split('.')[0]) >= 25 ? ['--no-experimental-webstorage'] : [] } }
  },
})
