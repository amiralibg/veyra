import { inkFromPoints, type Editor } from "@veyra/canvas-core";

/** All the marks on the opening board are editable canvas items. */
export function sketchbook(editor: Editor) {
  const note = (x: number, y: number, text: string, scale = 1) => ({
    type: "note",
    x,
    y,
    scale,
    data: { text },
  });
  function stroke(points: number[][], color: string, size = 3) {
    const ink = inkFromPoints(
      points.map(([x, y]) => ({ x: x!, y: y!, p: 0.5 })),
      { color, size, pressure: false },
    );
    return { type: "ink", ...ink, data: { ...ink.data } };
  }
  const blue = "#a5afff",
    peach = "#efbc92";
  const oval = Array.from({ length: 86 }, (_, i) => {
    const a = (i / 80) * Math.PI * 2 - 1.85;
    return [
      185 + 172 * Math.cos(a) + 3 * Math.sin(a * 4),
      157 + 133 * Math.sin(a) + 4 * Math.cos(a * 3),
    ];
  });
  editor.createItems([
    stroke(oval, blue, 2.4),
    note(67, 74, "Field notes", 1.58),
    note(70, 150, "take the long way\nbring the little camera"),
    stroke(
      [
        [64, 142],
        [149, 134],
        [212, 135],
        [245, 139],
      ],
      blue,
    ),
    stroke(
      [
        [346, 94],
        [390, 54],
        [432, 54],
        [457, 67],
      ],
      peach,
    ),
    stroke(
      [
        [442, 46],
        [459, 68],
        [433, 70],
      ],
      peach,
    ),
    note(476, 40, "Saturday", 1.28),
    note(478, 98, "meet by the river\njust after sunrise"),
    note(377, 282, "What catches your eye?", 1.12),
    stroke(
      [
        [376, 334],
        [440, 328],
        [510, 334],
        [595, 330],
        [646, 334],
      ],
      peach,
    ),
    stroke(
      [
        [530, 204],
        [535, 241],
        [507, 265],
      ],
      blue,
    ),
    stroke(
      [
        [508, 247],
        [505, 267],
        [528, 258],
      ],
      blue,
    ),
  ]);
  editor.history.clear();
}
