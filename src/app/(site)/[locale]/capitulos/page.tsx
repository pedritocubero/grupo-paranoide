import { getPayloadClient } from '@/lib/payload'
import { ChapterIndexList } from '@/components/ChapterIndexList'
import type { Metadata } from 'next'
import { SITE_DESCRIPTION, alternatesFor, localeOf, openGraphFor } from '@/lib/seo'

export const revalidate = 3600

// Lista vacía: no se prepara nada al compilar; cada página se guarda en caché al primer acceso.
export function generateStaticParams() {
  return []
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const title =
    locale === 'es' ? 'Capítulos — El grupo paranoide' : 'Chapters — The Paranoid Group'
  return {
    title,
    description: SITE_DESCRIPTION[localeOf(locale)],
    alternates: alternatesFor(locale, '/capitulos'),
    openGraph: openGraphFor(locale, title, '/capitulos'),
  }
}

const PART_LABELS: Record<string, { es: string; en: string }> = {
  I: {
    es: 'Parte I. El grupo de contagio paranoide: qué es',
    en: 'Part I. The paranoid contagion group: what it is',
  },
  II: {
    es: 'Parte II. Los grupos paranoides: cuáles son',
    en: 'Part II. Paranoid groups: who they are',
  },
  III: {
    es: 'Parte III. Los grupos paranoides: cómo son',
    en: 'Part III. Paranoid groups: what they are like',
  },
  // El valor guardado en la base de datos sigue siendo «obstinaciones»; es la Parte IV.
  obstinaciones: {
    es: 'Parte IV. Obstinaciones',
    en: 'Part IV. Obstinacies',
  },
}

type Props = {
  params: Promise<{ locale: string }>
}

export default async function CapitulosPage({ params }: Props) {
  const { locale } = await params
  const payload = await getPayloadClient()

  const { docs: chapters } = await payload.find({
    collection: 'chapters',
    locale: locale as 'es' | 'en',
    sort: 'order',
    limit: 100,
    select: { slug: true, title: true, subtitle: true, order: true, part: true },
  })

  const byPart = (['I', 'II', 'III', 'obstinaciones'] as const).map((part) => ({
    part,
    label: PART_LABELS[part][locale as 'es' | 'en'] ?? PART_LABELS[part].es,
    chapters: chapters.filter((c) => c.part === part && (c.order as number) >= 1),
  }))

  // Preliminares (Preámbulo, orden 0; Siglas, orden 0.5): capítulos sin número, fuera de las partes.
  const frontMatter = chapters.filter((c) => (c.order as number) < 1)

  return (
    <div className="max-w-2xl mx-auto px-6 py-16">
      <div className="mb-16 text-center">
        <h1 className="font-serif text-4xl text-foreground leading-tight">
          {locale === 'en' ? 'The Paranoid Group' : 'El grupo paranoide'}
        </h1>
      </div>

      {frontMatter.length > 0 && (
        <div className="mb-16">
          <ChapterIndexList
            chapters={frontMatter.map((chapter) => ({
              slug: chapter.slug as string,
              title: chapter.title as string,
              subtitle: chapter.subtitle as string | null | undefined,
              order: chapter.order as number,
            }))}
            locale={locale}
          />
        </div>
      )}

      <h2 className="font-sans text-sm tracking-widest uppercase text-stone-700 mb-10">
        {locale === 'es' ? 'Índice' : 'Contents'}
      </h2>

      <div className="space-y-12">
        {byPart.map(({ part, label, chapters: partChapters }) => (
          <section key={part} id={part === 'obstinaciones' ? 'parte-iv' : `parte-${part.toLowerCase()}`}>
            <h2 className="font-sans text-xs tracking-widest uppercase text-stone-400 mb-6 pb-3 border-b border-stone-100">
              {label}
            </h2>
            <ChapterIndexList
              chapters={partChapters.map((chapter) => ({
                slug: chapter.slug as string,
                title: chapter.title as string,
                subtitle: chapter.subtitle as string | null | undefined,
                order: chapter.order as number,
              }))}
              locale={locale}
            />
          </section>
        ))}
      </div>
    </div>
  )
}
