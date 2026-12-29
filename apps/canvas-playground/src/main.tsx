import {
  createEditor,
  localStorageCameraStore,
  type Editor,
  type Persistence,
} from "@veyra/canvas-core";
import { Canvas, reactAdapter, useHistory, useTool } from "@veyra/canvas-react";
import { Profiler, StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { IndexeddbPersistence } from "y-indexeddb";
import * as Y from "yjs";
import "@fontsource-variable/caveat";
import { sketchbook } from "./sketchbook.js";
import { seed } from "./seed.js";
import "./styles.css";
import { boxType, noteType, type BoxData } from "./types.js";
import { awareness, awarenessOf, type AwarenessApi } from "@veyra/canvas-core/awareness";

/**
 * Query parameters:
 *   ?stress=5000&strokes=2000   seed that many items and strokes
 *   ?db=name                    persist in IndexedDB under that name (seeds only when empty)
 *   ?hud=0                      hide the stats line
 *   ?aware=1                    awareness: items push each other aside; frames hold boxes
 */
const params = new URLSearchParams(location.search);
const stress = Number(params.get("stress") ?? 0);
const strokes = Number(params.get("strokes") ?? 0);
const demo = !stress && !strokes;
// Keep existing local boards and their saved camera on the original database.
async function defaultBoard() {
  const databases = await indexedDB.databases?.().catch(() => []);
  return databases?.some((db) => db.name === "playground:inkwake") ? "inkwake" : "veyra";
}
const dbName = params.get("db") ?? (demo ? await defaultBoard() : null);
const aware = params.get("aware") === "1";

const perf = { commits: 0, ready: false };
declare global {
  interface Window {
    __canvas: { editor: Editor; perf: typeof perf; aware: AwarenessApi | undefined };
  }
}

const doc = new Y.Doc();
let idb: IndexeddbPersistence | null = null;
const editor = createEditor({
  doc,
  types: [noteType, boxType],
  adapter: reactAdapter,
  camera: localStorageCameraStore(`playground:camera:${dbName ?? "mem"}`),
  plugins: aware
    ? [
        awareness({
          container: (it) => it.type === "box" && (it.data as Partial<BoxData>).frame === true,
        }),
      ]
    : [],
  ...(dbName
    ? {
        persistence: (d: Y.Doc): Persistence => {
          idb = new IndexeddbPersistence(`playground:${dbName}`, d);
          return { whenSynced: idb.whenSynced, destroy: () => idb?.destroy() };
        },
      }
    : {}),
});
window.__canvas = { editor, perf, aware: awarenessOf(editor) };

async function load(): Promise<void> {
  if (editor.persistence) await editor.persistence.whenSynced;
  if (editor.store.size === 0) {
    if (stress || strokes) seed(editor, stress, strokes);
    else sketchbook(editor);
    if (!localStorage.getItem(`playground:camera:${dbName ?? "mem"}`))
      if (demo)
        editor.commands.fitContent({
          animate: false,
          maxZoom: 1.35,
          insets: { top: 55, bottom: 95 },
        });
      else editor.camera.set({ x: 40, y: 40, z: 1 });
  }
  // First paint: the frame after the first items are in the DOM.
  const wait = () =>
    requestAnimationFrame(() => {
      if ((editor.view?.stats.mounted ?? 0) > 0) {
        performance.mark("canvas:first-paint");
        performance.measure("canvas:open", "canvas:start", "canvas:first-paint");
        perf.ready = true;
      } else wait();
    });
  wait();
}

editor.on("open", ({ id }) => {
  const note = editor.store.get<{ text: string }>(id);
  if (note?.type !== "note") return;
  const text = window.prompt("Edit note", note.data.text);
  if (text?.trim()) editor.store.update(id, { data: { text: text.trim() } });
});

const TOOLS = [
  ["select", "Select", "V"],
  ["draw", "Draw", "D"],
  ["erase", "Erase", "E"],
  ["pan", "Pan", "H"],
] as const;

function Toolbar() {
  const tool = useTool();
  const { canUndo, canRedo } = useHistory();
  return (
    <nav className="toolbar" aria-label="Tools">
      {TOOLS.map(([id, name, key]) => (
        <button
          key={id}
          type="button"
          aria-pressed={tool === id}
          onClick={() => editor.tools.set(id)}
          title={`${name} (${key})`}
        >
          {name}
        </button>
      ))}
      <span className="sep" />
      <button
        type="button"
        onClick={() => {
          const text = window.prompt("New note")?.trim();
          if (text)
            editor.createItems([{ type: "note", ...editor.viewportCenter(), data: { text } }]);
        }}
      >
        Add note
      </button>
      <button type="button" onClick={() => editor.commands.fitContent()}>
        Fit
      </button>
      <button type="button" disabled={!canUndo} onClick={() => editor.history.undo()}>
        Undo
      </button>
      <button type="button" disabled={!canRedo} onClick={() => editor.history.redo()}>
        Redo
      </button>
    </nav>
  );
}

function App() {
  return (
    <Profiler id="canvas" onRender={() => perf.commits++}>
      <Canvas editor={editor} label="Playground canvas" className="canvas">
        {demo && (
          <header>
            <strong>Veyra</strong>
            <span>Double-click a note to edit</span>
          </header>
        )}
        <Toolbar />
      </Canvas>
    </Profiler>
  );
}

addEventListener("keydown", (e) => {
  if (
    e.metaKey ||
    e.ctrlKey ||
    e.altKey ||
    (e.target as Element).closest("input,textarea,[contenteditable]")
  )
    return;
  const t = TOOLS.find(([, , key]) => key.toLowerCase() === e.key);
  if (t) editor.tools.set(t[0]);
  if (e.key === "f") editor.commands.fitContent();
});

// Stats line, written straight to the DOM so it never causes a React commit.
if (params.get("hud") === "1" || (!demo && params.get("hud") !== "0")) {
  const hud = document.createElement("div");
  hud.className = "hud";
  document.body.append(hud);
  let frames = 0,
    last = performance.now();
  const tick = () => {
    frames++;
    const now = performance.now();
    if (now - last >= 500) {
      const s = editor.view?.stats;
      hud.textContent = `${Math.round((frames * 1000) / (now - last))} fps · ${editor.store.size} items · ${s?.mounted ?? 0} mounted · ${s?.lod ?? "-"} · z ${editor.camera.get().z.toFixed(2)} · ${perf.commits} commits`;
      frames = 0;
      last = now;
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

createRoot(document.getElementById("root") as HTMLElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
void load();
