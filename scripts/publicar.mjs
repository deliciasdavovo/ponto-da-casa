// Copia o site montado (dist/) para a raiz do repositório, para o GitHub Pages servir.
import { cpSync, rmSync, renameSync, existsSync, writeFileSync } from 'node:fs'

renameSync('dist/fonte.html', 'dist/index.html')
if (existsSync('assets')) rmSync('assets', { recursive: true })
for (const f of ['index.html', 'assets', 'manifest.webmanifest', 'icone.svg']) {
  cpSync(`dist/${f}`, f, { recursive: true })
}
writeFileSync('.nojekyll', '')
console.log('Site pronto na raiz (index.html + assets/).')
