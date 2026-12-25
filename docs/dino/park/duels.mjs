// Shared by the fair server and its pixel renderer. No client-supplied scores or landing positions.
export function fairKey(kind, cup) {
  return kind + (kind === "rings" || kind === "bolas" ? "V2" : "") + (cup ? "Cup" : "");
}

// Each peg stores bottom then top. One interception per player, including in the cup.
export function ringField(cup, random = Math.random) {
  const values = [3, 1, 2, 1, 3, 2, 2, 1];
  if (cup)
    for (let i = 7; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [values[i], values[j]] = [values[j], values[i]];
    }
  return { values, pegs: values.map(() => []), steals: [1, 1] };
}
export function ringScores(field) {
  const frame = [0, 0];
  field.pegs.forEach((stack, i) => {
    const owner = stack.at(-1);
    if (owner !== undefined)
      frame[owner] += field.values[i] + (field.pegs[(i + 1) % 8].at(-1) === owner ? 2 : 0);
  });
  return frame;
}
export function placeRing(field, i, side) {
  if (!Number.isInteger(i) || i < 0 || i > 7) return null;
  const stack = field.pegs[i],
    steal = stack.length === 1 && stack[0] !== side;
  if (stack.length === 2 || (steal && !field.steals[side])) return null;
  const pegs = field.pegs.slice(),
    steals = field.steals.slice();
  pegs[i] = [...stack, side];
  if (steal) steals[side]--;
  return { values: field.values, pegs, steals };
}

// One time base for the moving sight and the authoritative landing. A costlier
// target is a narrower opening. Changing targets never resets the swing.
export function ringWindow(t, peg) {
  return (t.cup ? 0.46 : 0.59) - (t.field.values[peg] - 1) * 0.045;
}
export function ringSweep(t) {
  return t.cup ? 2.12 : 1.74;
}
export function ringDrift(t, at) {
  const phase = (at - t.lock) * ringSweep(t);
  return Math.cos(phase) * (t.step % 2 ? -1 : 1);
}
export function castRing(t, peg, at, side) {
  const next = placeRing(t.field, peg, side);
  if (!next || !Number.isFinite(at) || at < t.lock) return null;
  const drift = ringDrift(t, at);
  const hit = Math.abs(drift) <= ringWindow(t, peg);
  return { drift, hit, field: hit ? next : t.field };
}

// Vertical position of the ladder at contact, not at release.
export const flightTime = 0.68;
export function barY(t, rung, at) {
  return 58 + 45 * rung + (t.cup ? 10 * Math.sin((at - t.begin) * 2.6 + t.offset) : 0);
}
export function bolaLaunch(t, at) {
  const pair = Math.floor(t.step / 2);
  const phase = t.offset + pair * 2.4 + (at - t.lock) * (t.cup ? 2.35 + pair * 0.24 : 1.8 + pair * 0.13);
  return {
    phase,
    x: 81 + 10 * Math.sin(phase),
    y: 155 + 10 * Math.cos(phase),
    target: 103 - 73 * Math.sin(phase),
  };
}
export function bolaPose(shot, f) {
  const angle = shot.phase + Math.PI * (0.5 + 4 * f);
  return {
    x: shot.x + (218 - shot.x) * f,
    y: shot.y + (shot.target - shot.y) * f - 156 * f * (1 - f),
    dx: 16 * Math.cos(angle),
    dy: 16 * Math.sin(angle),
  };
}
export function castBola(t, at, side) {
  const shot = bolaLaunch(t, at),
    { dy } = bolaPose(shot, 1);
  const bar = Math.max(0, Math.min(2, Math.round((shot.target - barY(t, 0, at + flightTime)) / 45)));
  const gap = shot.target - barY(t, bar, at + flightTime);
  const hit = Math.abs(gap) <= Math.abs(dy) - 1;
  const perfect = hit && Math.abs(gap) <= 4;
  const prior = t.masks[side],
    mask = hit ? prior | (1 << bar) : prior;
  const set = mask === 7 && prior !== 7;
  return {
    ...shot,
    before: prior,
    bar: hit ? bar : -1,
    gap,
    mask,
    set,
    perfect,
    value: hit ? 3 - bar + Number(perfect) + (set ? 5 : 0) : 0,
  };
}
export function blockX(t, time) {
  const { min, max, round } = Math;
  let phase = max(0, time - t.lock) * (1.32 + min(1.28, 0.068 * t.blocks.length));
  if (t.blocks.length > 8) phase += 0.04 * Math.sin(phase * 2 + t.blocks.length * 0.6);
  if (t.cup) phase = phase * 1.11 + 0.05 * Math.sin(phase * 2 + t.blocks.length);
  // Reduce speed near the centre so a 30 Hz display samples the precision window.
  const u = Math.cos(phase);
  return (t.blocks.length % 2 ? -1 : 1) * round(68 * u * (0.75 + 0.25 * u * u));
}
// Each contact must support the centre of mass of all cubes above it.
export function unstableJoint(blocks) {
  const { max, min } = Math;
  let sum = 0,
    mass = 0;
  for (let index = blocks.length - 1; index > 0; index--) {
    const [x, size, weight = 1] = blocks[index];
    const [below, width] = blocks[index - 1];
    mass += weight;
    sum += x * weight;
    const centre = sum / mass;
    const left = max(x - size / 2, below - width / 2);
    const right = min(x + size / 2, below + width / 2);
    if (left >= right) return { index, dir: x < below ? -1 : 1, pivot: x, miss: true };
    if (centre <= left || centre >= right)
      return { index, dir: centre <= left ? -1 : 1, pivot: centre <= left ? left : right };
  }
  return null;
}
export function landingAt(t, time) {
  const x = blockX(t, time),
    centre = t.blocks.at(-1)[0],
    aim = x + (t.drift || 0);
  const perfect = Math.abs(aim - centre) <= (t.cup ? 3 : Math.max(3, 5 - t.blocks.length * 0.12));
  const landing = perfect ? centre : aim;
  const weight = t.cup && t.blocks.length % 4 === 0 ? 2 : 1;
  const candidate = [...t.blocks, [landing, 36, weight]];
  return { x, landing, perfect, candidate, slip: unstableJoint(candidate) };
}
