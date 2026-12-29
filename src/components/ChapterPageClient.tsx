'use client'

import { useLivePreview } from '@payloadcms/live-preview-react'
import { RichText } from '@payloadcms/richtext-lexical/react'
import type { JSXConvertersFunction } from '@payloadcms/richtext-lexical/react'
import type { SerializedEditorState } from 'lexical'
import Link from 'next/link'
import { TableOfContents } from '@/components/TableOfContents'
import { extractHeadings } from '@/lib/headings'
import { quoteCitationParagraphs } from '@/lib/citations'
import { glueDashes } from '@/lib/dash-glue'
import { useEffect, useRef, useState } from 'react'
import React from 'react'

const richTextConverters: JSXConvertersFunction = ({ defaultConverters }) => ({
  ...defaultConverters,
  text: ({ node }: { node: any }) => {
    const glued = typeof node.text === 'string' ? { ...node, text: glueDashes(node.text) } : node
    const rendered = (defaultConverters as any).text?.({ node: glued }) ?? glued.text
    if (!node.style) return rendered
    const styleObj: Record<string, string> = {}
    node.style.split(';').forEach((rule: string) => {
      const [prop, val] = rule.split(':').map((s: string) => s.trim())
      if (prop && val) styleObj[prop.replace(/-([a-z])/g, (_: string, c: string) => c.toUpperCase())] = val
    })
    return Object.keys(styleObj).length > 0 ? React.createElement('span', { style: styleObj }, rendered) : rendered
  },
})

type Section = {
  id?: string
  blockId: string
  content?: SerializedEditorState | null
}

type Reference = { num: number; text: string }

type Chapter = {
  id: string | number
  slug: string
  order: number
  title: string
  subtitle?: string | null
  sections?: Section[]
  references?: Reference[]
}

type AdjacentChapter = { slug: string; title: string; order: number } | null

type Props = {
  initialData: Chapter
  locale: string
  prevChapter: AdjacentChapter
  nextChapter: AdjacentChapter
}

const navClass = 'font-sans text-xs tracking-widest uppercase text-stone-400 hover:text-stone-600 transition-colors'

export default function ChapterPageClient({ initialData, locale, prevChapter, nextChapter }: Props) {
  const { data } = useLivePreview<Chapter>({
    initialData,
    serverURL: process.env.NEXT_PUBLIC_SERVER_URL ?? 'http://localhost:3000',
    depth: 2,
  })

  const sections = (data.sections ?? []) as Section[]
  const headings = extractHeadings(sections)
  const indexHeadings = headings.filter((h) => h.tag !== 'h4')
  const proseRef = useRef<HTMLDivElement>(null)
  const [showScrollTop, setShowScrollTop] = useState(false)

  useEffect(() => {
    const el = proseRef.current
    if (!el) return
    const seen = new Map<string, number>()
    const stripTrailingPeriod = (el: Element) => {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
      let lastText: Text | null = null
      let node: Node | null
      while ((node = walker.nextNode())) lastText = node as Text
      if (lastText?.textContent?.endsWith('.')) lastText.textContent = lastText.textContent.slice(0, -1)
    }
    // Citas largas sin comillas (norma de la RAE): se quita la comilla de apertura y la de
    // cierre, que puede ir antes de la referencia "(n)". El texto guardado no se toca. Las
    // comillas interiores (anidadas) se conservan. El texto puede venir partido en varios
    // nodos, así que se busca sobre el texto completo y se vuelve al nodo que contiene la marca.
    const stripQuoteMarks = (bq: Element) => {
      // Si el efecto se repite sobre el mismo DOM, no se vuelve a quitar nada.
      if ((bq as HTMLElement).dataset.marksStripped) return
      ;(bq as HTMLElement).dataset.marksStripped = '1'
      const nodes: Text[] = []
      const walker = document.createTreeWalker(bq, NodeFilter.SHOW_TEXT)
      let n: Node | null
      while ((n = walker.nextNode())) nodes.push(n as Text)
      const full = nodes.map((t) => t.textContent ?? '').join('')
      const removeAt = (pos: number) => {
        let offset = 0
        for (const t of nodes) {
          const len = (t.textContent ?? '').length
          if (pos < offset + len) {
            const s = t.textContent ?? ''
            t.textContent = s.slice(0, pos - offset) + s.slice(pos - offset + 1)
            return
          }
          offset += len
        }
      }
      // Cierre primero (posición mayor), para no desplazar el índice de la apertura.
      const close = /[”"»](?=\s*[.,;:]?\s*(?:\([^()]{1,200}\))?[.,;:]?\s*$)/.exec(full)
      const open = /^\s*[“"«]/.exec(full)
      if (close && (!open || close.index > open.index + open[0].length - 1)) removeAt(close.index)
      if (open) removeAt(open[0].length - 1)
    }
    el.querySelectorAll('blockquote').forEach((bq) => {
      // Cita completa (acaba en "(n)." o comillas de cierre) seguida de otra cita: son
      // citas independientes y llevan un hueco; si no, la siguiente es continuación.
      const complete = /(\(\d+([,–-]\s*\d+)*\)\.?|[”"»])$/.test((bq.textContent ?? '').trim())
      bq.classList.toggle('quote-end', complete && bq.nextElementSibling?.tagName === 'BLOCKQUOTE')
      stripQuoteMarks(bq)
      const prev = bq.previousElementSibling
      if (prev?.tagName !== 'P') return
      // Etiqueta corta (p.ej. "Personalidad anal-erótica. Ernest Jones.") pegada a su cita:
      // mismo umbral de 80 caracteres que usa el importador para distinguir etiqueta de cita.
      // Solo a las etiquetas se les quita el punto final; un párrafo largo conserva el suyo.
      // Si acaba en dos puntos, coma o puntos suspensivos no es un rótulo, sino una frase
      // que introduce la cita: va separada como un párrafo normal (igual que en los PDF).
      const prevText = (prev.textContent ?? '').trim()
      const isLabel = prevText.length <= 80 && !/[:,…]$/.test(prevText)
      if (isLabel) stripTrailingPeriod(prev)
      prev.classList.toggle('quote-label', isLabel)
    })
    el.querySelectorAll('h2, h3, h4').forEach((heading) => {
      stripTrailingPeriod(heading)
      const text = heading.textContent ?? ''
      const base = text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9\s-]/g, '').trim().replace(/\s+/g, '-').slice(0, 80) || 'heading'
      const count = seen.get(base) ?? 0
      seen.set(base, count + 1)
      heading.id = count === 0 ? base : `${base}-${count}`
    })

    // Convertir (N), o [N] dentro de un paréntesis, en links a #ref-N cuando N es una referencia válida.
    // El número de una cita puede llegar en un nodo de texto separado del resto
    // de la frase (Word divide el párrafo en "runs" por motivos internos, aunque
    // no haya ningún cambio de estilo visible), así que buscamos el patrón "(N)"
    // en el texto completo de cada bloque (párrafo/cita/lista/celda) en vez de
    // nodo de texto por nodo de texto.
    const validNums = new Set((data.references ?? []).map((r) => String(r.num)))
    if (validNums.size > 0) {
      const blockSelector = 'p, blockquote, li, td, th, h2, h3, h4'
      const allBlocks = Array.from(el.querySelectorAll(blockSelector)) as HTMLElement[]
      const leafBlocks = allBlocks.filter((b) => !b.querySelector(blockSelector))

      for (const block of leafBlocks) {
        const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT)
        const textNodes: Text[] = []
        const offsets: number[] = []
        let combined = ''
        let node: Node | null
        while ((node = walker.nextNode())) {
          const tn = node as Text
          if (tn.parentElement?.closest('a')) continue
          offsets.push(combined.length)
          textNodes.push(tn)
          combined += tn.textContent ?? ''
        }
        if (!/\(\d+\)|\[\d+\]|(?:citad[oa]s?|cited) (?:en|in) \d+/i.test(combined)) continue

        const matches: { start: number; end: number; num: string }[] = []
        // Tres formas de citar una referencia: "(20)", "[20]" (cuando ya va dentro de un
        // paréntesis) y "(Autor, citado en 20)". En la última solo se enlaza el número, no la frase.
        const re = /\((\d+)\)|\[(\d+)\]|(?:citad[oa]s?|cited) (?:en|in) (\d+)/gi
        let m: RegExpExecArray | null
        while ((m = re.exec(combined))) {
          const num = m[1] ?? m[2] ?? m[3]
          if (!validNums.has(num)) continue
          const end = m.index + m[0].length
          const start = m[3] === undefined ? m.index : end - num.length
          matches.push({ start, end, num })
        }
        if (matches.length === 0) continue

        const locate = (globalOffset: number) => {
          for (let i = textNodes.length - 1; i >= 0; i--) {
            if (globalOffset >= offsets[i]) return { node: textNodes[i], offset: globalOffset - offsets[i] }
          }
          return { node: textNodes[0], offset: 0 }
        }

        // De atrás hacia adelante para no invalidar los offsets ya calculados al mutar el DOM
        for (let i = matches.length - 1; i >= 0; i--) {
          const { start, end, num } = matches[i]
          const from = locate(start)
          const to = locate(end)
          const range = document.createRange()
          range.setStart(from.node, from.offset)
          range.setEnd(to.node, to.offset)
          const a = document.createElement('a')
          a.href = `#ref-${num}`
          a.className = 'citation-link'
          a.appendChild(range.extractContents())
          range.insertNode(a)
        }
      }
    }
  }, [sections, data.references])

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 500)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const chapterLabel = locale === 'es' ? 'Capítulo' : 'Chapter'
  const backLabel    = locale === 'es' ? '← Volver' : '← Back'
  const prevLabel    = locale === 'es' ? '← Anterior' : '← Previous'
  const nextLabel    = locale === 'es' ? 'Siguiente →' : 'Next →'
  const topLabel     = locale === 'es' ? '↑ Inicio' : '↑ Top'
  const pdfLabel     = locale === 'es' ? '↓ Descargar PDF' : '↓ Download PDF'
  const indexLabel   = locale === 'es' ? 'Índice' : 'Contents'

  return (
    <div className="flex items-start py-16">

      {/* Sidebar TOC — 80px desde el borde, 200px de ancho, 80px hasta el contenido */}
      <aside className="hidden md:block w-[200px] shrink-0 sticky top-24 self-start ml-[80px] mr-[80px]">
        {headings.length > 0 && <TableOfContents headings={headings} locale={locale} />}
      </aside>

      {/* Main content */}
      <div className="flex-1 min-w-0">
        <article className="max-w-2xl pr-6">

          {/* Nav superior */}
          <header className="mb-12">
            <div className="flex items-center justify-between">
              <Link href={`/${locale}/capitulos`} className={navClass}>
                {backLabel}
              </Link>
              <div className="flex gap-6">
                {prevChapter && (
                  <Link href={`/${locale}/capitulo/${prevChapter.slug}`} className={navClass}>
                    {prevLabel}
                  </Link>
                )}
                {nextChapter && (
                  <Link href={`/${locale}/capitulo/${nextChapter.slug}`} className={navClass}>
                    {nextLabel}
                  </Link>
                )}
              </div>
            </div>

            <div className="mt-8">
              {Number.isInteger(data.order) && data.order > 0 && (
                <span className="font-sans text-xs text-stone-300">
                  {chapterLabel} {data.order}
                </span>
              )}
              <h1 className="font-serif text-4xl leading-tight mt-2 text-foreground">
                {data.title}
              </h1>
              {data.subtitle && (
                <p className="font-sans text-sm text-stone-500 mt-4 leading-relaxed">
                  {data.subtitle}
                </p>
              )}
              <a
                href={`/${locale}/capitulo/${data.slug}/pdf`}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-block mt-6 ${navClass}`}
              >
                {pdfLabel}
              </a>
            </div>

            {/* Índice del capítulo: solo h2 y h3, siempre desplegado */}
            {indexHeadings.length > 0 && (
              <nav aria-label={indexLabel} className="mt-10 py-6 border-y border-stone-200">
                <p className="font-sans text-xs tracking-widest uppercase text-stone-400 mb-4">
                  {indexLabel}
                </p>
                <ul className="font-serif leading-snug">
                  {indexHeadings.map((h) => (
                    <li key={h.id} className={h.tag === 'h2' ? 'mt-3 first:mt-0' : 'mt-1 pl-6'}>
                      <a
                        href={`#${h.id}`}
                        className={`hover:underline underline-offset-4 ${h.tag === 'h2' ? 'text-base text-stone-800' : 'text-sm text-stone-500'}`}
                      >
                        {h.text}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            )}
          </header>

          {/* Contenido */}
          <div className="prose" ref={proseRef}>
            {sections.map((section) => (
              <div key={section.blockId} className="section">
                {section.content ? <RichText data={quoteCitationParagraphs(section.content)} converters={richTextConverters} /> : null}
              </div>
            ))}
          </div>

          {/* Referencias bibliográficas */}
          {(data.references ?? []).length > 0 && (
            <div className="references-section mt-16 pt-8 border-t border-stone-200">
              <h2 className="font-sans text-xs tracking-widest uppercase text-stone-400 mb-6">
                {locale === 'es' ? 'Referencias' : 'References'}
              </h2>
              <ol className="space-y-2">
                {(data.references ?? []).map((ref) => (
                  <li key={ref.num} id={`ref-${ref.num}`} className="flex gap-3 text-sm text-stone-500 leading-relaxed font-serif">
                    <span className="shrink-0 text-stone-400 tabular-nums">{ref.num}.</span>
                    <span>{ref.text}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {/* Nav inferior */}
          <nav className="mt-20 pt-8 border-t border-stone-100 flex items-center justify-between">
            {prevChapter ? (
              <Link href={`/${locale}/capitulo/${prevChapter.slug}`} className={navClass}>
                ← {prevChapter.title}
              </Link>
            ) : (
              <span />
            )}
            {nextChapter ? (
              <Link href={`/${locale}/capitulo/${nextChapter.slug}`} className={navClass}>
                {nextChapter.title} →
              </Link>
            ) : (
              <span />
            )}
          </nav>

        </article>
      </div>

      {/* Botón volver arriba */}
      {showScrollTop && (
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="fixed bottom-8 right-8 font-sans text-xs tracking-widest uppercase text-stone-400 hover:text-stone-600 transition-colors bg-white border border-stone-200 rounded-full px-4 py-2 shadow-sm"
        >
          {topLabel}
        </button>
      )}
    </div>
  )
}
