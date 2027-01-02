# Working on Topical

This is the entry point for any coding agent or contributor. No prior conversation, hosted workspace or provider-specific tools are required.

## Read first

1. [Product brief](docs/product.md) explains the owner’s problem, the scope rules, current capabilities and future direction.
2. [Engineering guide](docs/engineering.md) records design preferences, the implementation map, data boundaries and verification steps.
3. [README](README.md) covers setup and usage. For relevant work, also read [Chrome capture](extension/README.md) or [local inference](server/model/README.md).

Topical’s product is control over what a conversation can draw from. Prioritize the author who points at a source, reviews what was found, sets repeatable boundaries and tests them in chat. Keep the underlying model and retrieval replaceable. Reddit is the first source. Leave the simplified reader workflow for a later phase. The balcony herb garden sample is fictional.

## Rules to carry into every change

- Prefer explicit, familiar primitives. Hide necessary complexity behind small interfaces. Keep parsing, scope evaluation and retrieval independent of React.
- Use strict TypeScript, React, Vite and plain CSS. Use classes on familiar DOM primitives for structure and native controls for interaction. Avoid Tailwind, heavyweight frameworks and custom DOM elements without a concrete benefit.
- Favor focused files, typically 100–300 lines or shorter. Reconsider structure around 600 lines. Group files by responsibility and nest subsystem tests under `tests/`.
- Keep new imports provisional until the author applies their choices. Discover links without requesting them. Refresh only connected sources, using the saved rules.
- Each list filter has one active radio choice. Preserve and show both lists with their effects. Never combine them through precedence. Apply every applicable filter before retrieval, generation and sharing.
- Do not spend the owner's money. Preserve the local, no-key path. Treat imports as untrusted data. Keep credentials and private account reports out of capture. Do not publish personal content or send it to a remote model without explicit authorization.
- Treat future ideas in the product brief as context. Implement the requested change and keep unrelated choices open.

## Working locally

Check the working tree and preserve existing edits. Use Node 24 and npm. Run `npm ci` in a fresh checkout. Run `npm test` and `npm run build` for code changes. Use the [verification matrix](docs/engineering.md#verification) for browser, extension, model and documentation work.

Start each focused change on a small branch off the latest `main`. Commit and push that branch to GitHub frequently, at each coherent, verified milestone. Confirm the remote branch contains the latest commit before handing off. Report a blocked push promptly. Respect the repository-local Git identity. Verify both author and committer before publishing. Keep personal email addresses out of commits.

Report what changed, which paths were exercised and any remaining uncertainty. Keep these instructions and the two guides aligned when the owner changes a decision.
