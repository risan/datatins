// All covers are one thing: a title, a note, and a field of small leaves that turn into the next picture. A cover only
// brings its data and its words, so nothing in it can look different from the others.
import { between, COLORS, ease, leaf, mix, write } from './pen.js';

export const COLUMNS = 54;
export const ROWS = 21;

const PITCH = 20;
const [LEFT, TOP] = [60, 292];
// The seconds of a frame: first it stands still. Then its title goes, the leaves change, and the next title comes, so a
// title is never above another picture.
const STILL = 2.1;
const FADE = 0.25;
const CHANGE = 1.2;
const FRAME = STILL + FADE + CHANGE + FADE;
// The leaves without a value.
const SMALL = 0.2;
const TONES = { empty: 'dim', leaf: 'leaf', strong: 'strong' };

/** The colours of a group: its ground, the empty leaves, the leaves and the strong ones. All grounds are dark. */
export const LOOKS = {
  indonesia: { ground: '#2e3a8c', dim: '#4350a6', leaf: '#b9c1f6', strong: COLORS.apricot },
  finance: { ground: '#1d5a50', dim: '#33746a', leaf: '#93c8b8', strong: COLORS.apricot },
  others: { ground: '#9b3f24', dim: '#b25a3d', leaf: '#e3a488', strong: '#ffe3a3' },
};

/** The size and the tone of a sign in the data. */
function read(sign) {
  if (sign === '.') {
    return { size: SMALL, tone: TONES.empty };
  }

  const isStrong = sign < 'a';

  return { size: (sign.charCodeAt(0) - (isStrong ? 64 : 96)) / 9, tone: isStrong ? TONES.strong : TONES.leaf };
}

/** A cover from its data. `wordsOf` gives the two lines of the title and the note of a frame. */
export function mosaic(data, wordsOf) {
  const frames = data.frames.map(({ cells }) => [...cells].map(read));
  const count = frames.length;

  return {
    seconds: FRAME * count,
    draw(pen, time, { locale, look }) {
      const position = time / FRAME;
      const now = Math.floor(position) % count;
      const next = (now + 1) % count;
      const seconds = (position % 1) * FRAME;
      const part = between(seconds, STILL + FADE, FRAME - FADE);
      const paths = { dim: new Path2D(), leaf: new Path2D(), strong: new Path2D() };

      frames[now].forEach((from, index) => {
        const to = frames[next][index];
        const [column, row] = [index % COLUMNS, Math.floor(index / COLUMNS)];
        // The change goes over the field like wind, from the left to the right.
        const late = ((column + row * 0.5) / (COLUMNS + ROWS * 0.5)) * 0.55;
        const turned = ease(between(part, late, late + 0.45));
        const isSame = from.tone === to.tone;
        // A leaf that gets another colour closes first.
        const shown = isSame || turned >= 0.5 ? to : from;
        const size = isSame ? mix(from.size, to.size, turned) : shown.size * Math.abs(turned - 0.5) * 2;
        const wide = size * (PITCH - 2);
        leaf(paths[shown.tone], LEFT + (column + 0.5) * PITCH - wide / 2, TOP + (row + 0.5) * PITCH - wide / 2, wide);
      });

      for (const [tone, path] of Object.entries(paths)) {
        pen.fillStyle = look[tone];
        pen.fill(path);
      }

      const isBefore = seconds < STILL + FADE;
      const [first, second, note] = wordsOf(data.frames[isBefore ? now : next], locale, data);
      const alpha = isBefore ? 1 - between(seconds, STILL, STILL + FADE) : between(seconds, FRAME - FADE, FRAME);
      write(pen, first, 60, 138, { color: COLORS.paper, alpha });
      write(pen, second, 60, 240, { color: COLORS.paper, alpha });
      write(pen, note, 1140, 138, { size: 40, weight: 700, tight: 0.02, color: look.strong, align: 'right', alpha });
    },
  };
}
