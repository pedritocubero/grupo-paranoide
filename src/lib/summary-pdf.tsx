import { Document, Page, renderToBuffer, StyleSheet, Text, View } from '@react-pdf/renderer'
import React from 'react'
import { hyphenateEs } from '@/lib/hyphenation-es'
import type { Summary } from '@/lib/resumenes'

const styles = StyleSheet.create({
  page: {
    paddingTop: 72,
    paddingBottom: 90,
    paddingHorizontal: 72,
    fontFamily: 'Times-Roman',
    fontSize: 12.5,
    lineHeight: 1.6,
    color: '#1a1a1a',
  },
  book: { fontFamily: 'Helvetica', fontSize: 9, color: '#888888', textAlign: 'center', marginBottom: 36 },
  label: { fontFamily: 'Helvetica', fontSize: 10, color: '#888888', textAlign: 'center', marginBottom: 10 },
  title: { fontFamily: 'Times-Bold', fontSize: 22, lineHeight: 1.3, textAlign: 'center', marginBottom: 10 },
  author: { fontFamily: 'Helvetica', fontSize: 8, color: '#888888', textAlign: 'center' },
  pending: { fontFamily: 'Helvetica', fontSize: 9, color: '#555555', textAlign: 'center', marginTop: 12 },
  body: { marginTop: 36 },
  paragraph: { marginBottom: 8 },
  italic: { fontFamily: 'Times-Italic' },
  pageNumber: {
    position: 'absolute',
    top: 800,
    left: 72,
    right: 72,
    textAlign: 'center',
    fontFamily: 'Helvetica',
    fontSize: 11,
    color: '#555555',
  },
})

const noHyphenation = (word: string) => [word]

export function renderSummaryPdf(
  chapter: { title: string; order: number },
  summary: Summary,
  locale: 'es' | 'en',
) {
  const es = locale === 'es'
  const bookTitle = es ? 'El grupo paranoide' : 'The Paranoid Group'
  const label = `${es ? 'Resumen del capítulo' : 'Summary of chapter'} ${chapter.order}`

  return renderToBuffer(
    <Document title={`${label}. ${chapter.title}`} author="Pedro Cubero Bros" subject={bookTitle} language={locale}>
      <Page size="A4" style={styles.page}>
        <Text style={styles.book}>{bookTitle}</Text>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.title} hyphenationCallback={noHyphenation}>
          {chapter.title}
        </Text>
        <Text style={styles.author}>PEDRO CUBERO BROS</Text>
        {!summary.reviewed && <Text style={styles.pending}>{es ? 'Pendiente de revisión' : 'Pending review'}</Text>}
        <View style={styles.body}>
          {summary[locale].map((paragraph, i) => (
            <Text key={i} style={styles.paragraph} hyphenationCallback={es ? hyphenateEs : undefined}>
              {/* «*texto*» va en cursiva. */}
              {paragraph.split('*').map((part, j) => (
                <Text key={j} style={j % 2 ? styles.italic : undefined}>
                  {part}
                </Text>
              ))}
            </Text>
          ))}
        </View>
        <Text style={styles.pageNumber} fixed render={({ pageNumber }) => String(pageNumber)} />
      </Page>
    </Document>,
  )
}
