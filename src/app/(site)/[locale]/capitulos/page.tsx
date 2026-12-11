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
    chapters: chapters.filter((c) => c.part === part && (c.order as number) > 0),
  }))

  // El Preámbulo es un capítulo con orden 0. Mientras no exista en la base de datos
  // se sigue mostrando el texto desplegable de siempre (más abajo).
  const preamble = chapters.find((c) => (c.order as number) === 0)

  return (
    <div className="max-w-2xl mx-auto px-6 py-16">
      <div className="mb-16 text-center">
        <h1 className="font-serif text-4xl text-foreground leading-tight">
          {locale === 'en' ? 'The Paranoid Group' : 'El grupo paranoide'}
        </h1>
      </div>

      {preamble ? (
        <div className="mb-16">
          <ChapterIndexList
            chapters={[
              {
                slug: preamble.slug as string,
                title: preamble.title as string,
                subtitle: preamble.subtitle as string | null | undefined,
                order: 0,
              },
            ]}
            locale={locale}
          />
        </div>
      ) : (
      <details className="mb-16 group">
        <summary className="cursor-pointer list-none font-sans text-sm tracking-widest uppercase text-stone-700 hover:text-foreground transition-colors mb-0 flex items-center gap-2">
          <span className="inline-block transition-transform group-open:rotate-90">▶</span>
          {locale === 'es' ? 'Preámbulo' : 'Preamble'}
        </summary>
        <div className="mt-6 font-serif text-base leading-relaxed text-stone-700 space-y-5">
        {locale === 'en' ? (
          <>
            <p>
              The book <em>El grupo paranoide</em> was published by Ediciones Experiencia in 2005.
              Since then I have never stopped revisiting it, again and again. Haltingly, I have added
              new observations and reflections, and have tried to improve the clarity of exposition.
              The text offered here is the result of that effort.
            </p>
            <p>Paranoid behavior is intrinsically a social phenomenon.</p>
            <p>
              Even in the smallest paranoid group of all, that of a single individual, there is at
              all times a potential for growth.
            </p>
            <p>The aim of the book is to convey five simple ideas:</p>
            <ol className="list-decimal pl-6 space-y-3">
              <li>
                There exists a &ldquo;paranoid behavior&rdquo; that manifests not only in various
                psychiatric disorders, but can be activated, transiently, in any human being.
              </li>
              <li>
                Today the term paranoid/paranoia is equated with distrust and ideas of harm and
                persecution. However, it would be worthwhile to recover the considerably broader
                meaning initially given to it by classical authors.
              </li>
              <li>
                Paranoid behavior is contagious. Paranoid groups are those in which intense
                reciprocal contagion occurs among their members. In this transmission, the group
                leader usually plays a primary role.
              </li>
              <li>
                <p>
                  Once collective contagion has been set in motion, paranoid activation will manifest
                  in:
                </p>
                <p className="mt-1">
                  a) The actions and characteristics of the group, taken as a being with a life of
                  its own.
                </p>
                <p>b) The individual behavior of each of its members.</p>
              </li>
              <li>
                Paranoid contagion can occur in very small human groups — a family, for example —
                as well as in larger ones, and can affect large societies as a whole.
              </li>
            </ol>
            <p>The book is structured in four parts.</p>
            <p>
              <a href="#parte-i" className="hover:text-stone-900 transition-colors">The first</a>{' '}
              introduces the concept of the{' '}
              <strong>paranoid contagion group</strong>, for which it is essential to first refer to{' '}
              <strong>&ldquo;paranoid behavior&rdquo;</strong>, understood as an individual
              phenomenon.
            </p>
            <p>
              <a href="#parte-ii" className="hover:text-stone-900 transition-colors">The second part</a>{' '}
              presents the <strong>cases</strong> that have been studied and that
              have served to describe the characteristics common to all paranoid contagion groups
              (PCG). Before beginning the description of <em>what</em> PCGs are like, it is
              necessary to specify <em>which or who</em> they are.
            </p>
            <p>
              <a href="#parte-iii" className="hover:text-stone-900 transition-colors">The third part</a>,
              the most extensive, is devoted to the detailed description of the{' '}
              <strong>characteristics of paranoid contagion groups</strong> and the changes they
              induce in individuals.
            </p>
            <p>
              In{' '}
              <a href="#parte-iv" className="hover:text-stone-900 transition-colors">the fourth part</a>{' '}
              we will address a set of pathologies (such as obsessive personality, anorexia nervosa
              or work addiction) that have not traditionally been associated with the paranoid
              spectrum. They constitute another field for the display of pride, enmity and rigidity:
              that of inflexible adherence to the values which, since the Industrial Revolution, have
              gradually given shape to what is now understood as the right way to live, especially
              among the middle classes.
            </p>
          </>
        ) : (
          <>
            <p>
              El libro <em>El grupo paranoide</em> fue publicado por Ediciones Experiencia en el año 2005.
              Desde esa fecha no he dejado de revisarlo, una y otra vez. A trompicones, he ido añadiendo
              nuevas observaciones y reflexiones, y he intentado mejorar la claridad expositiva. El texto
              que aquí se ofrece es el resultado de ese esfuerzo.
            </p>
            <p>La conducta paranoide es intrínsecamente un fenómeno social.</p>
            <p>
              Incluso en el grupo paranoide más reducido de todos, el de un solo individuo, existe
              en todo momento un potencial de crecimiento.
            </p>
            <p>El objetivo del libro es transmitir cinco simples ideas:</p>
            <ol className="list-decimal pl-6 space-y-3">
              <li>
                Existe una «conducta paranoide» que no solamente se pone de manifiesto en
                varios trastornos psiquiátricos, sino que se puede activar, transitoriamente, en cualquier
                ser humano.
              </li>
              <li>
                Hoy en día se equipara el término paranoide/paranoia con la desconfianza y las ideas de
                perjuicio y persecución. Sin embargo, sería conveniente recuperar el sentido bastante más
                amplio que inicialmente le dieron los autores clásicos.
              </li>
              <li>
                La conducta paranoide es contagiosa. Los grupos paranoides son aquellos en los que se
                produce un intenso contagio recíproco entre sus miembros. En esta transmisión, el
                dirigente del grupo suele jugar un papel primordial.
              </li>
              <li>
                <p>
                  Una vez se ha puesto en marcha el contagio colectivo, la activación paranoide se pondrá
                  de manifiesto en:
                </p>
                <p className="mt-1">
                  a) Las acciones y características del grupo, tomado éste como un ser con vida propia.
                </p>
                <p>b) La conducta individual de cada uno de sus integrantes.</p>
              </li>
              <li>
                El contagio paranoide puede producirse tanto en grupos humanos muy reducidos —una familia,
                por poner un ejemplo—, como en otros de mayor tamaño, como afectar a grandes sociedades en
                su conjunto.
              </li>
            </ol>
            <p>El libro se estructura en cuatro partes.</p>
            <p>
              <a href="#parte-i" className="hover:text-stone-900 transition-colors">La primera</a>{' '}
              introduce el concepto de{' '}
              <strong>grupo de contagio paranoide</strong>, para lo cual es imprescindible referirse
              previamente a la <strong>
                «conducta paranoide»
              </strong>, entendida como fenómeno individual.
            </p>
            <p>
              En{' '}
              <a href="#parte-ii" className="hover:text-stone-900 transition-colors">la segunda parte</a>{' '}
              se presentan los <strong>casos</strong> que se han estudiado y que han
              servido para describir las características comunes al conjunto de los grupos de contagio
              paranoide (GCP). Antes de comenzar con la descripción de <em>cómo son</em> los GCP es
              necesario precisar <em>cuáles o quiénes son</em>.
            </p>
            <p>
              <a href="#parte-iii" className="hover:text-stone-900 transition-colors">La tercera parte</a>,
              la más extensa, se consagra a la descripción detallada de las{' '}
              <strong>características de los grupos de contagio paranoide</strong> y de los cambios que
              provocan en los individuos.
            </p>
            <p>
              En{' '}
              <a href="#parte-iv" className="hover:text-stone-900 transition-colors">la cuarta parte</a>{' '}
              abordaremos un conjunto de patologías (como la personalidad obsesiva, la anorexia
              nerviosa o la adicción al trabajo) que tradicionalmente no se han asociado al espectro
              paranoide. Constituyen otro campo para el despliegue del orgullo, la enemistad y la
              rigidez: el de la adhesión inflexible a los valores que, a partir de la Revolución
              Industrial, han dado cuerpo, paulatinamente, a lo que hoy se entiende como la forma
              correcta de vivir, especialmente entre las clases medias.
            </p>
          </>
        )}
        </div>
      </details>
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
