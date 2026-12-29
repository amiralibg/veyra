# Inkwake

An infinite sketchbook for handwritten notes and freehand ink. Pan, zoom, draw and rearrange ideas. The example board stays in your browser using IndexedDB.

## Run locally

Use Node.js 26 and pnpm 12. Run `pnpm install --frozen-lockfile`, then `pnpm dev`. Open http://localhost:5180. Double-click a note to edit, press D to draw, V to select and F to fit. Add `?db=another-book` to start another local board.

## Build with it

- [Canvas core](packages/canvas-core) contains the framework-independent editor, Yjs document, ink, selection, history and spatial index.
- [React bindings](packages/canvas-react) render your own item types on the canvas.
- [Playground](apps/canvas-playground) provides editable examples, handwritten typography and a performance suite.

The packages retain their original workspace names for compatibility. Use them locally within the workspace. Run `pnpm typecheck`, `pnpm test` and `pnpm build` to check changes.

MIT licensed. The playground uses Caveat via Fontsource under the SIL Open Font License.
