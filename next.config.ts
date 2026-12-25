import type { NextConfig } from 'next'
import { withPayload } from '@payloadcms/next/withPayload'
import { createHash } from 'crypto'
import { readFileSync } from 'fs'

// Huella de todo lo que decide el aspecto de los PDF: si cambia, los guardados se rehacen.
const pdfFormatVersion = [
  'src/lib/chapter-pdf.tsx',
  'src/lib/pdf-keep.ts',
  'src/lib/headings.ts',
  'src/lib/citations.ts',
  'src/lib/hyphenation-es.ts',
  'src/lib/text-color.ts',
  'public/fonts/NotoSansMath-symbols.ttf',
  'package-lock.json',
]
  .reduce((hash, file) => hash.update(readFileSync(file)), createHash('sha256'))
  .digest('hex')

const nextConfig: NextConfig = {
  env: { PDF_FORMAT_VERSION: pdfFormatVersion },
  serverExternalPackages: ['@react-pdf/renderer'],
  // «Obstinaciones» dejó de ser un libro aparte: ahora es la Parte IV.
  async redirects() {
    return [
      // Descarga del libro completo desactivada (2026-12-08): generarlo superaba el límite
      // del servidor. Quien llegue a la dirección antigua va a la lista de capítulos.
      {
        source: '/api/libro-pdf',
        has: [{ type: 'query', key: 'locale', value: 'en' }],
        destination: '/en/capitulos',
        permanent: false,
      },
      { source: '/api/libro-pdf', destination: '/es/capitulos', permanent: false },
      {
        source: '/:locale(es|en)/obstinaciones',
        destination: '/:locale/capitulos#parte-iv',
        permanent: true,
      },
    ]
  },
}

export default withPayload(nextConfig)
