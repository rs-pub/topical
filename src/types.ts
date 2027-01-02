export type Resource = {
  id: string
  title: string
  text: string
  kind: 'post' | 'comment' | 'note'
  author?: string
  subreddit?: string
  url?: string
  date?: string
  links?: string[]
}

export type Citation = { resourceId: string; excerpt: string }
export type Answer = { text: string; citations: Citation[] }

export type Facet = 'author' | 'subreddit' | 'kind' | 'source' | 'domain' | 'folder'
export type Selection = { mode: 'only' | 'except'; only: string[]; except: string[] }
export type Scope = Record<Facet, Selection> & { minWords?: number }
export type Turn = Answer & { question: string; engine: 'AI' | 'Excerpts' }
export type Chat = { id: string; turns: Turn[]; updated: number }
export type Feed = { source: string; ids: string[]; links?: string[] }
export type Collection = {
  id: string
  name: string
  sample?: boolean
  resources: Resource[]
  scope: Scope
  chats: Chat[]
  feeds: Feed[]
}
