# Topical Capture for Chrome

Capture the writing you can already read in your own browser. No Reddit login or password is needed by Topical. The extension reads the current page when you click its icon.

## Install

1. Extract the extension ZIP to a folder you can keep. If building from source instead, use Node 24, run `npm ci` followed by `npm run extension` from the repository root, and use `extension/dist`.
2. Open `chrome://extensions`, turn on **Developer mode**, choose **Load unpacked**, and select the folder containing `manifest.json`.
3. Pin **Topical Capture** from Chrome’s extensions menu. A managed browser may prohibit unpacked extensions.

## Capture a discussion

1. In Chrome, open a Reddit discussion. Expand the replies you care about. Clear any text selection if you want the entire loaded discussion.
2. Click **Topical Capture**. Review each entry in the new tab. Use **Select by author** to keep just your own posts and comments, or check individual items. Check the visible link destinations shown with each entry. Uncheck **Include visible link destinations** to omit that extra metadata. URLs written in the text remain part of the text.
3. Choose **Open in Topical** to send the checked entries to the local app running at `http://127.0.0.1:3000/`. Choose a new or existing collection, then **Review scope**. Check the included sources and choose **Apply & chat**. Use the newly opened tab for further changes. Matching Reddit IDs update in place.
4. Alternatively choose **Save JSON** and use **Import files** on the first screen, in **New collection**, or under **Sources → Add** in any current Topical build. This also works with the standalone HTML version and needs no server. The saved JSON file is plain text.
5. **Explore** in scope review shows suggested links. Pick a destination to request it, or open a linked thread in Chrome and capture it into the same collection. Topical’s scope filters still apply.

For a single quote on a website, highlight the text first. Without a selection on a non-Reddit page the extension looks for the first article or main content area. A selection is saved as a note with a source link. For attribution by Reddit author, use discussion capture.

## Boundaries

- The extension uses only Chrome’s `activeTab` and `scripting` permissions. It has no persistent host permissions, cookie access, scheduled crawling, or model provider. It makes no requests to the source site. Login walls, unloaded replies and inaccessible pages stay inaccessible.
- Capture reads the top document. Reddit markup varies. Entries can be missing, clipped or missing attribution. Review the results, and use a text selection if a layout is unsupported. The capture limit is 1,000 entries or roughly one million characters. Up to 100 visible HTTPS destinations per entry accompany full-page captures. Highlighted selections only carry the selected text and page attribution.
- Review the page title, text and link paths for sensitive data before sending. Query strings and fragments are dropped from source links. Use only material you have permission to copy. Close the review tab to discard it.
- The click handler holds the capture in service worker memory for up to 20 seconds until the review tab retrieves it. For direct import, only the local app can request the selected data with a one-use random ticket valid for 12 seconds. The ticket is in the URL fragment. Captured text stays out of URLs and never goes to a model during capture. Local AI later uses matched passages when you ask questions.

## Verification

Build the main app with `npm run build` and the extension with `npm run extension`. Run `npm run smoke:capture` to test synthetic pages and the built UI in Chromium with simulated extension messages. For a native check, use **Load unpacked**, capture a selection and a Reddit thread, verify both the JSON and direct paths, and click a citation in Topical.
