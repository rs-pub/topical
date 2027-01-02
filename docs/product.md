# Topical product brief

**Point at something online, choose what belongs in the conversation, then ask questions.** It should feel as ordinary as attaching a document to a chat. A web address can lead to years of posts, replies and pages from different authors. The product helps a person decide where that body of material ends.

The central product decision is **scope**. Retrieval, indexing, storage and model choice are implementation details. Evaluate an improvement by whether authors can predict, inspect and change what an answer can draw on.

## Two stages

1. **The author is the current priority.** Start at a guide, profile or page. Inspect the candidates and follow promising links. Decide which writers, communities, sites and individual passages belong. Test those boundaries in conversation, refine them and reuse them when the material changes.
2. **The reader journey comes later.** A reader should also be able to point at something online and immediately chat, with a simpler version of the same choices available as needed. Opening a collection curated by an author is another useful entry point. The existing offline file demonstrates distribution. Defer designing the full reader experience until the author can reliably define and verify scope.

## A fictional example

Imagine a balcony gardener who keeps a short planting guide and answers questions in several communities. Some replies explain how to keep pots from drying out. Others discuss storing the harvest. The gardener wants a conversation about growing herbs, with a few trusted contributors and no recipes.

A reader might ask “How do I water basil?” and follow up with “How often should I do that?” They should be able to inspect the comments behind both answers. If they ask for a local garden center’s opening hours and the sources say nothing about that, the answer should make the gap clear.

The [sample collection](../src/sample.ts) uses invented posts, comments, authors and community names. Try limiting it to one author, then switch to the other list and inspect which sources qualify.

## Product decisions

**Start with Reddit and keep the underlying concepts general.** A Reddit author should be able to collect their substantial posts and comments, including material outside a single subreddit. Use the same workflow for web pages. Chrome capture is one way to supply material. A collection should remain useful without the extension. Users should never need to know about model training, embeddings or indexing to define a collection.

**Let the material reveal the choices.** Authors often discover the boundaries of a collection by inspecting what was found. Start from a guide, a username, a capture or a file. Group candidates by the properties that matter for that source. Show examples, counts and the effect of changing a selection. Let authors inspect excluded items too.

**Make the scope repeatable.** The long-term preference is a living collection. Ingest again using the saved inputs and rules. A collection stays static when refresh is off. Keep the last usable version if ingestion fails. A workflow that asks authors to review every addition, edit and deletion would add substantial complexity. The owner chose repeatable ingestion over that workflow.

**Keep the reader experience simple.** The desired endpoint is something the author can share from their guide that opens directly into a conversation. Account-free reading is valuable. An answer should identify its sources and make uncertainty apparent. The current shareable artifact is a file. Public hosting, identity and billing are open decisions.

## Current author workflow

Imports open a draft. Add another source, examine a linked page, inspect candidate text and change the name or rules in any order. Discovering a link never requests it. A candidate excluded from chat can still lead the author to a useful page. Choosing a suggested link fills the address field. The author requests that page explicitly and reviews the expanded set.

**Apply & chat** saves all candidates and both lists in the author's browser so excluded material can be reconsidered. Only the included subset enters retrieval. **Cancel** drops the entire provisional change. A later refresh repeats the connected requests with saved rules, without a review queue for individual changes.

## How scope must behave

A **resource** is one attributable piece of writing. A **collection** holds candidate resources plus the author's choices. **Scope** determines which of those resources can contribute to new answers and shared copies.

For every category with inclusion and exclusion lists, show two radio choices **with their contents visible**. The author should see the active choice, the inactive choice, each list's selections, the number of qualifying sources under either choice and the effect on newly discovered values. The inactive list is read-only and stays saved. Switching modes never inverts, clears or merges the lists.

| Active choice | If Alice is checked | If the list is empty | New author Bob |
| --- | --- | --- | --- |
| Include only these authors | Alice passes | Nobody passes | Excluded |
| Include all except these authors | Alice fails | Everyone passes | Included |

The same name can exist in both saved lists. Exactly one list participates in evaluation. **There is no precedence rule.** Plain wording matters because even experienced engineers misread combinations of positive and negative rules.

Within one category a match against any active list entry counts. Across categories every applicable filter must pass. Consider an author who includes only Alice and Bob, restricts the community to r/balcony_herbs and chooses comments only. A post by Alice in r/pantry_notes passes the author check and fails both the community and type checks. The preview should explain both failures. A question mentioning Alice cannot expand the allowed set.

In V1 each list filter starts in “include all except” with an empty list. Missing authors, subreddits, domains and web folders have explicit choices in mixed collections. Domains match exact hosts. A folder combines the host with the first directory, so help.example.org/docs/ and iam.example.org/docs/ are distinct. One page can supply several sections. Individual source rules use IDs. The minimum word count independently removes short replies. Applying a scope starts a fresh conversation. Earlier chats can retain their original quotes. A shared reader must contain only the selected material from the author's library.

## What exists and where it should lead

| Area | Current capability | Direction or open question |
| --- | --- | --- |
| Reddit | Public username, subreddit or thread request, account ZIP/CSV, Reddit JSON, reviewed Chrome captures and suggested links | Make it easier to follow long chains of related comments and inspect their context |
| Web content | Public HTTPS pages where the browser permits access, linked page suggestions, pasted text, Markdown or Chrome captures | Explore deeper paths and bounded site discovery with explicit author control |
| Curation | Review before saving, author, subreddit, type, word count, exact domain, folder and individual sources with exclusion reasons | Make it easy to verify choices across larger sets and understand new candidates |
| Updates | Manual refresh for connected Reddit listings and web pages. Other inputs can be imported again | Repeat ingestion on a schedule where access permits. A browser capture still requires a user action |
| Conversation | English passage search, optional local generation, previous-question context and inspectable citations | Improve retrieval and follow-ups while preserving the evidence boundary |
| Distribution | An offline HTML reader with Excerpts mode. Importing it into local Topical enables local AI | A durable share link with low-friction conversational access. Hosting and operating costs remain unresolved |

## Design questions for future discovery

The following are proposals for evaluating future work. They are not commitments to a particular data structure or release.

- **Discovery, traversal and inclusion have different consequences.** A guide might link to Bob's reply, which links to Alice's authoritative explanation. The author may want to find Alice's explanation while keeping Bob's advice out of answers. Track where candidates came from. A link alone grants neither permission to fetch nor permission to include.
- **A reply may need context.** “Only after the last frost” makes little sense without the question. Consider retaining a parent relationship and letting the author approve context explicitly. Until such a policy exists, excluded text stays out of model inputs and exports.
- **Access varies by source.** If server retrieval fails, preserve the user's work and offer a capture, file or paste. Chrome can read material already rendered in the user's session. Keep the user in control of what is transferred. A capture of a partial thread should never imply complete coverage.
- **Evaluate access methods separately from scope.** Reddit’s [Devvit](https://developers.reddit.com/) is worth evaluating for an in-Reddit experience. Check current permissions, data use and hosting rules before assuming an app can read linked material or run inference. A local, user-directed browser tool could also supply an adapter where permitted. The current Playwright scripts exercise Topical in tests. Keep the same review and scope rules for every input method.
- **Sharing and updates need distinct explanations.** Downloaded copies cannot inherit later edits or removals. A future hosted reader needs a clear policy for updates, permissions, deleted material and who pays for inference.

## A useful end-to-end check

1. Import a thread with two authors. Add a second source containing a unique fact. Verify both can be found in the draft. Check that cancelling leaves the previous collection intact, then repeat and apply.
2. Exclude the second source through scope. Inspect why it failed. Switch modes twice and confirm the saved selections survive.
3. Ask about the unique fact in a new chat. Check retrieved passages and model inputs as well as the displayed answer. The excluded text must be absent.
4. Reimport a known Reddit ID and a new author. Check deduplication and the active mode's prediction for the newcomer.
5. Share the collection. Open the copy as a reader, ask a follow-up and inspect a citation. Check the exported data for excluded writing and private chat history.

See the [engineering guide](engineering.md) for implementation boundaries and the [README](../README.md) for setup.
