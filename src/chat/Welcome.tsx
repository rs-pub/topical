import { ArrowUpRight, BookOpen, Droplets, Plus, Scale, Sparkles } from 'lucide-react'
import { prompts } from '../sample.ts'
import type { Collection, Resource } from '../types.ts'
import herbs from '../ui/herbs.svg'
import { plural } from '../ui/common.tsx'

type Props = {
  collection: Collection
  included: Resource[]
  ask: (question: string) => void
  add: () => void
  scope: () => void
}

export function Welcome({ collection, included, ask, add, scope }: Props) {
  const empty = !collection.resources.length
  const demo = collection.sample && included.some((item) => item.id.startsWith('example-herbs-'))
  const questions =
    demo && included.length === 12
      ? prompts
      : [
          'Give me an overview of the sources',
          ...included.slice(0, 2).map((resource) => 'Tell me about ' + resource.title.slice(0, 96)),
        ]
  const icons = [BookOpen, Droplets, Scale]

  return (
    <div className="welcome">
      {demo ? (
        <img className="herbs" src={herbs} alt="" />
      ) : (
        <div className="book">
          <BookOpen />
          <Sparkles />
        </div>
      )}
      <div className="heading">{collection.name}</div>
      {included.length ? (
        <>
          <div className="intro">
            {demo
              ? 'Try asking a question about these sample sources.'
              : 'Ask a question about ' + plural(included.length) + ' in this collection.'}
          </div>
          <div className="prompts">
            {questions.map((question, i) => {
              const Icon = icons[i]
              return (
                <button key={i} onClick={() => ask(question)}>
                  <Icon />
                  <span>{question}</span>
                  <ArrowUpRight />
                </button>
              )
            })}
          </div>
        </>
      ) : (
        <>
          <div className="intro">
            {empty
              ? 'Add a Reddit thread, an export or your own writing.'
              : 'No sources match the current scope.'}
          </div>
          <button className="primary" onClick={empty ? add : scope}>
            <Plus />
            {empty ? 'Add sources' : 'Edit scope'}
          </button>
        </>
      )}
    </div>
  )
}
