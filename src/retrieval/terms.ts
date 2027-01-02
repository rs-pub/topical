const ignore = new Set(
  `
  a about above again all also am an and any are as at be been being below best
  both but by can could did do does doing each else for from get give good had
  has hold have having he her here hers him his how i if in into is it its just
  like may me might more most many must my myself need of on one or our out please
  really same shall she should so some such tell than that the their them then
  there these they this those to too up us use using very want was way we were without
  what when where which who why will with would you your
  d ll m re s t ve
`
    .trim()
    .split(/\s+/),
)

// Group common question vocabulary before folding regular English suffixes.
const groups = [
  [
    'beginner',
    'basics',
    'beginners',
    'newbie',
    'newbies',
    'start',
    'starting',
    'started',
    'starter',
    'first',
  ],
  ['prep', 'prepare', 'prepared', 'preparing', 'preparation'],
  ['buy', 'buying', 'purchase', 'purchasing', 'bought'],
  ['sharpen', 'sharpening', 'sharpened', 'hone', 'honed', 'hones', 'honing'],
  ['maintain', 'maintaining', 'maintenance', 'care', 'caring'],
  ['cost', 'costs', 'costing', 'spend', 'pay', 'price', 'prices', 'budget'],
  ['avoid', 'avoiding', 'prevent', 'preventing'],
]
const aliases = new Map(groups.flatMap((group) => group.map((word) => [word, group[0]] as const)))

function root(word: string) {
  if (aliases.has(word)) return aliases.get(word)!
  if (word.length < 4 || !/^[a-z]+$/.test(word)) return word

  let base = word
    .replace(/ies$/, 'y')
    .replace(/(ch|sh|ss|x)es$/, '$1')
    .replace(/([^su])s$/, '$1')
  if (base.length > 4 && /(ing|ed)$/.test(base)) {
    base = base.replace(/(ing|ed)$/, '').replace(/([bdgmnprt])\1$/, '$1')
  }
  return base.length > 3 ? base.replace(/e$/, '') : base
}

export function terms(text: string) {
  const tokens =
    text
      .toLowerCase()
      .normalize('NFKD')
      .replace(/\p{M}/gu, '')
      .replace(/https?:\/\/\S+/g, ' ')
      .match(/[\p{L}\d]+/gu) ?? []
  return tokens.filter((word) => !ignore.has(word)).map(root)
}

const prompts = new Set(
  terms(`
  overview summarize summarise summary topics highlights collection sources takeaways writing notes
  guide discuss explain ask talk cover introduction advice tips recommend recommendations
  information info know learn often help much next details say key points elaborate times
  difference compare comparison between vs versus someone suggest author
  mentioned mention show go anyone according question main
`),
)
const pronouns = /\b(it|they|that|those|this|these|them|its|their|he|she|his|her|there)\b/i
const continuation = /^(and|also|but|then|why|what about|how about|tell me more|go on)\b/i
const overview =
  /\b(overview|summari[sz]e|summary|topics|highlights|collection|sources|guide|ask|cover|about|takeaways|what.+know)\b/i

function keywords(text: string) {
  return [...new Set(terms(text).filter((term) => !prompts.has(term)))].slice(0, 24)
}

export function queryTerms(question: string, previous: string) {
  const authors = new Set<string>()
  const subreddits = new Set<string>()
  const questionText = question.replace(/\b([ur])\/([a-z0-9_-]+)/gi, (_, prefix, name) => {
    const names = prefix.toLowerCase() === 'u' ? authors : subreddits
    names.add(name.toLowerCase())
    return ' '
  })

  const words = keywords(questionText.replace(/\bnew to\b/gi, 'beginner'))
  if (!words.length && /how much/i.test(question)) words.push('cost')
  const more = /\b(more|what else|go on|elaborate)\b/i.test(question) && !words.length
  const summary = !words.length && (overview.test(question) || authors.size > 0 || subreddits.size > 0)
  const followUp = !summary && (pronouns.test(question) || continuation.test(question) || !words.length)
  const context = followUp ? keywords(previous).filter((term) => !words.includes(term)) : []
  const timing = /\b(how often|when|how many times)\b/i.test(question)
  const compare = /\b(difference|compare|vs|versus)\b/i.test(question)
  return { words, context, summary, more, timing, compare, authors, subreddits }
}
