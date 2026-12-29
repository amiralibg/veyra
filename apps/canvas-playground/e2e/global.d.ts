import type { Editor } from "@veyra/canvas-core";
import type { AwarenessApi } from "@veyra/canvas-core/awareness";

declare global {
  interface Window {
    __canvas: {
      editor: Editor;
      perf: { commits: number; ready: boolean };
      aware: AwarenessApi | undefined;
    };
  }
}
