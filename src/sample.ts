import type { Resource } from './types.ts'

export const prompts = [
  'What do I need to get started?',
  'How do I water basil?',
  'How does mint compare to thyme?',
]

// Invented examples for exploring author and community filters.
const examples = [
  [
    'A beginner’s balcony herb garden',
    'post',
    'pottingbench',
    'To get started, choose two herbs you like to cook with. Give each a pot with drainage holes, a saucer and fresh potting mix. Check how many hours of direct sun your balcony gets before choosing plants.',
    'I sketch the sunny patches at breakfast, lunch and dinner. The railing casts a surprisingly long shadow on the floor. Raising a pot on a sturdy stool can give it a little more light.',
  ],
  [
    'Watering basil in a pot',
    'comment',
    'sprigclub',
    'To water basil, pour slowly onto the potting mix at the base of the plant until a little water drains out. Empty the saucer. If the soil still feels damp below the surface, wait.',
    'Water basil when the top inch of mix feels dry. Check every morning in hot weather. A windy balcony can dry out a small pot much faster than a sheltered one.',
  ],
  [
    'Mint or thyme for a balcony?',
    'post',
    'pottingbench',
    'Mint likes evenly moist soil and tolerates some shade. Thyme prefers full sun and a gritty mix that can dry between drinks. I keep them in separate pots so I can give each the conditions it needs.',
  ],
  [
    'Choosing a container',
    'comment',
    'windowbox',
    'A deep pot holds moisture longer than a shallow tray. Check the bottom for drainage holes. Pick a container that stands securely on the floor even when the wind picks up.',
  ],
  [
    'A small garden on a budget',
    'post',
    'sprigclub',
    'For a $30 starter budget I’d set aside $12 for two pots and saucers, $10 for potting mix and $8 for two small plants. These are example amounts. Reuse clean containers if you already have them.',
  ],
  [
    'Picking leaves for dinner',
    'comment',
    'pottingbench',
    'Snip a leafy stem just above a pair of leaves. New shoots can grow from those joints. Take a little at a time and leave plenty of healthy foliage to catch the sun.',
  ],
  [
    'Moving seedlings outside',
    'post',
    'windowbox',
    'Give indoor seedlings a short spell in a sheltered spot outside. Lengthen their visits over a week and introduce direct sun gradually. Bring them back inside on cold nights.',
  ],
  [
    'Keeping a planter safe in the wind',
    'comment',
    'pottingbench',
    'For wind protection, group heavy pots against a sheltered wall, clear of walkways. Keep planters off the railing. On my balcony the corner by the door is the calmest spot.',
  ],
  [
    'Drying herbs in small batches',
    'comment',
    'sprigclub',
    'Spread clean thyme sprigs in a single layer on a mesh rack in a dry, airy room away from direct sunlight. Once the leaves crumble easily, strip them into a clean, dry jar.',
  ],
  [
    'Plant labels that last',
    'comment',
    'windowbox',
    'Write the variety and planting date in pencil on a wooden label. I put the label near the rim so the leaves won’t hide it as the plant grows.',
  ],
  [
    'Herb care during a heat wave',
    'comment',
    'pottingbench',
    'For summer herb care, check the pots before the hottest part of the day. Move small containers out of intense afternoon sun during a heat wave. Pale paving can reflect heat back onto the leaves.',
  ],
  [
    'Freezing a small harvest',
    'comment',
    'sprigclub',
    'Chop washed herbs and freeze them in an ice cube tray with a little water. Label the frozen cubes and drop one into soup while it simmers.',
  ],
] as const

export const sample: Resource[] = examples.map(([title, kind, author, ...paragraphs], i) => ({
  id: 'example-herbs-' + i,
  title,
  kind,
  author,
  text: paragraphs.join('\n\n'),
  subreddit: i === 8 || i === 11 ? 'pantry_notes' : 'balcony_herbs',
}))
