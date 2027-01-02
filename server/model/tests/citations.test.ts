import { test } from 'node:test'
import assert from 'node:assert/strict'
import { citedAnswer } from '../citations.ts'

const passages = ['Keep the room at 20 degrees.', 'A 5/8-inch hose is common.']

test('places references after the corresponding answer lines', () => {
  assert.equal(
    citedAnswer('[2] Try a 5/8-inch hose.\n[1] Aim for 20 degrees.', passages),
    'Try a 5/8-inch hose. [2]\n\nAim for 20 degrees. [1]',
  )
})

test('falls back on unsupported numbers, missing sources and abstention', () => {
  for (const answer of [
    '[1] Start at 2 degrees.',
    '[2] Try 20 degrees.',
    '[3] Use a pot.',
    '[1] Ready.\nNo source here.',
    'Insufficient evidence',
  ])
    assert.throws(() => citedAnswer(answer, passages))
})
