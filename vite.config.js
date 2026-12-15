import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// A página-fonte é fonte.html. O "npm run build" gera o site pronto e
// copia para a raiz do repositório (index.html + assets/), que é o que o
// GitHub Pages publica a partir do ramo main.
export default defineConfig({
  base: './',
  plugins: [react()],
  server: { open: '/fonte.html' },
  build: { rollupOptions: { input: 'fonte.html' } },
})
