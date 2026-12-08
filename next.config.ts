import type { NextConfig } from 'next'
import { withPayload } from '@payloadcms/next/withPayload'

const nextConfig: NextConfig = {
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
