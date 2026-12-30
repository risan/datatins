// Small helpers that the moving pictures share. Each picture is a function of the time only, so it can stop anywhere.
export const TAU = Math.PI * 2;
export const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));
export const mix = (from, to, share) => from + (to - from) * share;
export const ease = (share) => {
  const s = clamp(share);

  return s * s * (3 - 2 * s);
};

// The height of the two lines of words at the bottom of a map. No part of a map lies behind them.
export const WORDS = 56;

export const COLORS = {
  indigo: '#2e3a8c',
  night: '#1a2152',
  cream: '#f3f1ec',
  ink: '#1b1a17',
  orange: '#dc9a66',
  brown: '#8e4e24',
  teal: '#2d7a80',
  plum: '#9a3e6c',
};

/** Splits the time into turns: which one it is, how far it is, and how visible its text should be. */
export function turn(time, count, seconds) {
  const position = time / seconds;
  const index = Math.floor(position);
  const share = position - index;

  return {
    index: index % count,
    next: (index + 1) % count,
    share,
    alpha: clamp(Math.min(share * seconds, (1 - share) * seconds) / 0.35),
  };
}

/** Writes words. With `max`, words that are wider get a smaller size. Returns the width. */
export function text(
  ctx,
  words,
  x,
  y,
  { size = 12, weight = 500, color = COLORS.cream, align = 'left', mono = false, max } = {},
) {
  const font = (pixels) =>
    mono
      ? `400 ${pixels}px "Fragment Mono", monospace`
      : `${weight} ${pixels}px "Schibsted Grotesk Variable", sans-serif`;
  ctx.font = font(size);
  const { width } = ctx.measureText(words);
  const shrink = max ? Math.min(1, max / width) : 1;

  if (shrink < 1) {
    ctx.font = font(size * shrink);
  }

  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(words, x, y);

  return width * shrink;
}

/** Places a map of Indonesia in the top right corner of a box, and returns a function from [longitude, latitude] to [x, y]. */
export function indonesia({ x, y, w, h }, [west, east, south, north] = [95, 141.1, -11.1, 6.1]) {
  const scale = Math.min(w / (east - west), h / (north - south));
  const left = x + w - (east - west) * scale;
  const top = y;

  return (longitude, latitude) => [left + (longitude - west) * scale, top + (north - latitude) * scale];
}

export function outline(ctx, outlines, place) {
  ctx.beginPath();

  for (const ring of outlines) {
    for (let at = 0; at < ring.length; at += 2) {
      const [x, y] = place(ring[at], ring[at + 1]);

      if (at === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    }

    ctx.closePath();
  }
}
