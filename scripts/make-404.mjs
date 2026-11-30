import { readFileSync, writeFileSync } from 'node:fs'

const PAGES_BASE = '/stylistic-quiz-app/'

const html = readFileSync('dist/index.html', 'utf8')
const withBase = html
  .replaceAll('href="./', `href="${PAGES_BASE}`)
  .replaceAll('src="./', `src="${PAGES_BASE}`)
writeFileSync('dist/404.html', withBase)
console.log('dist/404.html written with base', PAGES_BASE)
