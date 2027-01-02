import type { Capture } from '../src/sources/capture.ts'
import type { Resource } from '../src/types.ts'

export type Result = Capture | { error: string }

// Chrome serializes this function into an isolated world in the clicked tab.
// It must remain self-contained. Do not inspect form values or hidden page state.
export function readPage(): Result {
  const title = document.title.trim() || location.hostname
  const url = location.origin + location.pathname
  const limit = 1_000_000
  const large = { error: 'This page is too large. Highlight a smaller passage and try again.' }
  // Keep visible destinations separate from the text. The review tab shows
  // the author exactly which paths would accompany a capture.
  function pageLinks(root?: HTMLElement | null) {
    const links = new Set<string>()
    if (!visible(root ?? null) || !root) return
    for (const anchor of root.querySelectorAll<HTMLAnchorElement>('a[href]')) {
      if (!visible(anchor) || !anchor.innerText.trim()) continue
      const link = URL.parse(anchor.href)
      if (!link || link.username || link.password || link.protocol !== 'https:') continue
      const path = link.origin + link.pathname
      if (path !== url && path.length <= 2048) links.add(path)
      if (links.size >= 100) break
    }
    return links.size ? [...links] : undefined
  }
  function article(text: string, root?: HTMLElement | null): Result {
    if (text.length > limit) return large
    if (!text) return { error: 'Highlight the text you want on the page, then click Topical again.' }
    return {
      format: 'topical-capture-v1',
      title,
      items: [{ title, kind: 'note', text, url, links: pageLinks(root) }],
    }
  }
  const selection = window.getSelection()
  if (document.activeElement?.closest('input,textarea,[contenteditable=true],[role=textbox]'))
    return { error: 'Click outside the text field, select published text and try again.' }
  if (selection && !selection.isCollapsed) return article(selection.toString().trim())

  function visible(node: HTMLElement | null): node is HTMLElement {
    return (
      !!node &&
      node.getClientRects().length > 0 &&
      getComputedStyle(node).visibility === 'visible' &&
      !node.closest('[hidden],[aria-hidden=true],[inert],.collapsed')
    )
  }
  function bodyText(node: HTMLElement | null) {
    if (!visible(node) || node.querySelector('textarea,[contenteditable=true],[role=textbox]')) return ''
    return node.innerText.trim()
  }
  if (!/(^|\.)reddit\.com$/i.test(location.hostname)) {
    const root =
      document.querySelector<HTMLElement>('article') ??
      document.querySelector<HTMLElement>('main,[role=main]')
    return article(bodyText(root), root)
  }

  const entries = new Map<string, Resource>()
  const selector = 'shreddit-post,shreddit-comment,shreddit-profile-comment,.thing.link,.thing.comment'
  let length = 0
  for (const block of document.querySelectorAll<HTMLElement>(selector)) {
    const post = block.matches('shreddit-post,.thing.link')
    const prefix = post ? 't3_' : 't1_'
    const find = (css: string) =>
      Array.from(block.querySelectorAll<HTMLElement>(css)).find((el) => el.closest(selector) === block) ??
      null
    const attr = (...names: string[]) => names.map((name) => block.getAttribute(name)).find(Boolean) ?? ''
    const id = attr('thingid', 'data-fullname', 'id').replace(/^(?:thing_)?t[13]_/, '')
    if (!/^[a-z0-9]+$/i.test(id)) continue
    const body = find(
      post
        ? '[slot="text-body"],[id$="-post-rtjson-content"],.usertext-body .md'
        : '[slot="comment"],[slot="comment-body"],[id$="-comment-rtjson-content"],.usertext-body .md',
    )
    const text = bodyText(body)
    const postTitle = attr('post-title') || bodyText(find('[slot="title"],a.title'))
    if (!text && (!post || !postTitle || !visible(block))) continue
    if (/^\[(deleted|removed)\]$/i.test(text)) continue
    const link = attr('permalink', 'data-permalink') || find('a.bylink,a.comments')?.getAttribute('href')
    let permalink = ''
    if (link) {
      try {
        const parsed = new URL(link, location.origin)
        if (/(^|\.)reddit\.com$/i.test(parsed.hostname))
          permalink = 'https://www.reddit.com' + parsed.pathname
      } catch {
        /* A missing link does not invalidate visible text. */
      }
    }
    const parent =
      block.closest('shreddit-post') ??
      (location.pathname.includes('/comments/') ? document.querySelector('shreddit-post') : null)
    const postId = attr('postid') || parent?.id
    if (!permalink && (post || (postId && /^(t3_)?[a-z0-9]+$/i.test(postId)))) {
      permalink =
        'https://www.reddit.com/comments/' +
        (post ? id : postId!.replace(/^t3_/, '')) +
        (post ? '/' : '/_/' + id + '/')
    }
    const author = attr('author', 'data-author') || bodyText(find('a.author'))
    const sub =
      attr('subreddit-prefixed-name', 'subreddit-name', 'data-subreddit') ||
      permalink.match(/\/r\/([\w-]+)/i)?.[1] ||
      location.pathname.match(/^\/r\/([\w-]+)/i)?.[1] ||
      parent?.getAttribute('subreddit-prefixed-name')
    const key = prefix + id
    const label = post ? postTitle || title : text.split('\n')[0].slice(0, 90)
    const links = text ? pageLinks(body) : undefined
    length += text.length + label.length + (links?.join('').length ?? 0)
    if (length > limit || entries.size >= 1000) return large
    entries.set(key, {
      id: key,
      title: label,
      links,
      text: text || postTitle,
      kind: post ? 'post' : 'comment',
      author: author.replace(/^u\//i, '') || undefined,
      subreddit: sub?.replace(/^r\//i, ''),
      url: permalink || undefined,
      date: attr('created', 'created-timestamp') || undefined,
    })
  }
  if (!entries.size)
    return {
      error:
        'No visible Reddit entries recognized. Expand a thread or highlight text, then click Topical again.',
    }
  return { format: 'topical-capture-v1', title, items: [...entries.values()] }
}
