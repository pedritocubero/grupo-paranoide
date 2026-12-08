import type { NextConfig } from 'next'
import { withPayload } from '@payloadcms/next/withPayload'

const nextConfig: NextConfig = {
  serverExternalPackages: ['@react-pdf/renderer'],
  // «Obstinaciones» dejó de ser un libro aparte: ahora es la Parte IV.
  async redirects() {
    return [
      {
        source: '/:locale(es|en)/obstinaciones',
        destination: '/:locale/capitulos#parte-iv',
        permanent: true,
      },
    ]
  },
}

export default withPayload(nextConfig)
