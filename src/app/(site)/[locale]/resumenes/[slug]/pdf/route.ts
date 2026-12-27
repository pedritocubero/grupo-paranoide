import { getPayloadClient } from '@/lib/payload'
import { SUMMARIES } from '@/lib/resumenes'
import { renderSummaryPdf } from '@/lib/summary-pdf'
import { trackPdfDownload } from '@/lib/track-pdf'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(
  req: Request,
  { params }: { params: Promise<{ locale: string; slug: string }> },
) {
  const { locale, slug } = await params
  if (locale !== 'es' && locale !== 'en') {
    return new Response('Not found', { status: 404 })
  }
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'chapters',
    locale,
    where: { slug: { equals: slug } },
    limit: 1,
    select: { slug: true, title: true, order: true },
  })
  const chapter = docs[0]
  const summary = chapter && SUMMARIES[chapter.order as number]
  if (!summary) {
    return new Response('Summary not found', { status: 404 })
  }

  const pdf = await renderSummaryPdf(
    { title: chapter.title as string, order: chapter.order as number },
    summary,
    locale,
  )
  trackPdfDownload(req, { kind: 'resumen', slug, locale })

  const name = locale === 'es' ? 'resumen' : 'summary'

  return new Response(new Uint8Array(pdf), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${name}-${slug}-${locale}.pdf"`,
      'Cache-Control': 'no-store',
    },
  })
}
