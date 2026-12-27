import type { Metadata } from 'next'
import { getPayloadClient } from '@/lib/payload'
import { SUMMARIES } from '@/lib/resumenes'
import { ChapterIndexList } from '@/components/ChapterIndexList'
import { PART_LABELS } from '@/lib/parts'
import { alternatesFor, localeOf, openGraphFor } from '@/lib/seo'

export const revalidate = 3600

export function generateStaticParams() {
  return []
}

type Props = { params: Promise<{ locale: string }> }

const DESCRIPTION = {
  es: 'Resúmenes de los capítulos de «El grupo paranoide», de Pedro Cubero Bros.',
  en: 'Chapter summaries of “The Paranoid Group” by Pedro Cubero Bros.',
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  const title =
    locale === 'es' ? 'Resúmenes — El grupo paranoide' : 'Summaries — The Paranoid Group'
  return {
    title,
    description: DESCRIPTION[localeOf(locale)],
    alternates: alternatesFor(locale, '/resumenes'),
    openGraph: openGraphFor(locale, title, '/resumenes'),
  }
}

export default async function ResumenesPage({ params }: Props) {
  const { locale } = await params
  const payload = await getPayloadClient()

  const { docs } = await payload.find({
    collection: 'chapters',
    locale: localeOf(locale),
    sort: 'order',
    limit: 100,
    select: { slug: true, title: true, order: true, part: true },
  })
  const byPart = (['I', 'II', 'III', 'obstinaciones'] as const).map((part) => ({
    part,
    label: PART_LABELS[part][localeOf(locale)],
    chapters: docs
      .filter((c) => c.part === part && SUMMARIES[c.order as number])
      .map((c) => ({
        slug: c.slug as string,
        title: c.title as string,
        order: c.order as number,
        subtitle: SUMMARIES[c.order as number].reviewed
          ? null
          : locale === 'en'
            ? 'Pending review'
            : 'Pendiente de revisión',
      })),
  }))

  return (
    <div className="max-w-2xl mx-auto px-6 py-16">
      <h1 className="font-serif text-4xl text-foreground leading-tight text-center mb-4">
        {locale === 'en' ? 'Chapter summaries' : 'Resúmenes de los capítulos'}
      </h1>
      <p className="font-sans text-xs text-stone-500 leading-relaxed text-center mb-16">
        {locale === 'en' ? (
          <>
            Generated with Claude (Anthropic’s artificial intelligence) and reviewed by the author. Those marked <em>Pending review</em> have not yet been reviewed.
          </>
        ) : (
          <>
            Generados con Claude (inteligencia artificial de Anthropic) y revisados por el autor. Los marcados como <em>Pendiente de revisión</em> aún no lo han sido.
          </>
        )}
      </p>
      <div className="space-y-12">
        {byPart.map(({ part, label, chapters }) => (
          <section key={part}>
            <h2 className="font-sans text-xs tracking-widest uppercase text-stone-400 mb-6 pb-3 border-b border-stone-100">
              {label}
            </h2>
            <ChapterIndexList chapters={chapters} locale={locale} section="resumenes" />
          </section>
        ))}
      </div>
    </div>
  )
}
