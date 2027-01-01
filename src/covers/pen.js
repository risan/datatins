// What the covers share. A cover is 1200 by 750 units and draws itself from the time alone, so the loop closes exactly,
// and the picture at 0 seconds is also the still one.
export const WIDTH = 1200;
export const HEIGHT = 750;

export const COLORS = {
  night: '#15173a',
  indigo: '#2e3a8c',
  sky: '#b9c1f6',
  cotton: '#f3e8d2',
  apricot: '#efb585',
  brick: '#a8482a',
  ink: '#1b1e4b',
  paper: '#fdf8ee',
};

const SANS = '"Schibsted Grotesk Variable"';
export const MONO = '"Fragment Mono"';

export const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));
export const mix = (from, to, part) => from + (to - from) * part;
export const ease = (part) => (part < 0.5 ? 4 * part ** 3 : 1 - (-2 * part + 2) ** 3 / 2);
/** How far `time` is between two moments, from 0 to 1. */
export const between = (time, from, to) => clamp((time - from) / (to - from));
/** 0, then 1 from `from` until `to`, then 0 again, with soft edges of `edge` seconds. */
export const during = (time, from, to, edge = 0.4) =>
  ease(between(time, from, from + edge)) * (1 - ease(between(time, to - edge, to)));

export const numberOf = (value, locale) => Math.round(value).toLocaleString(locale === 'id' ? 'id-ID' : 'en-US');

/**
 * Steps through `count` things in a circle, `hold` seconds each. Gives the one that is there, the next one, and how far
 * the change is. It starts with a full hold.
 */
export function turn(time, count, hold, change = 0.8) {
  const position = (time / hold) % count;
  const now = Math.floor(position);

  return { now, next: (now + 1) % count, part: ease(between((position - now) * hold, hold - change, hold)) };
}

export function fontOf(size, weight = 800, family = SANS) {
  return `${weight} ${size}px ${family}`;
}

/** A day or a month of the data, such as 2026-12-31 or 2026-11, in the words of the reader. */
export const dateOf = (date, locale, options = { month: 'long', year: 'numeric' }) =>
  new Date(date).toLocaleDateString(locale === 'id' ? 'id-ID' : 'en-GB', { ...options, timeZone: 'UTC' });

/** Loads the two fonts of the covers, which a canvas does not do by itself. */
export const loadFonts = () =>
  Promise.all([document.fonts.load(fontOf(100), 'A'), document.fonts.load(fontOf(40, 400, MONO), 'A')]);

/**
 * Writes one line with tight letters. Safari has no letterSpacing for a canvas, so each letter gets its own place.
 * `fit` is the widest that the line may be.
 */
export function write(pen, text, x, y, options = {}) {
  const { size = 104, weight = 800, color, align = 'left', alpha = 1, fit = Infinity, family, tight = 0.04 } = options;

  if (alpha <= 0) {
    return 0;
  }

  const letters = [...text];
  pen.font = fontOf(size, weight, family);
  const width = pen.measureText(text).width - letters.length * size * tight;

  if (width > fit) {
    return write(pen, text, x, y, { ...options, size: (size * fit) / width, fit: Infinity });
  }

  const left = x - { left: 0, center: width / 2, right: width }[align];
  pen.save();
  pen.globalAlpha *= alpha;
  pen.fillStyle = color ?? pen.fillStyle;
  pen.textAlign = 'left';
  pen.textBaseline = 'alphabetic';
  letters.forEach((letter, index) => {
    const before = letters.slice(0, index + 1).join('');
    pen.fillText(
      letter,
      left + pen.measureText(before).width - pen.measureText(letter).width - index * size * tight,
      y,
    );
  });
  pen.restore();

  return width;
}

/** The title of a cover: two lines, always in the same place. */
export function title(pen, [first, second], color, options = {}) {
  write(pen, first, 60, 138, { color, fit: 1080, ...options });
  write(pen, second, 60, 240, { color, fit: 1080, ...options });
}

/** A leaf of the kawung motif, the shape of all the logos: two round corners and two sharp ones. */
export function leaf(pen, x, y, width, height, radius = Math.min(width, height) * 0.5) {
  const round = Math.min(radius, width, height);
  pen.moveTo(x + round, y);
  pen.lineTo(x + width, y);
  pen.lineTo(x + width, y + height - round);
  pen.quadraticCurveTo(x + width, y + height, x + width - round, y + height);
  pen.lineTo(x, y + height);
  pen.lineTo(x, y + round);
  pen.quadraticCurveTo(x, y, x + round, y);
  pen.closePath();
}

/** Shapes from a data file as one path for each, in degrees with north up. Fill them with "evenodd": some have holes. */
export function paths({ unit, shapes }) {
  return shapes.map(([code, rings]) => {
    const path = new Path2D();

    for (const points of rings) {
      for (let index = 0; index < points.length; index += 2) {
        path[index ? 'lineTo' : 'moveTo'](points[index] / unit, -points[index + 1] / unit);
      }

      path.closePath();
    }

    return [code, path];
  });
}
