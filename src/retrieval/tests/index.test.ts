import assert from 'node:assert/strict'
import test from 'node:test'
import { sample, prompts } from '../../sample.ts'
import type { Resource } from '../../types.ts'
import { createIndex } from '../index.ts'

function note(id: string, text: string): Resource {
  return { id, title: id, text, kind: 'note' }
}

test('example prompts lead with the corresponding instructions and explanations', () => {
  const { ask } = createIndex(sample)
  for (const [i, expected] of ['To get started', 'To water basil', 'Mint likes'].entries()) {
    const { text, citations } = ask(prompts[i])
    assert.ok(citations[0].excerpt.startsWith(expected))
    for (const [n, { excerpt, resourceId }] of citations.entries()) {
      assert.ok(sample.find((entry) => entry.id === resourceId)?.text.includes(excerpt))
      assert.ok(text.includes(`${excerpt} [${n + 1}]`))
    }
  }
})

test('follow-up questions can refer to the previous topic without overriding new terms', () => {
  const { ask } = createIndex(sample)
  assert.match(ask('How often should I do that?', prompts[1]).text, /Check every morning/)
  assert.match(ask('What about the budget?', prompts[0]).text, /\$30/)
  assert.equal(ask('Can I do that on Mars?', prompts[1]).citations.length, 0)
})

test('unrelated or empty queries return no evidence, even with incidental overlap', () => {
  const { ask } = createIndex(sample)
  for (const q of ['', 'What is the capital of France?', 'Can basil power a spaceship?', '...']) {
    assert.deepEqual(ask(q).citations, [])
  }
  assert.deepEqual(createIndex([]).ask('Summary').citations, [])
})

test('same words in a title and text support a match, even with varied inflection', () => {
  const { ask } = createIndex([
    note('Beans', 'Soak overnight in cold water.'),
    note('Laundry', 'Soak in cold water.'),
  ])
  assert.equal(ask('How do I soak beans?').citations[0]?.resourceId, 'Beans')
})

test('the previous topic disambiguates a pronoun', () => {
  const { ask } = createIndex([
    note('Planters', 'Store the planters outside.'),
    note('Seeds', 'Store the seeds in paper envelopes.'),
  ])
  assert.equal(ask('How do I store them?', 'Where are seeds?').citations[0].resourceId, 'Seeds')
})

test('summary selects distinct opening passages, bounded across many resources', () => {
  const { ask } = createIndex([sample[0], sample[0], ...sample])
  const citations = ask('What is this collection about?').citations
  assert.equal(citations.length, 4)
  assert.equal(new Set(citations.map((c) => c.resourceId)).size, 4)
  assert.ok(ask('Summarize penguins').citations.length === 0)
})

test('a comparison can draw from two separate sources', () => {
  const { ask } = createIndex([
    note('Tulips', 'Tulips flower in spring.'),
    note('Roses', 'Most roses bloom later in summer.'),
  ])
  const result = ask('Compare tulips and roses')
  assert.match(result.text, /spring/)
  assert.match(result.text, /summer/)
})

test('exact passages preserve order within a source and exclude duplicates', () => {
  const intro = 'A garden grows from a seed.'
  const later = 'Garden paths help organize the beds.'
  const { ask } = createIndex([note('Book', [intro, later].join('\r\n\r\n')), note('Copy', intro)])
  const { citations } = ask('Garden')
  assert.deepEqual(
    citations.map((c) => c.excerpt),
    [intro, later],
  )
})

test('long passages stay bounded, retain Unicode and match accented text', () => {
  const text = '😀'.repeat(400) + ' Breakfast at Café Sage. ' + 'Very long sentence. '.repeat(200)
  const result = createIndex([note('Town', text)]).ask('Cafe')
  assert.match(result.text, /Café/)
  assert.ok(result.citations.every((c) => c.excerpt.length <= 380 && text.includes(c.excerpt)))
})

test('explicit author and community references narrow the indexed material', () => {
  const { ask } = createIndex(sample)
  const answer = ask('What does u/POTTINGBENCH say about wind?')
  assert.match(answer.text, /sheltered wall/)
  for (const { resourceId } of answer.citations) {
    assert.equal(sample.find((item) => item.id === resourceId)?.author, 'pottingbench')
  }
  assert.equal(ask('What about wind in r/pantry_notes?').citations.length, 0)
  assert.equal(ask('Summarize r/unknown').citations.length, 0)
  assert.equal(ask('What does u/sprigclub write in r/pantry_notes?').citations.length, 2)
  assert.equal(ask('Summarize r/pantry_notes').citations.length, 2)
})

test('a conversational prompt retrieves both budget and maintenance advice', () => {
  const question =
    'I’m completely new to growing herbs. I have $30 to spend, and I’m nervous about summer care. What would you recommend?'
  const { text } = createIndex(sample).ask(question)
  assert.match(text, /\$30 starter budget/)
  assert.match(text, /summer herb care/)
})
