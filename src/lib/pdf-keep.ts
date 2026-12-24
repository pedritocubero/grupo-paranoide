// Evita que un título o un rótulo de cita queden colgados al pie de una página del PDF.
//
// El PDF solo deja decir a cada bloque «necesito N puntos libres debajo de mí». Si lo
// que sigue a un título es otro título o un rótulo, y ese salta de página, el primero
// se quedaba atrás. Por eso aquí cada bloque de la cadena pide sitio para todo lo que
// viene detrás: los siguientes títulos/rótulos y el arranque del texto.
//
// Se calcula cada vez que se genera el PDF, así que sigue valiendo si cambian los textos.

type Node = { type: string; tag?: string; text?: string; children?: Node[] }

// Sitio para el arranque del texto que sigue a un título o a un rótulo.
const AFTER_HEADING = 60
const AFTER_LABEL = 120

const plainText = (node: Node): string => node.text ?? (node.children ?? []).map(plainText).join('')

// Línea corta que presenta una cita (aunque la cita esté guardada como párrafo normal).
function isLabel(node: Node, next?: Node): boolean {
  if (node.type !== 'paragraph' || !next) return false
  const text = plainText(node).trim()
  if (!text || text.length > 80 || /[:,…]$/.test(text)) return false
  return next.type === 'quote' || /^[“"«]/.test(plainText(next).trim())
}

// Alto aproximado de un título o rótulo, márgenes incluidos (tirando a lo alto).
function height(node: Node): number {
  const length = plainText(node).trim().length
  if (node.type !== 'heading') return Math.ceil(length / 60) * 20 + 14
  const [charsPerLine, lineHeight, margins] =
    node.tag === 'h1' ? [38, 28, 40] : node.tag === 'h2' ? [50, 22, 30] : node.tag === 'h3' ? [60, 19, 22] : [68, 17, 24]
  return Math.max(1, Math.ceil(length / charsPerLine)) * lineHeight + margins
}

// Rareza del generador de PDF: si un párrafo o cita cabe en la página pero su margen
// inferior no, lo pasa ENTERO a la siguiente (y deja atrás su rótulo). Pedir «menos
// sitio» justo en esa medida lo anula.
export const ignoreBottomMargin = (style: { marginBottom?: unknown }): number => -Number(style.marginBottom ?? 0)

// Para cada bloque, los puntos que deben quedar libres debajo (o undefined si da igual).
export function keepWithNextSpace(nodes: Node[]): Array<number | undefined> {
  const space: Array<number | undefined> = new Array(nodes.length)
  // De atrás hacia delante: así cada uno ya sabe lo que necesita el siguiente.
  for (let i = nodes.length - 1; i >= 0; i--) {
    const node = nodes[i]
    const next = nodes[i + 1]
    const label = isLabel(node, next)
    if (node.type !== 'heading' && !label) continue
    const own = label ? AFTER_LABEL : AFTER_HEADING
    const nextSpace = space[i + 1]
    space[i] = nextSpace === undefined ? own : Math.max(own, height(next) + nextSpace)
  }
  return space
}
