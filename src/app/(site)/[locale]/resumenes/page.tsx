import Link from 'next/link'
import type { Metadata } from 'next'
import { getPayloadClient } from '@/lib/payload'
import { SUMMARIES } from '@/lib/resumenes'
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
    select: { slug: true, title: true, order: true },
  })
  const chapters = docs.filter((c) => SUMMARIES[c.order as number])

  return (
    <div className="max-w-2xl mx-auto px-6 py-16">
      <h1 className="font-serif text-4xl text-foreground leading-tight text-center mb-16">
        {locale === 'en' ? 'Chapter summaries' : 'Resúmenes de los capítulos'}
      </h1>
      <ol className="space-y-5">
        {chapters.map((c) => (
          <li key={c.id} className="flex gap-4">
            <span className="font-sans text-sm text-stone-400 w-6 shrink-0 pt-1 text-right">
              {c.order as number}
            </span>
            <div>
              <Link
                href={`/${locale}/resumenes/${c.slug as string}`}
                className="font-serif text-xl text-foreground hover:underline underline-offset-4"
              >
                {c.title as string}
              </Link>
              {!SUMMARIES[c.order as number].reviewed && (
                <p className="font-sans text-xs text-stone-400 mt-1">
                  {locale === 'en' ? 'Pending review' : 'Pendiente de revisión'}
                </p>
              )}
            </div>
          </li>
        ))}
      </ol>
    </div>
  )
}
