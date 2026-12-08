import { getPayloadClient } from '@/lib/payload'
import { renderToBuffer } from '@react-pdf/renderer'
import type { DocumentProps } from '@react-pdf/renderer'
import { createElement } from 'react'
import type { ReactElement } from 'react'
import type { SerializedEditorState } from 'lexical'
import { BookDocument } from '@/lib/book-pdf'
import { trackPdfDownload } from '@/lib/track-pdf'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 800

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const rawLocale = searchParams.get('locale') ?? 'es'
  if (rawLocale !== 'es' && rawLocale !== 'en') {
    return new Response('Not found', { status: 404 })
  }
  const locale: 'es' | 'en' = rawLocale

  const payload = await getPayloadClient()

  const { docs: chapters } = await payload.find({
    collection: 'chapters',
    locale,
    sort: 'order',
    limit: 100,
    where: { part: { in: ['I', 'II', 'III', 'obstinaciones'] } },
  })

  const chaptersData = chapters.map((chapter) => ({
    title: chapter.title as string,
    subtitle: chapter.subtitle as string | undefined,
    order: chapter.order as number,
    sections: (chapter.sections ?? []) as Array<{
      blockId: string
      content?: SerializedEditorState | null
    }>,
    references: (chapter.references ?? []) as Array<{ num: number; text: string }>,
  }))

  let pdfBuffer: Buffer
  try {
    pdfBuffer = await renderToBuffer(
      createElement(BookDocument, { chapters: chaptersData, locale }) as ReactElement<DocumentProps>,
    )
  } catch (err) {
    const msg = err instanceof Error ? err.stack ?? err.message : String(err)
    console.error('[PDF libro] renderToBuffer failed:', msg)
    return new Response(`PDF generation failed: ${msg}`, { status: 500 })
  }

  trackPdfDownload(req, { kind: 'libro', locale })

  const filename = `el-grupo-paranoide-${locale}.pdf`

  return new Response(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
    },
  })
}
