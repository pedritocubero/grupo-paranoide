import { createHash } from 'crypto'
import { after } from 'next/server'
import type { getPayloadClient } from '@/lib/payload'

// PDF ya compuestos, guardados en la base de datos (uno por capítulo e idioma).
// Van en un esquema propio para que Payload, que gestiona «public», no los toque.
// Cualquier fallo se ignora: en ese caso el PDF se compone como siempre.

type Payload = Awaited<ReturnType<typeof getPayloadClient>>
type Pool = { query: (sql: string, params?: unknown[]) => Promise<{ rows: Array<{ pdf: Buffer }> }> }

const pool = (payload: Payload) => (payload.db as unknown as { pool: Pool }).pool

const CREATE = `
  CREATE SCHEMA IF NOT EXISTS pdf_cache;
  CREATE TABLE IF NOT EXISTS pdf_cache.chapters (
    slug text NOT NULL,
    locale text NOT NULL,
    version text NOT NULL,
    pdf bytea NOT NULL,
    PRIMARY KEY (slug, locale)
  )`

// Cambia si cambia el texto del capítulo o el formato de los PDF (ver next.config.ts).
export function pdfVersion(chapterData: unknown): string {
  return createHash('sha256')
    .update(`${process.env.PDF_FORMAT_VERSION}:${JSON.stringify(chapterData)}`)
    .digest('hex')
}

export async function readCachedPdf(payload: Payload, slug: string, locale: string, version: string) {
  try {
    const { rows } = await pool(payload).query(
      'SELECT pdf FROM pdf_cache.chapters WHERE slug = $1 AND locale = $2 AND version = $3',
      [slug, locale, version],
    )
    return rows[0]?.pdf
  } catch {
    return undefined // todavía no existe la tabla
  }
}

export function saveCachedPdf(payload: Payload, slug: string, locale: string, version: string, pdf: Buffer) {
  after(async () => {
    try {
      await pool(payload).query(CREATE)
      await pool(payload).query(
        `INSERT INTO pdf_cache.chapters (slug, locale, version, pdf) VALUES ($1, $2, $3, $4)
         ON CONFLICT (slug, locale) DO UPDATE SET version = $3, pdf = $4`,
        [slug, locale, version, pdf],
      )
    } catch (err) {
      console.error('[PDF] no se pudo guardar el PDF:', err instanceof Error ? err.message : err)
    }
  })
}
