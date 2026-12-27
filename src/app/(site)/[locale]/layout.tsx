import { notFound } from 'next/navigation'
import NavLink from '@/components/NavLink'
import LangSelector from '@/components/LangSelector'
import HtmlLang from '@/components/HtmlLang'

type Props = {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}

const NAV_LINKS = [
  { href: '/capitulos', es: 'Capítulos', en: 'Chapters' },
  { href: '/resumenes', es: 'Resúmenes', en: 'Summaries' },
  { href: '/sobre-mi', es: 'Sobre mí', en: 'About me' },
]

export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params
  // Solo existen /es y /en: cualquier otra cosa es «página no encontrada».
  if (locale !== 'es' && locale !== 'en') notFound()

  return (
    <>
      <HtmlLang locale={locale} />
      <header className="sticky top-0 z-10 bg-background/95 backdrop-blur border-b border-stone-100">
        <nav className="max-w-5xl mx-auto px-6 h-14 flex items-center justify-between gap-8">
          <NavLink
            href={`/${locale}`}
            className="font-sans text-sm text-stone-500 hover:text-foreground transition-colors shrink-0"
          >
            {locale === 'en' ? 'Home' : 'Inicio'}
          </NavLink>
          <div className="flex items-center gap-6">
            {NAV_LINKS.map(({ href, es, en }) => (
              <NavLink
                key={href}
                href={`/${locale}${href}`}
                also={
                  href === '/capitulos'
                    ? `/${locale}/capitulo/`
                    : href === '/resumenes'
                      ? `/${locale}/resumenes/`
                      : undefined
                }
                className="font-sans text-sm text-stone-600 hover:text-foreground transition-colors hidden md:block"
              >
                {locale === 'en' ? en : es}
              </NavLink>
            ))}
            <LangSelector locale={locale} />
          </div>
        </nav>
        {/* Móvil: los enlaces van en una segunda línea */}
        <nav className="md:hidden px-6 pb-3 flex items-center gap-6">
          {NAV_LINKS.map(({ href, es, en }) => (
            <NavLink
              key={href}
              href={`/${locale}${href}`}
              also={
                  href === '/capitulos'
                    ? `/${locale}/capitulo/`
                    : href === '/resumenes'
                      ? `/${locale}/resumenes/`
                      : undefined
                }
              className="font-sans text-sm text-stone-600 hover:text-foreground transition-colors py-1"
            >
              {locale === 'en' ? en : es}
            </NavLink>
          ))}
        </nav>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-stone-100 mt-24">
        <div className="max-w-2xl mx-auto px-6 py-8 text-center font-sans text-xs text-stone-400 space-y-1">
          <p>Pedro Cubero Bros · {new Date().getFullYear()}</p>
          <p>
            <a
              href="mailto:pedrocubero@icloud.com"
              className="hover:text-stone-600 transition-colors"
            >
              pedrocubero@icloud.com
            </a>
          </p>
        </div>
      </footer>
    </>
  )
}
