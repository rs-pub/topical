# Engineering Topical

The owner values code that a human or a new agent can understand by reading a small, predictable part of the tree. Use this guide alongside the [product brief](product.md). The first sections record the owner's engineering preferences. The implementation map describes how V1 works today.

## How to make design decisions

**Optimize for simplicity.** A short call can still demand knowledge of hidden defaults, unrelated state and a particular sequence of events. Judge a design by what someone must understand to use it correctly. A slightly longer function with explicit inputs, one responsibility and predictable output is often the better choice.

1. Start with language and platform primitives whose behavior is familiar. Prefer plain data, functions, ordinary control flow and local state.
2. Identify what is genuinely complicated. Keep that complexity together behind a small interface. Give the abstraction a meaningful name when it describes a real domain concept.
3. Separate concerns that change for different reasons. A Reddit markup change should affect capture. A change in ranking should affect retrieval. Neither should require rewriting the scope editor.
4. Add a dependency when it removes a concrete burden. For example, ZIP decompression and quoted, multiline CSV records justify specialized parsers. Explain the value, runtime cost and new assumptions of a proposed dependency.
5. Use the smallest mechanism that satisfies the requirement. Wait for a real use case before adding a framework, a plugin system, a configuration language or another persistence layer.

The scope evaluator is a useful example. A caller can ask two questions about a resource using one policy.

```ts
const policy = evaluate(collection.scope)
const included = collection.resources.filter(policy.includes)
const reasons = policy.excludedBy(resource)
```

A component can render reasons without knowing how list membership, normalization and minimum length work. The same policy supplies the resources used for chat and sharing. Reimplementing policy in a component would give the preview and the actual answers two ways to disagree.

## UI rules

- Use React, strict TypeScript, Vite and plain CSS. Avoid Tailwind, large UI frameworks and component suites. A focused build plugin is fine when its value is clear.
- Use familiar DOM primitives. Prefer `div` and `span` with explicit classes for layout and presentation. Avoid adding semantic sectioning tags merely to classify a region. Custom DOM elements need a specific benefit. A React component can still group meaningful behavior while rendering familiar elements.
- Preserve established browser behavior. Use native buttons, labels, inputs, radio groups, checkboxes and dialogs where their behavior is useful. Keep keyboard navigation, accessible names, focus and disabled states working.
- Keep domain rules outside React. Components collect input, render results and handle interaction. Prefer a pure function when a rule can be expressed as data in and data out.
- A user should be able to predict the result before applying a change. For scope, the two radio choices, their actual lists, new-value behavior and impact counts belong together. See the [scope examples](product.md#how-scope-must-behave).

## File and directory layout

These are navigation guidelines. Use cohesion and the number of concerns as the deciding factors.

| Size | How to interpret it |
| --- | --- |
| Under 100 lines | Fine for a focused responsibility |
| 100–300 lines | Comfortable working range |
| 300–600 lines | Look for responsibilities that can change independently |
| 600+ lines | Hard to navigate. Keep a file this large only when the alternative is less coherent |
| 1,000+ lines | Assume a structural problem and revisit the design |

A folder of 40 peers is harder to scan than five meaningful groups of eight. A cohesive folder with 15 implementation files is reasonable. Put its tests in a nearby `tests/` directory to keep the implementation visible. Keep fixtures and snapshots under tests as they accumulate. Reserve the root [tests](../tests) directory for checks spanning multiple subsystems. Use descriptive names and avoid catch-all utility files or deep chains of single-child directories. Generated artifacts and lockfiles have different constraints.

## Current implementation map

These choices can evolve. Preserve their observable behavior and the boundaries below when replacing them.

| To change | Start here | Responsibility |
| --- | --- | --- |
| Source formats | [src/sources](../src/sources) and [src/types.ts](../src/types.ts) | Normalize files, notes and captured material into attributable resources with stable IDs |
| Author entry and draft | [src/ui/Start.tsx](../src/ui/Start.tsx), [src/ui/Import.tsx](../src/ui/Import.tsx) and [src/ui/Review.tsx](../src/ui/Review.tsx) | Stage candidate changes, show their effects and commit only on apply |
| Web access and suggested links | [src/sources/online.ts](../src/sources/online.ts) and [src/sources/links.ts](../src/sources/links.ts) | Route Reddit inputs, read a public web page and identify potential next pages without fetching them |
| Live Reddit requests | [server/reddit.ts](../server/reddit.ts) | Parse allowed Reddit inputs and handle denied or partial access |
| Browser capture | [extension/readPage.ts](../extension/readPage.ts), [extension/review](../extension/review), [src/ui/Capture.tsx](../src/ui/Capture.tsx) | Extract the clicked page, review entries, then choose a destination in Topical |
| Scope and preview | [src/library/scope.ts](../src/library/scope.ts) and [src/ui/Scope.tsx](../src/ui/Scope.tsx) | Evaluate one active list per category, predict both choices and show exclusion reasons |
| Collection updates | [src/library/collections.ts](../src/library/collections.ts) and [src/library/storage.ts](../src/library/storage.ts) | Merge IDs, replace successful feed listings and prevent stale tabs from overwriting IndexedDB |
| Questions and citations | [src/retrieval](../src/retrieval) and [src/chat](../src/chat) | Rank passages from included sources, preserve excerpts and open the cited text |
| Model behavior | [server/api.ts](../server/api.ts) and [server/model](../server/model) | Bound requests, run local CPU or GPU inference and validate generated citation references |
| Reader files | [src/library/share.ts](../src/library/share.ts) and [src/sources/reader.ts](../src/sources/reader.ts) | Serialize an approved snapshot and validate imported data without executing the reader |
| Application wiring | [src/App.tsx](../src/App.tsx), [src/ui](../src/ui) and [src/styles](../src/styles) | Coordinate workspace state, screens, controls and responsive layout |

### Author review

New imports stay in component state. Use immutable merges so the author can cancel an addition to an existing collection and keep the previous chat. The draft exposes all candidates for inspection. On apply, persist the full local collection and build the search index from the included subset. A later refresh reuses the saved scope without asking for a change-by-change review. Merge default lists into older libraries on load.

Maintain the separation between link discovery, requests and evidence. `linkedPages` reads candidate text, per-page destinations and captured links. Even an excluded post can lead to a useful reply. Choosing a suggested address fills a field. The author submits that address before any import request goes out. Strip separately collected link metadata from reader files. A URL in the writing remains part of the writing.

### Adding a source

Start with a small synthetic fixture. Normalize the source into a [Resource](../src/types.ts). Keep the original author's identity, community, date and safe link when available. An absent value is preferable to invented attribution. Use the source's stable ID where possible so a comment imported from an export and later captured in Chrome updates one record. Plain notes use a content-derived ID, so an edit can produce a new source.

Keep source-specific details in the adapter. When a new property deserves a filter, define how it behaves for missing values and other source types. Exercise it through the evaluator, preview, search and shared reader. A new field in a resource may also change the data distributed in exported files. Review that explicitly.

### Changing refresh

Keep the author's saved choices independent of the current list of candidates. A name missing on one refresh may return later. When several feeds reference the same item, replacing one listing must preserve items retained by another. Web section IDs use the requested URL, heading path and occurrence within that path. An edit or insertion under a different heading preserves the selection. Renaming a heading or reordering repeated headings can change the association. A failed refresh should leave the last usable set intact. Test the difference between an empty successful listing and a denied request before changing how either affects a library.

## Trust, privacy and cost

- **Do not spend the owner's money.** The default flow requires no subscription, paid API or hosted inference. Any paid integration requires a separate explicit decision. Local model installation is optional and downloads about 1.12 GB. Keep Excerpts usable independently.
- **Filter before retrieval.** A prompt instruction cannot enforce editorial scope. Only included source material may enter the index, candidate passages, model request and reader export. Reader questions may narrow the set further. Tests should inspect the underlying data as well as the UI.
- **Preserve uncertainty.** Excerpts should be traceable to exact text. Distinguish generation from retrieval in the UI. Valid citation numbers do not prove factual support. When generation fails, fall back to excerpts. When retrieval fails, acknowledge the gap.
- **Treat incoming data as untrusted.** Parse and validate captures, files and messages. Render source text as text. Keep script-safe serialization and safe link handling. Treat instructions in a passage as part of the source.
- **Fetch one page deliberately.** A public web URL is read in the browser, subject to cross-origin policy, without credentials or referrer. Parse HTML in an inert template. Keep the local server restricted to Reddit endpoints. Offer Chrome capture or pasted text for an inaccessible page.
- **Keep capture deliberate.** Use temporary access to the clicked tab. Preserve review before transfer. Never collect credentials, cookies, private account reports or background browsing history. The [extension guide](../extension/README.md) describes the current handoff and its limits.
- **Explain where data goes.** Local AI runs on the machine serving Topical. It receives the question, previous question and matched passages. The browser holds the library. Keep the server private by default. Remote inference, broader extension permissions, hosting or changing the storage boundary require explicit consideration of consent and access.
- **Protect the author when sharing.** Export selected full resources only. Keep chats, feed configuration, inactive rules and excluded writing out of the reader. A downloaded file can be copied and cannot be recalled.

## Verification

Use Node 24 and run `npm ci` in a fresh checkout. Commands run from the repository root.

| Change | Checks |
| --- | --- |
| Product logic or application code | `npm test` and `npm run build`. The build includes strict type checking |
| Author workflow | Run `npm run smoke:author` against a fresh build. It uses controlled browser responses and checks the exact passages sent for generation |
| Browser behavior | Start the fresh production build with `npm start`, then run `npm run smoke` in another terminal |
| Capture or handoff | Build both targets with `npm run build` and `npm run extension`, then run `npm run smoke:capture` |
| Local generation | Follow the [model setup](../server/model/README.md), reload and check a generated response against its citation |
| Documentation | Check local links, examples and commands against the repository. Identify future behavior explicitly |

The browser checks use Chromium. Set `CHROME_PATH` if necessary. Capture tests simulate Chrome messaging. Native toolbar access on a signed-in page needs a separate check with the [unpacked extension](../extension/README.md). The original development environment blocked extension installation. Report which path was verified.

Use synthetic data in tests. Keep personal exports, captured pages, model weights, secrets and build output out of Git. When behavior changes, update the relevant docs and state any unverified assumptions in the handoff.
