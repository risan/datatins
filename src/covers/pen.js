// What the covers share. A cover is 1200 by 750 units and draws itself from the time alone, so the loop closes exactly,
// and the picture at 0 seconds is also the still one.
export const WIDTH = 1200;
export const HEIGHT = 750;

export const COLORS = {
  indigo: '#2e3a8c',
  sky: '#b9c1f6',
  cotton: '#f3e8d2',
  apricot: '#efb585',
  brick: '#a8482a',
  ink: '#1b1e4b',
  paper: '#fdf8ee',
};

export const mix = (from, to, part) => from + (to - from) * part;
export const ease = (part) => (part < 0.5 ? 4 * part ** 3 : 1 - (-2 * part + 2) ** 3 / 2);
/** How far `time` is between two moments, from 0 to 1. */
export const between = (time, from, to) => Math.min(1, Math.max(0, (time - from) / (to - from)));

export const numberOf = (value, locale) => Math.round(value).toLocaleString(locale === 'id' ? 'id-ID' : 'en-US');

const fontOf = (size, weight = 800) => `${weight} ${size}px "Schibsted Grotesk Variable"`;

/** A month such as 2026-11 or a day such as 2026-11-30, in the words of the reader. */
export const dateOf = (date, locale) =>
  new Date(date).toLocaleDateString(locale === 'id' ? 'id-ID' : 'en-GB', {
    day: date.length > 7 ? 'numeric' : undefined,
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });

/** Loads the font of the covers, which a canvas does not do by itself. */
export const loadFont = () => document.fonts.load(fontOf(100), 'A');

/** Writes one line with tight letters. Safari has no letterSpacing for a canvas, so each letter gets its own place. */
export function write(pen, text, x, y, options = {}) {
  const { size = 104, weight = 800, color, align = 'left', alpha = 1, tight = 0.04 } = options;

  const letters = [...text];
  pen.font = fontOf(size, weight);
  const width = pen.measureText(text).width - letters.length * size * tight;
  const left = align === 'right' ? x - width : x;
  pen.save();
  pen.globalAlpha *= alpha;
  pen.fillStyle = color;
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
}

/** A leaf of the kawung motif, the shape of all the logos: two round corners and two sharp ones. */
export function leaf(path, x, y, size) {
  const round = size / 2;
  path.moveTo(x + round, y);
  path.lineTo(x + size, y);
  path.lineTo(x + size, y + size - round);
  path.quadraticCurveTo(x + size, y + size, x + size - round, y + size);
  path.lineTo(x, y + size);
  path.lineTo(x, y + round);
  path.quadraticCurveTo(x, y, x + round, y);
  path.closePath();
}
