import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { getPayloadClient } from '@/lib/payload'
import { SUMMARIES } from '@/lib/resumenes'
import { alternatesFor, localeOf, openGraphFor } from '@/lib/seo'

export const revalidate = 3600

export function generateStaticParams() {
  return []
}

type Props = { params: Promise<{ locale: string; slug: string }> }

async function findChapter(locale: string, slug: string) {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'chapters',
    locale: localeOf(locale),
    where: { slug: { equals: slug } },
    limit: 1,
    select: { slug: true, title: true, order: true },
  })
  const chapter = docs[0]
  const summary = chapter && SUMMARIES[chapter.order as number]
  return summary ? { chapter, summary } : null
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params
  const found = await findChapter(locale, slug)
  if (!found) return {}
  const name = found.chapter.title as string
  const title =
    locale === 'es'
      ? `Resumen: ${name} — El grupo paranoide`
      : `Summary: ${name} — The Paranoid Group`
  const description = found.summary[localeOf(locale)][0].replace(/\*/g, '').slice(0, 155)
  return {
    title,
    description,
    alternates: alternatesFor(locale, `/resumenes/${slug}`),
    openGraph: openGraphFor(locale, title, `/resumenes/${slug}`),
  }
}

// «*texto*» se muestra en cursiva.
function withItalics(text: string) {
  return text.split('*').map((part, i) => (i % 2 ? <em key={i}>{part}</em> : part))
}

export default async function ResumenPage({ params }: Props) {
  const { locale, slug } = await params
  const found = await findChapter(locale, slug)
  if (!found) notFound()
  const { chapter, summary } = found
  const en = locale === 'en'

  return (
    <article className="max-w-2xl mx-auto px-6 py-16">
      <header className="mb-12 text-center">
        <p className="font-sans text-xs tracking-widest uppercase text-stone-400 mb-4">
          {en ? 'Summary of chapter' : 'Resumen del capítulo'} {chapter.order as number}
        </p>
        <h1 className="font-serif text-4xl text-foreground leading-tight">
          {chapter.title as string}
        </h1>
        {!summary.reviewed && (
          <p className="font-sans text-xs text-stone-500 mt-4">
            {en ? 'Pending review' : 'Pendiente de revisión'}
          </p>
        )}
        <a
          href={`/${locale}/resumenes/${slug}/pdf`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-block mt-6 font-sans text-sm text-stone-500 hover:text-foreground"
        >
          {en ? '↓ Download PDF' : '↓ Descargar PDF'}
        </a>
      </header>

      <div className="font-serif text-lg leading-relaxed text-foreground space-y-6">
        {summary[localeOf(locale)].map((paragraph, i) => (
          <p key={i}>{withItalics(paragraph)}</p>
        ))}
      </div>

      <footer className="mt-16 pt-6 border-t border-stone-100 flex justify-between gap-6 font-sans text-sm">
        <Link href={`/${locale}/resumenes`} className="text-stone-500 hover:text-foreground">
          {en ? '← All summaries' : '← Todos los resúmenes'}
        </Link>
        <Link href={`/${locale}/capitulo/${slug}`} className="text-stone-500 hover:text-foreground">
          {en ? 'Read the full chapter →' : 'Leer el capítulo completo →'}
        </Link>
      </footer>
    </article>
  )
}
