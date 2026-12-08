import Image from 'next/image'
import type { Metadata } from 'next'
import { SITE_DESCRIPTION, alternatesFor, localeOf, openGraphFor } from '@/lib/seo'

type Props = {
  params: Promise<{ locale: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  const title =
    locale === 'en'
      ? 'The Paranoid Group — Pedro Cubero Bros'
      : 'El grupo paranoide — Pedro Cubero Bros'
  return {
    title,
    description: SITE_DESCRIPTION[localeOf(locale)],
    alternates: alternatesFor(locale, ''),
    openGraph: openGraphFor(locale, title, ''),
  }
}

export default async function LandingPage({ params }: Props) {
  const { locale } = await params
  const isEn = locale === 'en'

  return (
    <>
      {/* Sección 1 — Hero principal con lémur */}
      <section className="relative h-[100svh] md:h-screen flex items-start justify-center overflow-hidden">
        <Image
          src="/lemur1.jpg"
          alt="El grupo paranoide"
          fill
          className="object-cover object-top"
          priority
        />
        <div className="absolute inset-0 bg-black/30" />
        <div className="hero-text relative z-10 text-center text-white px-6 pointer-events-none">
          <h1 className="font-serif text-5xl md:text-7xl leading-tight">
            {isEn ? 'The Paranoid Group' : 'El grupo paranoide'}
          </h1>
          <p className="font-serif text-2xl md:text-3xl mt-4">Pedro Cubero Bros</p>
        </div>
      </section>

      {/* Sección 2 — Contacto */}
      <section className="py-24 flex items-center justify-center bg-white">
        <a
          href="mailto:pedrocubero@icloud.com"
          className="font-sans text-sm tracking-widest text-stone-500 hover:text-stone-800 transition-colors border-b border-stone-300 hover:border-stone-600 pb-0.5"
        >
          pedrocubero@icloud.com
        </a>
      </section>
    </>
  )
}
