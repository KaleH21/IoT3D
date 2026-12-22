import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const headers = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
  'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; worker-src 'self'; object-src 'none'; base-uri 'none'"
}
export default defineConfig({
  plugins: [react()],
  optimizeDeps: {include:['@ictrobot/c2wasm','three/addons/geometries/RoundedBoxGeometry.js','three/addons/controls/OrbitControls.js']},
  server: { headers },
  preview: { headers },
  worker: { format: 'es' },
  build: { target: 'es2022' }
})
