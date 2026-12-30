---
description: Checklist for adding a new utility or module to stream-chain
---

# Add a New Module

Follow these steps when adding a new utility function or module.

## Utility function (e.g., `src/utils/foo.js`)

1. Create `src/utils/foo.js` with the implementation.
   - ESM. Start with `// @ts-self-types="./foo.d.ts"`, and export both `export default foo;` and `export {foo};`.
   - No runtime dependencies — only import from `node:` or other `src/` modules.
   - Return a function suitable for use in `chain()`.
   - Use special values from `src/defs.js` (`none`, `stop`, `many`, `flushable`) as needed.
2. Create `src/utils/foo.d.ts` with hand-written TypeScript declarations.
   - Keep the `.js` and `.d.ts` files in sync.
3. Create `tests/<bucket>/test-foo.js` with automated tests (tape-six, ESM):
   - What the test imports decides its folder. A test that needs `node:*`, or `tests/helpers.js`, which imports it, goes in `tests/node/`. One that needs a Web Streams adapter goes in `tests/web/`. Any other goes in `tests/core/`.
   - Import the utility from `../../src/utils/foo.js`. In `tests/core/`, drive it with `runChain()` from `../web-helpers.js`.
   - Test normal operation, edge cases, and interaction with `chain()`.
4. If the module has a `.d.ts`, add typing tests to an existing `tests/node/test-typings-*.ts` file or create a new one.
   - Verify typed usage patterns compile and run correctly.
     // turbo
5. Run the new test: `node tests/<bucket>/test-foo.js`
6. Create `wiki/utils.md` entry or a separate wiki page with usage documentation.
7. Add a link in `wiki/Home.md` under the appropriate section.
8. Update `ARCHITECTURE.md` — add the utility to the project layout tree.
9. Update `llms.txt` and `llms-full.txt` with a description and example.
10. Update `AGENTS.md` if the architecture quick reference needs updating.
    // turbo
11. Verify: `npm test`
    // turbo
12. Verify: `npm run ts-check`, `npm run js-check`, and `npm run ts-test`
    // turbo
13. Verify: `npm run lint`

## Top-level module (e.g., `src/foo.js`)

1. Create `src/foo.js` with the implementation.
   - ESM. Start with `// @ts-self-types="./foo.d.ts"`, and export both `export default foo;` and `export {foo};`.
   - No runtime dependencies.
2. Create `src/foo.d.ts` with hand-written TypeScript declarations.
3. If the module should be re-exported from `src/index.js`:
   - Add `export {foo} from './foo.js';` to both `src/index.js` and `src/index.d.ts`.
4. Create `tests/<bucket>/test-foo.js` with automated tests.
   - Pick the folder as in step 3 of the utility checklist.
5. If the module has a `.d.ts`, add typing tests to an existing `tests/node/test-typings-*.ts` file or create a new one.
   // turbo
6. Run the new test: `node tests/<bucket>/test-foo.js`
7. Create a wiki page (e.g., `wiki/foo.md`) with usage documentation.
8. Add a link in `wiki/Home.md`.
9. Update `ARCHITECTURE.md` — add to project layout and dependency graph.
10. Update `llms.txt` and `llms-full.txt`.
11. Update `AGENTS.md` if the architecture quick reference needs updating.
    // turbo
12. Verify: `npm test`
    // turbo
13. Verify: `npm run ts-check`, `npm run js-check`, and `npm run ts-test`
    // turbo
14. Verify: `npm run lint`
