// Evita que una raya de inciso quede sola al final o al principio de una línea.
//
// El navegador puede cortar la línea antes o después de una raya. Para el lector eso
// deja la raya «colgando»: la de apertura al final de una línea (separada de la
// primera palabra del inciso) o la de cierre al principio de la siguiente.
// El «unidor de palabras» (U+2060) es un carácter invisible que prohíbe el corte
// en ese punto. Se pone al mostrar el texto; lo guardado no cambia.

const WORD_JOINER = '⁠'

export function glueDashes(text: string): string {
  return text
    // Raya de apertura (tras espacio o al empezar): pegada a la palabra que sigue.
    .replace(/(^|\s)—(?=[^\s⁠])/g, `$1—${WORD_JOINER}`)
    // Raya de cierre (tras una palabra, antes de espacio, puntuación o final): pegada a la anterior.
    .replace(/([^\s⁠])—(?=\s|$|[.,;:!?)»”])/g, `$1${WORD_JOINER}—`)
}
