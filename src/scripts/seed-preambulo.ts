/**
 * Crea el «Preámbulo» como un capítulo más (orden 0), con su texto en ES y EN.
 * Ejecutar con: npx tsx src/scripts/seed-preambulo.ts
 *
 * Si ya existe (slug «preambulo») no hace nada. Para deshacerlo basta con borrar ese
 * capítulo en el admin: la página «Capítulos» vuelve al desplegable antiguo.
 */

import { getPayload } from 'payload'
import config from '@payload-config'
import crypto from 'crypto'

type Node = Record<string, unknown>

const text = (t: string, format = 0): Node => ({
  mode: 'normal', text: t, type: 'text', style: '', detail: 0, format, version: 1,
})

// Mini-marcado: **negrita**, _cursiva_, [texto](enlace)
function inline(src: string): Node[] {
  const out: Node[] = []
  const re = /\*\*(.+?)\*\*|_(.+?)_|\[(.+?)\]\((.+?)\)/g
  let last = 0
  let m: RegExpExecArray | null
  while ((m = re.exec(src))) {
    if (m.index > last) out.push(text(src.slice(last, m.index)))
    if (m[1] !== undefined) out.push(text(m[1], 1))
    else if (m[2] !== undefined) out.push(text(m[2], 2))
    else out.push({
      type: 'link', format: '', indent: 0, version: 3, direction: 'ltr',
      fields: { linkType: 'custom', newTab: false, url: m[4] },
      children: [text(m[3])],
    })
    last = m.index + m[0].length
  }
  if (last < src.length) out.push(text(src.slice(last)))
  return out
}

const para = (src: string): Node => ({
  type: 'paragraph', format: '', indent: 0, version: 1, direction: 'ltr', children: inline(src),
})

const linebreak = (): Node => ({ type: 'linebreak', version: 1 })

const list = (items: string[][]): Node => ({
  type: 'list', listType: 'number', start: 1, tag: 'ol', format: '', indent: 0, version: 1, direction: 'ltr',
  children: items.map((lines, i) => ({
    type: 'listitem', value: i + 1, format: '', indent: 0, version: 1, direction: 'ltr',
    children: lines.flatMap((l, j) => (j === 0 ? inline(l) : [linebreak(), ...inline(l)])),
  })),
})

const root = (children: Node[]) => ({
  root: { type: 'root', format: '', indent: 0, version: 1, direction: 'ltr', children },
})

const ES = (l: string) => `/es/capitulos#${l}`
const EN = (l: string) => `/en/capitulos#${l}`

const contentEs = root([
  para('El libro _El grupo paranoide_ fue publicado por Ediciones Experiencia en el año 2005. Desde esa fecha no he dejado de revisarlo, una y otra vez. A trompicones, he ido añadiendo nuevas observaciones y reflexiones, y he intentado mejorar la claridad expositiva. El texto que aquí se ofrece es el resultado de ese esfuerzo.'),
  para('La conducta paranoide es intrínsecamente un fenómeno social.'),
  para('Incluso en el grupo paranoide más reducido de todos, el de un solo individuo, existe en todo momento un potencial de crecimiento.'),
  para('El objetivo del libro es transmitir cinco simples ideas:'),
  list([
    ['Existe una «conducta paranoide» que no solamente se pone de manifiesto en varios trastornos psiquiátricos, sino que se puede activar, transitoriamente, en cualquier ser humano.'],
    ['Hoy en día se equipara el término paranoide/paranoia con la desconfianza y las ideas de perjuicio y persecución. Sin embargo, sería conveniente recuperar el sentido bastante más amplio que inicialmente le dieron los autores clásicos.'],
    ['La conducta paranoide es contagiosa. Los grupos paranoides son aquellos en los que se produce un intenso contagio recíproco entre sus miembros. En esta transmisión, el dirigente del grupo suele jugar un papel primordial.'],
    [
      'Una vez se ha puesto en marcha el contagio colectivo, la activación paranoide se pondrá de manifiesto en:',
      'a) Las acciones y características del grupo, tomado éste como un ser con vida propia.',
      'b) La conducta individual de cada uno de sus integrantes.',
    ],
    ['El contagio paranoide puede producirse tanto en grupos humanos muy reducidos —una familia, por poner un ejemplo—, como en otros de mayor tamaño, como afectar a grandes sociedades en su conjunto.'],
  ]),
  para('El libro se estructura en cuatro partes.'),
  para(`[La primera](${ES('parte-i')}) introduce el concepto de **grupo de contagio paranoide**, para lo cual es imprescindible referirse previamente a la **«conducta paranoide»**, entendida como fenómeno individual.`),
  para(`En [la segunda parte](${ES('parte-ii')}) se presentan los **casos** que se han estudiado y que han servido para describir las características comunes al conjunto de los grupos de contagio paranoide (GCP). Antes de comenzar con la descripción de _cómo son_ los GCP es necesario precisar _cuáles o quiénes son_.`),
  para(`[La tercera parte](${ES('parte-iii')}), la más extensa, se consagra a la descripción detallada de las **características de los grupos de contagio paranoide** y de los cambios que provocan en los individuos.`),
  para(`En [la cuarta parte](${ES('parte-iv')}) abordaremos un conjunto de patologías (como la personalidad obsesiva, la anorexia nerviosa o la adicción al trabajo) que tradicionalmente no se han asociado al espectro paranoide. Constituyen otro campo para el despliegue del orgullo, la enemistad y la rigidez: el de la adhesión inflexible a los valores que, a partir de la Revolución Industrial, han dado cuerpo, paulatinamente, a lo que hoy se entiende como la forma correcta de vivir, especialmente entre las clases medias.`),
])

const contentEn = root([
  para('The book _El grupo paranoide_ was published by Ediciones Experiencia in 2005. Since then I have never stopped revisiting it, again and again. Haltingly, I have added new observations and reflections, and have tried to improve the clarity of exposition. The text offered here is the result of that effort.'),
  para('Paranoid behavior is intrinsically a social phenomenon.'),
  para('Even in the smallest paranoid group of all, that of a single individual, there is at all times a potential for growth.'),
  para('The aim of the book is to convey five simple ideas:'),
  list([
    ['There exists a “paranoid behavior” that manifests not only in various psychiatric disorders, but can be activated, transiently, in any human being.'],
    ['Today the term paranoid/paranoia is equated with distrust and ideas of harm and persecution. However, it would be worthwhile to recover the considerably broader meaning initially given to it by classical authors.'],
    ['Paranoid behavior is contagious. Paranoid groups are those in which intense reciprocal contagion occurs among their members. In this transmission, the group leader usually plays a primary role.'],
    [
      'Once collective contagion has been set in motion, paranoid activation will manifest in:',
      'a) The actions and characteristics of the group, taken as a being with a life of its own.',
      'b) The individual behavior of each of its members.',
    ],
    ['Paranoid contagion can occur in very small human groups — a family, for example — as well as in larger ones, and can affect large societies as a whole.'],
  ]),
  para('The book is structured in four parts.'),
  para(`[The first](${EN('parte-i')}) introduces the concept of the **paranoid contagion group**, for which it is essential to first refer to **“paranoid behavior”**, understood as an individual phenomenon.`),
  para(`[The second part](${EN('parte-ii')}) presents the **cases** that have been studied and that have served to describe the characteristics common to all paranoid contagion groups (PCG). Before beginning the description of _what_ PCGs are like, it is necessary to specify _which or who_ they are.`),
  para(`[The third part](${EN('parte-iii')}), the most extensive, is devoted to the detailed description of the **characteristics of paranoid contagion groups** and the changes they induce in individuals.`),
  para(`In [the fourth part](${EN('parte-iv')}) we will address a set of pathologies (such as obsessive personality, anorexia nervosa or work addiction) that have not traditionally been associated with the paranoid spectrum. They constitute another field for the display of pride, enmity and rigidity: that of inflexible adherence to the values which, since the Industrial Revolution, have gradually given shape to what is now understood as the right way to live, especially among the middle classes.`),
])

const hash = (c: unknown) => crypto.createHash('sha256').update(JSON.stringify(c ?? '')).digest('hex')

async function main() {
  const payload = await getPayload({ config })

  const existing = await payload.find({
    collection: 'chapters',
    where: { slug: { equals: 'preambulo' } },
    limit: 1,
  })
  if (existing.totalDocs > 0) {
    console.log('⏭  El Preámbulo ya existe, no se hace nada.')
    process.exit(0)
  }

  const blockId = crypto.randomUUID()

  const created = await payload.create({
    collection: 'chapters',
    locale: 'es',
    data: {
      slug: 'preambulo',
      order: 0,
      part: 'I',
      title: 'Preámbulo',
      published: true,
      sections: [
        { blockId, translationStatus: 'manual', content: contentEs as any, sourceHash: hash(contentEs) },
      ],
    } as any,
  })

  await payload.update({
    collection: 'chapters',
    id: created.id,
    locale: 'en',
    data: {
      title: 'Preamble',
      published: true,
      sections: [
        { blockId, translationStatus: 'manual', content: contentEn as any, sourceHash: hash(contentEn) },
      ],
    } as any,
  })

  console.log(`✓ Preámbulo creado (id ${created.id}) en ES y EN.`)
  process.exit(0)
}

main().catch((err) => {
  console.error('Error:', err)
  process.exit(1)
})
