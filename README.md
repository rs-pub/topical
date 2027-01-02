# Topical

Point at a guide, page or Reddit profile. See what was found, decide which parts can inform answers and test your choices in a cited conversation. Topical runs locally. You can try the fictional balcony herb guide without a Reddit account.

## Project context for contributors and coding agents

Start with [AGENTS.md](AGENTS.md), the [product brief](docs/product.md) and the [engineering guide](docs/engineering.md). They capture the reasoning behind the project, the rules to preserve and the distinction between shipped behavior and future plans.

If your local agent does not load repository instructions automatically, give it this prompt and append your task.

> Read AGENTS.md, docs/product.md and docs/engineering.md before making changes. Inspect the current implementation and tests for the task. Preserve the author's scope rules and local, no-cost workflow. Treat proposed features as background. Verify your changes and tell me what remains untested.

## Run locally

Use Node.js 24 and npm. From the repository root run

```sh
npm ci
npm run build
npm run model
npm start
```

Open [Topical on localhost](http://127.0.0.1:3000). No API key or subscription is required. The server listens on loopback by default. Keep it private. There is no authentication or multi-user isolation.

- **Local AI** generates cited answers on the server CPU by default. For Vulkan acceleration run `TOPICAL_GPU=vulkan npm start`. The optional `npm run model` step downloads a checksum-verified 1.12 GB Qwen2.5 1.5B Instruct model from Hugging Face into `models/`. Allow 2–3 GB of free memory. See [model details](server/model/README.md).
- **Excerpts** returns matching passages immediately. Skip the model download to use this mode alone. You can also open the built `dist/index.html` directly in a browser that allows local files. Direct file mode supports imports, curation and sharing. Start the server for live Reddit requests and generative answers.

## Start with a link

1. On the first screen, enter a Reddit username, subreddit (such as `r/gardening`), thread URL or public HTTPS page. For an existing workspace choose **New collection**. Use **Try the sample guide** on the first screen to practice with fictional posts and comments.
2. Choose **Review scope**. Open any source to read its text and include or exclude it directly. Use **Add source** to bring in more material. When Topical finds links in the writing, **Explore** shows destinations and where they were found. Pick one to fill the address field, then choose **Review scope** to request that page. Each link is a separate decision.
3. Name the collection and choose your filters. For example, **Authors → Include only these authors** restricts a thread to your writing. **Domains** treats each subdomain separately. **Folders** distinguishes the first directory on each web host. **Sources** lets you pick individual posts, comments or sections. Every active filter must pass. The two radio choices show how many sources each would include.
4. Check the **Included** and **Excluded** previews. On a small screen tap the count to open Sources. **Cancel** discards the whole draft. **Apply & chat** saves all candidates and both lists in this browser. Only included material can inform new answers. Reopen **Scope** to change your mind.

### What the link importer can read

- Reddit requests go through the local server. It can request up to 100 recent profile entries, up to 100 posts from a subreddit’s default listing, or a single thread listing, including Reddit share links. It cannot expand hidden replies or sign in. Reddit sometimes blocks public requests. Use Chrome capture or your account export in that case.
- Other pages are requested directly by the browser without cookies or referrer. Import one HTML, plain text or Markdown page up to 3 MiB. Headings split the text into sources. Sites that block cross-origin requests or render their content with JavaScript may require **Topical Capture** or **Paste text**.
- Topical suggests HTTPS links found in candidate writing, including excluded items. It never crawls the suggestions. Suggested links and page citations omit query strings and fragments. For refresh, the original web address you enter, including its query string, is saved locally. Avoid private or signed links. Check the text itself for private details.

## Capture an open page in Chrome

Use [Topical Capture](extension/README.md) to review the Reddit posts and comments already loaded in your tab. Pick an author or check individual entries. On other sites, highlight a passage or capture the article. Open selected material directly in local Topical, or save JSON to import later. The extension uses temporary access to the clicked tab. It needs no Reddit credentials.

## Try your own Reddit history

1. Request a [Reddit account data export](https://www.reddit.com/settings/data-request). Choose **Import files** on the first screen or under **New collection**. Select the ZIP, or select both `posts.csv` and `comments.csv`. The importer only reads those two files from the archive and discards IP fields. An absent account name appears as **Me**.
2. Choose **Review scope**. Set a minimum word count to skip short replies. For example, choose **Subreddits → Include only these subreddits** and check the communities to include. The alternative list stays visible and retains its choices. The Sources panel shows what qualifies and why other entries were excluded. Choose **Apply & chat**.
3. Ask a question. Try “Give me an overview” or “What does u/pottingbench say about wind?” in the sample. Click a citation to inspect its highlighted passage. The composer switches between Local AI and Excerpts.
4. **Share → Download offline reader** makes a single HTML file that includes the full text and metadata of every selected resource. Only share material you can redistribute. Excluded resources, author chat history and model weights are omitted. Readers can ask questions offline in Excerpts mode. For local AI they can import the HTML as a collection using **Import files**. Only open HTML files from trusted sources.

You can also use a saved Reddit JSON listing, paste writing or import text and Markdown. Each file import accepts up to 64 MiB, including expanded CSV data.

## Storage, updates and accuracy

- The library, filter lists and chats live in IndexedDB in this browser profile and origin. Keep your original files. Clearing site data removes the library. If another tab saves the library first, reload the stale tab before continuing. Browser policies for storage on file URLs vary.
- Use the refresh icon in **Sources** for connected Reddit listings and web pages. It repeats the original requests and reapplies your filters. A web section keeps its identity across edits and reordering when its heading path is unique and unchanged. Renaming a heading creates a new identity. Repeated identical headings are numbered in page order. The last collection is preserved if a request fails. A refresh can restore a manually removed item. Reimporting a Reddit export updates matching IDs and adds new entries. Edited plain text is a new source. Changes don't rewrite existing chats or previously downloaded readers.
- Matching uses English words and ranks short passages in memory. Paraphrases can miss. A follow-up uses the previous question for context. In Local AI mode only the question, previous question and retrieved passages go to the Topical server. There is no training step. Model output can be wrong even with valid citations. Check the passages. Missing or invalid generated citations and slow or busy model requests fall back to Excerpts.
- The standalone reader holds chats in memory only. Anyone who has the file can read the included material. The sample text and names are invented for demonstration.

## Development

`npm run dev` builds the standalone reader template and starts Vite. Restart it after changing the template. `npm test` runs the TypeScript tests with the Node test runner. `npm run build` checks types and bundles the app and fonts into one file.

Run `npm run smoke:author` after building to check draft review, link discovery, mobile preview, cancellation, refresh and the actual passages sent to a simulated model. It uses controlled pages and requires no live website.

With a fresh production build running via `npm start`, run `npm run smoke` in a second terminal. It tests citations, follow-ups, persistence, ZIP import, scope switching, sharing and the offline mobile reader. It also exercises the real CPU model when installed. Set `CHROME_PATH` if Chromium is elsewhere than `/usr/bin/chromium`.

The code separates source adapters in [src/sources](src/sources), scope and persistence in [src/library](src/library), search in [src/retrieval](src/retrieval), and local inference in [server/model](server/model). Add new sources by normalizing them into the [Resource type](src/types.ts).
