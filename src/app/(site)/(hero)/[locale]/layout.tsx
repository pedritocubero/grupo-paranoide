import Link from 'next/link'
import LangSelector from '@/components/LangSelector'
import HtmlLang from '@/components/HtmlLang'

type Props = {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}

const NAV_LINKS = [
  { href: '/capitulos', es: 'Capítulos', en: 'Chapters' },
  { href: '/sobre-mi', es: 'Sobre mí', en: 'About me' },
]

export default async function HeroLayout({ children, params }: Props) {
  const { locale } = await params

  return (
    <div className="relative min-h-screen bg-stone-900">
      <HtmlLang locale={locale} />
      <header className="absolute top-0 left-0 right-0 z-10">
        <nav className="w-full px-10 h-16 flex items-center justify-between gap-8">
          <Link
            href={`/${locale}`}
            className="font-serif text-2xl text-white hover:text-amber-50 transition-colors shrink-0"
          >
            {locale === 'en' ? 'Home' : 'Inicio'}
          </Link>
          <div className="flex items-center gap-8">
            {NAV_LINKS.map(({ href, es, en }) => (
              <Link
                key={href}
                href={`/${locale}${href}`}
                className="font-sans text-[11px] tracking-widest uppercase text-white/95 hover:text-white transition-colors hidden md:block"
              >
                {locale === 'en' ? en : es}
              </Link>
            ))}
            <LangSelector locale={locale} light />
          </div>
        </nav>
      </header>
      {/* Móvil: enlaces en columna en la parte baja de la foto (100svh = alto visible) */}
      <nav className="md:hidden absolute top-[calc(100svh-10rem)] left-0 right-0 z-10 flex flex-col items-center gap-3">
        {NAV_LINKS.map(({ href, es, en }) => (
          <Link
            key={href}
            href={`/${locale}${href}`}
            className="font-sans text-xs tracking-widest uppercase text-white border-b border-white/50 py-2"
          >
            {locale === 'en' ? en : es}
          </Link>
        ))}
      </nav>
      {children}
    </div>
  )
}
