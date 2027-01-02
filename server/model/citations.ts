// Have the model pick a source before writing each line. It can abstain instead.
export function citationGrammar(count: number) {
  return String.raw`root ::= "Insufficient evidence" | line ("\n" line){0,2}
line ::= "[" [1-${count}] "] " [^\n\r\[\]]+`
}

export function citedAnswer(response: string, passages: string[]) {
  const lines = response.trim().split('\n')
  const numbers = /\d+(?:[.,/]\d+)*/g
  return lines
    .map((line) => {
      const match = /^\[([1-5])\] (.+)$/.exec(line)
      if (!match) throw new Error('Missing citation')
      const [, number, text] = match
      const excerpt = passages[Number(number) - 1]
      if (!excerpt || !text.trim()) throw new Error('Invalid citation')

      // A narrow sanity check for quantities, not a general fact checker.
      const values = excerpt.match(numbers)
      if (text.match(numbers)?.some((n) => !values?.includes(n))) {
        throw new Error('Unverified quantity')
      }
      return `${text.trim()} [${number}]`
    })
    .join('\n\n')
}
