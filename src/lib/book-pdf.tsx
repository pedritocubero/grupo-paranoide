import { Document, Font, Page, StyleSheet, Text, View } from '@react-pdf/renderer'
import type { SerializedEditorState } from 'lexical'
import path from 'path'
import React from 'react'
import { ignoreBottomMargin, keepWithNextSpace } from '@/lib/pdf-keep'
import { stripTrailingPeriod, stripQuoteMarks } from '@/lib/citations'
import { hyphenateEs } from '@/lib/hyphenation-es'
import { pdfTextColor } from '@/lib/text-color'

// Evita que una palabra del título de portadilla de capítulo se corte con un guion al final de línea.
const noHyphenation = (word: string) => [word]

// Las fuentes Times estándar del PDF no incluyen flechas ni operadores
// matemáticos (ver SYMBOL_CHAR más abajo); esta fuente sí los tiene.
Font.register({
  family: 'Symbols',
  src: path.join(process.cwd(), 'public', 'fonts', 'NotoSansMath-symbols.ttf'),
})

type LexicalNode = {
  type: string
  text?: string
  format?: number
  tag?: string
  listType?: string
  children?: LexicalNode[]
  [key: string]: unknown
}

type ChapterData = {
  title: string
  subtitle?: string
  order: number
  sections: Array<{ blockId: string; content?: SerializedEditorState | null }>
  references?: Array<{ num: number; text: string }>
}

const styles = StyleSheet.create({
  bookCoverPage: {
    paddingTop: 72, paddingBottom: 72, paddingLeft: 72, paddingRight: 72,
    fontFamily: 'Times-Roman', fontSize: 11, color: '#1a1a1a',
  },
  bookCoverInner: {
    flex: 1, flexDirection: 'column', justifyContent: 'center', alignItems: 'center',
  },
  bookCoverTitle: {
    fontFamily: 'Times-Bold', fontSize: 36, textAlign: 'center', color: '#111111',
    marginBottom: 24, lineHeight: 1.3,
  },
  bookCoverAuthor: {
    fontFamily: 'Helvetica', fontSize: 10, color: '#999999', textAlign: 'center',
  },
  chapterCoverPage: {
    paddingTop: 72, paddingBottom: 72, paddingLeft: 72, paddingRight: 72,
    fontFamily: 'Times-Roman', fontSize: 11, color: '#1a1a1a',
  },
  chapterCoverInner: {
    flex: 1, flexDirection: 'column', justifyContent: 'center', alignItems: 'center',
  },
  chapterNum: {
    fontFamily: 'Helvetica', fontSize: 10, color: '#666666', marginBottom: 10, textAlign: 'center',
  },
  chapterTitle: {
    fontFamily: 'Times-Bold', fontSize: 24, textAlign: 'center', color: '#111111',
    marginBottom: 16, lineHeight: 1.3,
  },
  chapterSubtitle: {
    fontFamily: 'Times-Italic', fontSize: 10, textAlign: 'center', color: '#666666',
  },
  page: {
    paddingTop: 72, paddingBottom: 90, paddingLeft: 72, paddingRight: 72,
    fontFamily: 'Times-Roman', fontSize: 12.5, lineHeight: 1.6, color: '#1a1a1a',
  },
  paragraph: { marginBottom: 8 },
  heading2: { fontFamily: 'Times-Bold', fontSize: 16.5, marginTop: 22, marginBottom: 8, lineHeight: 1.3 },
  heading3: { fontFamily: 'Times-Bold', fontSize: 14, marginTop: 16, marginBottom: 6, lineHeight: 1.3 },
  heading4: { fontFamily: 'Times-BoldItalic', fontSize: 12.5, marginTop: 16, marginBottom: 8, lineHeight: 1.3 },
  quote: { marginLeft: 24, marginRight: 24, marginBottom: 8 },
  listView: { marginBottom: 8 },
  listItem: { flexDirection: 'row', marginBottom: 4 },
  listBullet: { width: 16, flexShrink: 0 },
  listContent: { flex: 1 },
  table: { marginTop: 8, marginBottom: 12 },
  tableRow: { flexDirection: 'row' },
  tableCell: {
    flex: 1, justifyContent: 'center', borderStyle: 'solid', borderWidth: 0.5, borderColor: '#cccccc',
    paddingVertical: 3, paddingHorizontal: 4,
  },
  tableCellFirst: { flex: 4, justifyContent: 'flex-start' },
  tableCellText: { fontFamily: 'Helvetica', fontSize: 7.5, lineHeight: 1.3, textAlign: 'center' },
  tableCellTextFirst: { textAlign: 'left' },
  tableCellHeader: { backgroundColor: '#f5f5f4' },
  tableCellHeaderText: { fontFamily: 'Helvetica-Bold', fontSize: 7.5, lineHeight: 1.3, textAlign: 'center' },
  header: {
    position: 'absolute', top: 36, left: 72, right: 72,
    textAlign: 'center', fontFamily: 'Helvetica', fontSize: 10, color: '#666666',
  },
  pageNumber: {
    position: 'absolute', top: 800, left: 72, right: 72,
    textAlign: 'center', fontFamily: 'Helvetica', fontSize: 11, color: '#555555',
  },
})

// Flechas (→ ⇒ ...) y operadores matemáticos (≈ ≠ ...): las fuentes Times de
// PDF (WinAnsi) no tienen esos glifos y los corrompen en silencio. La fuente
// "Symbols" registrada arriba sí los soporta, así que esos caracteres sueltos
// se pintan con ella y el resto del texto sigue con la fuente normal.
const SYMBOL_CHAR = /[←-⇿∀-⋿]/

function renderTextWithSymbols(text: string, key: string, fontFamily?: string, color?: string): React.ReactNode {
  const style = fontFamily || color ? { ...(fontFamily ? { fontFamily } : {}), ...(color ? { color } : {}) } : undefined
  if (!SYMBOL_CHAR.test(text)) {
    return <Text key={key} style={style}>{text}</Text>
  }
  const parts = text.split(new RegExp(`(${SYMBOL_CHAR.source})`))
  return (
    <Text key={key} style={style}>
      {parts.map((part, i) =>
        SYMBOL_CHAR.test(part) ? (
          <Text key={i} style={{ fontFamily: 'Symbols' }}>{part}</Text>
        ) : (
          part
        ),
      )}
    </Text>
  )
}

// Separación de palabras del texto del libro: reglas del español (el PDF usa las del inglés por defecto).
let bodyHyphenation: ((word: string) => string[]) | undefined

function renderInline(children: LexicalNode[]): React.ReactNode {
  return children.map((node, i) => {
    if (node.type === 'text') {
      const format = (node.format as number) ?? 0
      const isBold = (format & 1) !== 0
      const { color, italic } = pdfTextColor(node.style)
      const isItalic = (format & 2) !== 0 || italic
      let fontFamily: string | undefined
      if (isBold && isItalic) fontFamily = 'Times-BoldItalic'
      else if (isBold) fontFamily = 'Times-Bold'
      else if (isItalic) fontFamily = 'Times-Italic'
      return renderTextWithSymbols(node.text ?? '', String(i), fontFamily, color)
    }
    if (node.type === 'linebreak') return <Text key={i}>{'\n'}</Text>
    if (node.children?.length) return <Text key={i}>{renderInline(node.children)}</Text>
    return null
  })
}

function renderBlock(node: LexicalNode, key: string, extraStyle?: Record<string, unknown>, keepWithNext?: number): React.ReactNode {
  switch (node.type) {
    case 'paragraph': {
      const children = node.children ?? []
      if (!children.length) return <View key={key} style={{ marginBottom: 8 }} />
      return <View key={key} style={{ ...styles.paragraph, ...extraStyle }} minPresenceAhead={keepWithNext ?? ignoreBottomMargin({ ...styles.paragraph, ...extraStyle })}><Text hyphenationCallback={bodyHyphenation}>{renderInline(children)}</Text></View>
    }
    case 'heading': {
      const tag = (node.tag as string) ?? 'h2'
      const style = tag === 'h2' ? styles.heading2 : tag === 'h3' ? styles.heading3 : styles.heading4
      return <View key={key} style={{ ...style, ...extraStyle }} minPresenceAhead={keepWithNext ?? 60}><Text hyphenationCallback={bodyHyphenation}>{renderInline(node.children ?? [])}</Text></View>
    }
    case 'quote':
      return <View key={key} style={{ ...styles.quote, ...extraStyle }} minPresenceAhead={ignoreBottomMargin({ ...styles.quote, ...extraStyle })}><Text style={{ fontSize: 11 }} hyphenationCallback={bodyHyphenation}>{renderInline(stripQuoteMarks(node).children ?? [])}</Text></View>
    case 'list': {
      const isOrdered = node.listType === 'number'
      return (
        <View key={key} style={styles.listView}>
          {(node.children ?? []).map((item, i) => (
            <View key={i} style={styles.listItem}>
              <Text style={styles.listBullet}>{isOrdered ? `${i + 1}.` : '•'}</Text>
              <Text style={styles.listContent} hyphenationCallback={bodyHyphenation}>{renderInline(item.children ?? [])}</Text>
            </View>
          ))}
        </View>
      )
    }
    case 'table': {
      const rows = node.children ?? []
      return (
        <View key={key} style={styles.table} wrap={false}>
          {rows.map((row, ri) => (
            <View key={ri} style={styles.tableRow}>
              {(row.children ?? []).map((cell, ci) => {
                const isHeader = ((cell.headerState as number) ?? 0) > 0
                return (
                  <View
                    key={ci}
                    style={{
                      ...styles.tableCell,
                      ...(ci === 0 ? styles.tableCellFirst : {}),
                      ...(isHeader ? styles.tableCellHeader : {}),
                    }}
                  >
                    <Text
                      hyphenationCallback={bodyHyphenation}
                      style={{
                        ...(isHeader ? styles.tableCellHeaderText : styles.tableCellText),
                        ...(ci === 0 ? styles.tableCellTextFirst : {}),
                      }}
                    >
                      {renderInline(cell.children ?? [])}
                    </Text>
                  </View>
                )
              })}
            </View>
          ))}
        </View>
      )
    }
    default:
      if (node.children?.length) {
        return <View key={key} style={styles.paragraph}><Text hyphenationCallback={bodyHyphenation}>{renderInline(node.children)}</Text></View>
      }
      return null
  }
}

// Cita guardada como párrafo normal (empieza por comillas y acaba en referencia "(2)"):
// se trata como cita para que lleve su sangría y su epígrafe se le pegue.
function asQuoteIfCitation(node: LexicalNode): LexicalNode {
  if (node.type !== 'paragraph') return node
  const text = (node.children ?? []).map((c) => (c.text as string) ?? '').join('').trim()
  return /^[“"«]/.test(text) && /\(\d+([,–-]\s*\d+)*\)\.?$/.test(text) ? { ...node, type: 'quote' } : node
}

function renderLexical(content: SerializedEditorState, locale: string): React.ReactNode[] {
  // Se fija aquí, de forma síncrona, justo antes de crear los textos que la leen.
  bodyHyphenation = locale === 'es' ? hyphenateEs : undefined
  const root = content.root as unknown as LexicalNode
  const children = (root.children ?? []).map(asQuoteIfCitation)
  const space = keepWithNextSpace(children)
  return children.map((child, i) => {
    const next = children[i + 1]
    // Igual que la web: sin punto final en epígrafes de cita ni en títulos h2-h4.
    const dropPeriod = isQuoteLabel(child, next) || (child.type === 'heading' && ['h2', 'h3', 'h4'].includes(child.tag as string))
    return renderBlock(dropPeriod ? stripTrailingPeriod(child) : child, String(i), blockExtraStyle(child, next), space[i])
  })
}

// Epígrafe de cita: párrafo corto (p.ej. "Paranoia") justo antes de una cita.
function isQuoteLabel(node: LexicalNode, next?: LexicalNode): boolean {
  if (node.type !== 'paragraph' || next?.type !== 'quote') return false
  const text = (node.children ?? []).map((c) => (c.text as string) ?? '').join('').trim()
  return text.length > 0 && text.length <= 80 && !/[:,]$/.test(text)
}

// Cita completa: acaba con su referencia "(n)." o con comillas de cierre. Si no, la
// siguiente cita es continuación (mismo texto en varios párrafos) y va pegada.
function isCompleteQuote(node: LexicalNode): boolean {
  const text = (node.children ?? []).map((c) => (c.text as string) ?? '').join('').trim()
  return /(\(\d+([,–-]\s*\d+)*\)\.?|[”"»])$/.test(text)
}

// Rótulo de cita (párrafo corto): se alinea con su sangría y se pega a ella. Un h4 NO es rótulo.
// Párrafos consecutivos de una misma cita larga: sin hueco extra entre ellos.
function blockExtraStyle(node: LexicalNode, next?: LexicalNode): Record<string, unknown> | undefined {
  if (isQuoteLabel(node, next)) {
    return { marginLeft: 24, marginTop: 6, marginBottom: 0 }
  }
  // h4 seguido de una cita: algo más de aire para que no quede pegado a la cita sangrada.
  if (node.type === 'heading' && node.tag === 'h4' && next?.type === 'quote') return { marginBottom: 14 }
  if (node.type === 'quote' && next?.type === 'quote') {
    // Citas independientes (la primera ya está completa): hueco entre ellas.
    return { marginBottom: isCompleteQuote(node) ? 10 : 0 }
  }
  // Última cita antes de texto normal: más aire debajo.
  if (node.type === 'quote') return { marginBottom: 14 }
  return undefined
}

export function BookDocument({ chapters, locale }: { chapters: ChapterData[]; locale: string }) {
  const chapterLabel = locale === 'es' ? 'Capítulo' : 'Chapter'
  const bookTitle = locale === 'es' ? 'El grupo paranoide' : 'The Paranoid Group'
  const refsLabel = locale === 'es' ? 'REFERENCIAS' : 'REFERENCES'

  return (
    <Document title={bookTitle} author="Pedro Cubero Bros" language={locale}>
      {/* Portada del libro */}
      <Page size="A4" style={styles.bookCoverPage}>
        <View style={styles.bookCoverInner}>
          <Text style={styles.bookCoverTitle}>{bookTitle}</Text>
          <Text style={styles.bookCoverAuthor}>PEDRO CUBERO BROS</Text>
        </View>
      </Page>

      {/* Un bloque por capítulo: portadilla + contenido */}
      {chapters.map((chapter) => (
        <React.Fragment key={chapter.order}>
          {/* Portadilla del capítulo */}
          <Page size="A4" style={styles.chapterCoverPage}>
            <View style={styles.chapterCoverInner}>
              <Text style={styles.chapterNum}>{chapterLabel} {chapter.order}</Text>
              <Text style={styles.chapterTitle} hyphenationCallback={noHyphenation}>
                {chapter.title}
              </Text>
              {chapter.subtitle ? (
                <Text style={styles.chapterSubtitle}>{chapter.subtitle}</Text>
              ) : null}
            </View>
            <View style={styles.pageNumber} fixed>
<Text render={({ pageNumber }) => String(pageNumber)} />
</View>
          </Page>

          {/* Contenido del capítulo */}
          <Page size="A4" style={styles.page}>
            {chapter.sections.map((section) =>
              section.content ? renderLexical(section.content, locale) : null,
            )}
            {/* Referencias del capítulo: mismo aspecto que en chapter-pdf.tsx */}
            {chapter.references && chapter.references.length > 0 && (
              <View break style={{ marginTop: 32, paddingTop: 16, borderTop: '1px solid #e0e0e0' }}>
                <Text style={{ fontFamily: 'Helvetica', fontSize: 7, letterSpacing: 2, color: '#aaaaaa', marginBottom: 16 }}>
                  {refsLabel}
                </Text>
                {chapter.references.map((ref) => (
                  <View key={ref.num} wrap={false} style={{ flexDirection: 'row', marginBottom: 6 }}>
                    <Text style={{ fontFamily: 'Times-Roman', fontSize: 10.5, color: '#555555', width: 24, flexShrink: 0 }}>
                      {ref.num}.
                    </Text>
                    <Text style={{ fontFamily: 'Times-Roman', fontSize: 10.5, color: '#555555', flex: 1, lineHeight: 1.5 }}>
                      {ref.text}
                    </Text>
                  </View>
                ))}
              </View>
            )}
            <Text style={styles.header} fixed hyphenationCallback={noHyphenation}>
              {`${bookTitle}. ${chapter.title.trim().replace(/\.$/, '')}`}
            </Text>
            <View style={styles.pageNumber} fixed>
<Text render={({ pageNumber }) => String(pageNumber)} />
</View>
          </Page>
        </React.Fragment>
      ))}
    </Document>
  )
}
