// Same deterministic courses on the server and in the browser. Coordinates are canvas pixels.
export const trials = {
  rope: [1045, 1240],
  golf: [2082, 950],
  stage: [1536, 320],
};
// Integer seeds are shared by the canvas and the replay verifier.
export function courseRandom(seed) {
  let state = seed >>> 0;
  return (n) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return Math.floor((state / 4294967296) * n);
  };
}
export function courseDay(time = Date.now()) {
  return Math.floor((time + 21600000) / 86400000);
}
export function courseKey(kind, day) {
  return kind === "stage" ? kind : kind + (day ? "Day" + day : "Free");
}
export function courseSeed(kind, day) {
  return (Math.imul(day, 2654435761) ^ (kind === "rope" ? 6781 : 23531)) >>> 0;
}

function ropeBoard(seed) {
  const pick = courseRandom(seed),
    holes = [],
    rings = [];
  // A spine through both bonus rings is constructed before the hazards.
  const side = pick(2) ? 1 : -1,
    goal = pick(5) - 2;
  let x = 0;
  const spine = [0];
  for (const [top, target] of [
    [4, side * (1 + pick(2))],
    [10, -side * (1 + pick(2))],
    [14, goal],
  ]) {
    for (let y = spine.length; y <= top; y++) {
      const possible = [x - 1, x, x + 1].filter(
        (q) => Math.abs(q) <= 3 && Math.abs(q - target) <= top - y,
      );
      x = possible[pick(possible.length)];
      spine.push(x);
    }
    if (top < 14) rings.push([target, top]);
  }
  for (let y = 1; y < 14; y++) {
    const available = [-3, -2, -1, 0, 1, 2, 3].filter((x) => x !== spine[y]);
    const count = y === 1 ? 1 : 2 + Number(y % 3 === 0);
    for (let i = 0; i < count; i++) {
      const col = available.splice(pick(available.length), 1)[0];
      holes.push([col, y]);
    }
  }
  // Prevent the straight-up shortcut even when the random obstacles favour it.
  if (!holes.some(([x]) => x === 0)) holes.push([0, 4]);
  return { x: 0, y: 0, goal, holes, rings, falls: 0, bonus: 0 };
}
export function ropeTime(a, ms) {
  return Math.max(1, ms - a.bonus);
}
export function pull(a, d) {
  if (!Number.isInteger(d) || d < 0 || d > 3 || a.done || a.reset) return;
  const x = a.x + [-1, 0, 1, 0][d],
    y = a.y + (d === 3 ? -1 : 1);
  if (Math.abs(x) > 3 || y < 0 || y > 14) return;
  a.x = x;
  a.y = y;
  if (a.holes.some(([u, v]) => x === u && y === v)) {
    a.falls++;
    a.reset = true;
  } else if (x === a.goal && y === 14) a.done = true;
  else {
    const i = a.rings.findIndex(([u, v]) => x === u && y === v);
    if (i >= 0) {
      a.rings.splice(i, 1);
      a.bonus += 400;
    }
  }
  return true;
}

// Each of three vertical partitions has a guaranteed 44+ px gate. The lanes
// before, between and after them are wide enough for a turn from either side.
function golfBoard(seed) {
  const pick = courseRandom(seed),
    theme = pick(3),
    walls = [],
    gates = [],
    sand = [];
  const fromTop = pick(2) === 1,
    mirror = pick(2) === 1;
  const side = (n) => (mirror ? 288 - n : n);
  const layout = pick(4);
  const start = fromTop ? 40 + pick(48) : 133 + pick(48);
  const pin = pick(2) ? 42 + pick(44) : 135 + pick(44);
  for (let j = 0; j < 3; j++) {
    const x = side(77 + 67 * j + pick(13) - 6);
    const high = (j % 2 === 0) !== fromTop;
    const gap = 46 + pick(16);
    const offset = pick(3) === 0 ? 0 : 18 + pick(24);
    const top = high ? 15 + offset : 205 - gap - offset;
    // On the island courses one or two partitions allow a choice of routes.
    const island = (layout === 1 && j === 1) || (layout === 2 && j !== 1) || (layout === 3 && j === 2);
    if (island) {
      const start = 63 + pick(20),
        end = 140 + pick(18);
      walls.push([x - 4, start, 8, end - start]);
      gates.push([x, high ? (15 + start) / 2 : (205 + end) / 2]);
    } else {
      if (top > 15) walls.push([x - 4, 15, 8, top - 15]);
      if (top + gap < 205) walls.push([x - 4, top + gap, 8, 205 - top - gap]);
      gates.push([x, top + gap / 2]);
    }
    if (j !== 2)
      sand.push([side(110 + 67 * j + pick(9) - 4), 70 + pick(81), 12 + pick(6), 17 + pick(12)]);
  }
  return { layout, theme, x: side(37), y: start, pin: [side(251), pin], walls, gates, sand, shots: 0 };
}
export const golfHz = 200;
export function onSand(a, x, y) {
  return a.sand.some(([u, v, rx, ry]) => ((x - u) / rx) ** 2 + ((y - v) / ry) ** 2 <= 1);
}
// Direction in tenths of a degree, power as a percentage. Simulate in small
// substeps to keep fast rebounds and the visible guide on the same trajectory.
export function stroke(a, angle, power) {
  if (
    !Number.isInteger(angle) ||
    Math.abs(angle) > 1800 ||
    !Number.isInteger(power) ||
    power < 1 ||
    power > 100 ||
    a.done
  )
    return;
  let speed = power * 5.6,
    rad = (angle * Math.PI) / 1800;
  let vx = Math.cos(rad) * speed,
    vy = Math.sin(rad) * speed;
  const frames = [];
  a.shots++;
  a.bounces = 0;
  for (let i = 0; i < 480; i++) {
    for (let j = 0; j < 2; j++) {
      a.x += vx / 240;
      a.y += vy / 240;
      for (const [x, y, w, h] of a.walls) {
        const dx = a.x - Math.max(x, Math.min(x + w, a.x)),
          dy = a.y - Math.max(y, Math.min(y + h, a.y));
        const len = Math.hypot(dx, dy);
        if (len >= 4 || !len) continue;
        const u = dx / len,
          v = dy / len;
        a.x += u * (4 - len);
        a.y += v * (4 - len);
        const dot = vx * u + vy * v;
        if (dot < 0) {
          vx -= 1.82 * dot * u;
          vy -= 1.82 * dot * v;
          a.bounces++;
        }
      }
      if (a.x < 19 || a.x > 269) {
        a.x = Math.max(19, Math.min(269, a.x));
        vx *= -0.83;
        a.bounces++;
      }
      if (a.y < 19 || a.y > 201) {
        a.y = Math.max(19, Math.min(201, a.y));
        vy *= -0.83;
        a.bounces++;
      }
      if (Math.hypot(a.x - a.pin[0], a.y - a.pin[1]) < 7.5 && Math.hypot(vx, vy) < 190) {
        [a.x, a.y] = a.pin;
        a.done = true;
        break;
      }
    }
    frames.push([a.x, a.y]);
    if (a.done || Math.hypot(vx, vy) < 3) break;
    const drag = onSand(a, a.x, a.y) ? 0.956 : 0.984;
    vx *= drag;
    vy *= drag;
  }
  return frames;
}
export function scoreSheet(seed = 0) {
  const pick = courseRandom(seed);
  const notes = [];
  let time = 1800;
  // Four sixteen-beat phrases. Introduce offbeats, then two-note chords.
  const phrase = [
    [0, 1, 2, 3, 2, 1, 0, 2],
    [3, 1, 0, 2, 1, 2, 3, 0],
    [0, 2, 3, 1, 2, 0, 1, 3],
    [3, 2, 0, 1, 0, 3, 1, 2],
  ];
  for (let section = 0; section < 4; section++) {
    const beat = [590, 515, 465, 420][section];
    const mirror = seed && pick(2) ? 3 : 0;
    const shift = seed ? pick(4) * 2 : 0;
    for (let j = 0; j < 16; j++) {
      const lane = phrase[section][(j + shift) % 8] ^ (j >= 8 ? 3 : 0) ^ mirror;
      notes.push({ lane, time, section, pulse: j });
      if (section >= 2 && j % 4 === 3) notes.push({ lane: lane ^ 2, time, section });
      if ((section > 0 && j % 4 === 1) || (section === 3 && j % 4 === 2))
        notes.push({ lane: lane ^ 1, time: time + Math.round(beat / 2), section });
      time += beat;
    }
  }
  return notes;
}
export function trialState(kind, seed = 0) {
  if (kind === "stage")
    return { notes: scoreSheet(seed), hits: 0, perfect: 0, combo: 0, best: 0, score: 0 };
  return kind === "rope" ? ropeBoard(seed) : golfBoard(seed);
}
export function beat(a, ms, lane) {
  for (const n of a.notes)
    if (!n.result && ms > n.time + 130) {
      n.result = -1;
      a.combo = 0;
    }
  if (lane === undefined) return;
  const n = a.notes.find((n) => n.lane === lane && !n.result && Math.abs(ms - n.time) <= 130);
  if (!n) {
    a.combo = 0;
    a.score = Math.max(0, a.score - 90);
    return -1;
  }
  n.result = Math.abs(ms - n.time) <= 58 ? 2 : 1;
  a.hits++;
  if (n.result === 2) a.perfect++;
  a.best = Math.max(a.best, ++a.combo);
  a.score += (n.result === 2 ? 150 : 80) + Math.min(20, a.combo) * 3;
  return n.result;
}
