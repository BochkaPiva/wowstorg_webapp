import type { Character } from "./pet";

// Hand-set pixel rows. Coordinates are in the avatar's 80 × 96 sprite space.
// Each colour becomes one SVG path so the same face fits all head poses.
export function portrait(
  base: string,
  shadow: string,
  character: Character | null,
  closed: number,
  expression: "sad" | "sleep" | "calm" | "grin",
  crest: boolean,
) {
  const colours: Record<string, string> = {
    k: "#300d3f",
    b: base,
    s: shadow,
    h: "#ffffff",
    w: "#fff9e9",
    f: "#ff86b2",
    p: "#eb3d79",
    r: "#9c245c",
    v: character === "girl" ? "#cc5492" : "#704085",
    d: "#4c1f64",
    l: "#fff1ff",
    g: "#e8d7ff",
  };
  const paths: Record<string, string[]> = {};
  function strip(c: string, x: number, y: number, width: number, h = 1) {
    if (width <= 0) return;
    (paths[c] ??= []).push(
      "M" + x + " " + y + "h" + width + "v" + h + "h-" + width + "Z",
    );
  }
  function draw(x: number, y: number, rows: string[], reflect = false) {
    rows.forEach((row, i) => {
      for (const m of row.matchAll(/([a-z])\1*/g)) {
        const w = m[0].length,
          start = x + (m.index ?? 0);
        strip(m[1], reflect ? 80 - start - w : start, y + i, w);
      }
    });
  }

  if (crest) {
    draw(27, 9, [
      "...........kkkk",
      "..........kkkkkk",
      ".........kkkbbkkk",
      ".kkkk...kkbbbbbbkk...kkkk",
      "kkkkkk.kkbbssssbbkk.kkkkkk",
      "kkbbkkkkbbssssssbbkkkkbbkk",
      "kksssbkbbssssssssbbkbssskk",
      ".kksssssssssssssssssssskk",
      "..kksssssssssssssssssskk",
    ]);
  }
  // Outlines are horizontal spans, mirrored about the centre.
  const edge = [
    27, 24, 22, 21, 20, 19, 18, 18, 17, 17, 17, 17, 17, 17, 18, 18, 18, 17, 16,
    15, 15, 14, 14, 14, 14, 14, 14, 15, 15, 16, 17, 19, 21, 24, 28, 33,
  ];
  const bands = Array.from({ length: 60 }, () => Array<string>(80).fill("."));
  function paint(row: number, x: number, to: number, c: string) {
    for (let i = x; i < to; i++) bands[row][i] = bands[row][79 - i] = c;
  }
  for (let i = 0; i < edge.length; i++) {
    const x = edge[i],
      y = i + 17;
    paint(y, x, 40, "k");
    if (i >= 2 && i < edge.length - 2) {
      const inner = Math.max(edge[i - 2], edge[i + 2], x + 2);
      paint(y, inner, 40, "s");
      if (i < edge.length - 5) paint(y, inner + (i > 6 ? 2 : 0), 40, "b");
    }
  }
  paint(18, 36, 40, "k");
  paint(19, 34, 40, "k");
  paint(20, 36, 40, "b");
  for (const [y, x] of [
    [22, 20],
    [23, 19],
    [24, 18],
    [25, 18],
    [26, 17],
  ])
    paint(y, x, x + 2, "k");
  bands[17].fill(".", 34, 46);
  const layers: string[] = [];
  function commit() {
    layers.push(
      ...Object.entries(paths).map(
        ([c, d]) => '<path fill="' + colours[c] + '" d="' + d.join("") + '"/>',
      ),
    );
    for (const c in paths) delete paths[c];
  }
  commit();
  draw(
    0,
    0,
    bands.map((row) => row.join("")),
  );
  commit();
  draw(20, 19, [
    ".......lllllll",
    ".....lllllll",
    "....lll",
    "...lll",
    "..ll",
    ".ll",
    ".l",
  ]);
  draw(24, 20, ["....hh", "..hhh"]);
  commit();
  const eye = [
    ".....kkkkkk....",
    "...kkkkkkkkkk..",
    "..kkwwwwwwwkkk.",
    ".kkwwwwwwwwwkk.",
    ".kwwwwkkkkkkwkk",
    "kkwwwkkkkkkkkwk",
    "kkwwwkwhhhkkkkk",
    "kkwwwkwhhhwkkkk",
    "kkwwwkwhhhwkkkk",
    "kkwwwkkwwwkkkkk",
    "kkwwkkkkkkkkkkk",
    "kkwwkkkkkkkhhkk",
    ".kwwkkkkkkkhhkk",
    ".kkwkvvkkkkvvkk",
    "..kkkvvvvvvvvk.",
    "...kkkddddddkk.",
    ".....kkkkkkk...",
  ];
  for (const right of [false, true]) {
    if (closed === 2 || (!right && closed === 1)) {
      draw(
        21,
        31,
        [".kk........kk", "..kk......kk.", "..kkkk..kkkk.", "....kkkkkk..."],
        right,
      );
    } else {
      draw(21, 23, eye, right);
      if (character === "girl")
        draw(
          19,
          22,
          ["...kk", "....kk", "kk..kkk", ".kk...k", "..kkk", "...kk"],
          right,
        );
      if (character === "boy") draw(24, 20, ["..kkkkk", "kkk...kk"], right);
      if (expression === "sad")
        draw(
          26,
          20,
          ["........kk", "......kkkk", "....kkkk..", "kkkkkk...."],
          right,
        );
    }
  }
  commit();
  for (const right of [false, true]) {
    draw(
      16,
      36,
      [
        "..................ssssss",
        "...........sssssssbbbbbb",
        "........sssbbbbbbbbbbbbb",
        "......ssbbbbbbbbbbbbbbbb",
        ".....sbbbbbbbbbbbbbbbbbb",
        "....sbbbbbbbbbbbbbbbbbbb",
      ],
      right,
    );
    if (character === "girl")
      draw(
        17,
        39,
        [".ff..ff", "fhffffff", "fffffff", ".fffff", "..fff", "...p"],
        right,
      );
    else draw(17, 41, [".fffff", "ffffff", "..fff"], right);
    if (character === "boy") draw(18, 39, [".k..k", "...k"], right);
    strip("d", right ? 43 : 35, 39, 2, 2);
  }
  commit();
  if (expression === "grin") {
    draw(28, 42, [
      "kkkk................kkkk",
      ".kkkkkkkkkkkkkkkkkkkkkk.",
      "..kkwwkkkkkkkkkkkkwwkk..",
      "...kkwkkkkkkkkkkkkwkk...",
      "....kkkkkrrrrrrkkkkk....",
      ".....kkkppppppppkkk.....",
      "......kkkffppppkkk......",
      "........kkkkkkkk........",
      "..........kkkk..........",
    ]);
  } else if (expression === "sad") {
    draw(34, 44, ["...kkkkkk...", "..kkkkkkkk..", "kkk......kkk"]);
  } else {
    draw(32, 43, [
      "kk............kk",
      ".kkk........kkk.",
      "...kkkkkkkkkk...",
      ".....kkkkkk.....",
    ]);
  }
  commit();
  return '<g stroke="none" transform="scale(5)">' + layers.join("") + "</g>";
}
