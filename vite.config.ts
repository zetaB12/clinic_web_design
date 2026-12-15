import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  base: '/',
  // La API corre aparte en local: `npm run dev:api`.
  server: { proxy: { '/api': 'http://127.0.0.1:8787' } },
  // Safari/iOS 14+: evita sintaxis que iPhones con iOS antiguo no pueden parsear.
  build: { target: ['es2020', 'safari14'] },
})
