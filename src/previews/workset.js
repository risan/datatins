import { clamp, COLORS, ease, text, turn } from '../lib/draw.js';

const MOVES = [
  { id: '0043', frames: 2, name: 'Squat' },
  { id: '0652', frames: 2, name: 'Pull-up' },
  { id: '0085', frames: 2, name: 'Deadlift' },
  { id: '1160', frames: 6, name: 'Burpee' },
];
const EACH = 4.8;
const firstOf = (move) => MOVES.slice(0, move).reduce((sum, { frames }) => sum + frames, 0);

// The moves of Workset, there and back.
export const images = MOVES.flatMap(({ id, frames }) =>
  Array.from({ length: frames }, (_, frame) => `/moves/${id}-${frame}.webp`),
);
export const seconds = MOVES.length * EACH;
export const still = 0.6;

export function draw({ ctx, w, h, time, pictures }) {
  const { index, share, alpha } = turn(time, MOVES.length, EACH);
  const { frames, name } = MOVES[index];
  const steps = frames === 2 ? 4 : frames;
  const position = Math.min(share * steps, steps - 0.001);
  const step = Math.floor(position);
  const frame = step % frames;
  const next = Math.min(step + 1, steps - 1) % frames;
  const blend = ease((position - step - 0.8) / 0.2);
  const side = h + 8;
  const x = w - side - 6;

  for (const [at, opacity] of [
    [frame, 1],
    [next, blend],
  ]) {
    const picture = pictures[firstOf(index) + at];

    if (picture) {
      ctx.globalAlpha = clamp(alpha) * opacity;
      ctx.drawImage(picture, x, -4, side, side);
    }
  }

  ctx.globalAlpha = alpha;
  text(ctx, name, 16, 32, { size: 20, weight: 700, color: COLORS.ink });
  ctx.globalAlpha = 1;

  for (let dot = 0; dot < MOVES.length; dot += 1) {
    ctx.fillStyle = dot === index ? '#b2361f' : '#c8c2b5';
    ctx.fillRect(16 + dot * 14, h - 20, 10, 3);
  }
}
