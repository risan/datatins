// The camera flies from the whole country to one village.
import data from './data/wilayah.json';
import provinces from './data/provinces.json';
import { between, clamp, COLORS, ease, leaf, mix, numberOf, paths, title, write } from './pen.js';

const WORDS = {
  en: ['provinces', 'cities and regencies', 'districts', 'villages'],
  id: ['provinsi', 'kabupaten dan kota', 'kecamatan', 'desa dan kelurahan'],
};
const TONES = ['#5f6ecb', '#5463c0', '#6c7ad6', '#4b5ab5'];
const AT = [600, 490];
// The middle of the picture, and how many units a degree is.
const VIEWS = [
  [118, 3.4, 23.6],
  [107.45, 6.75, 270],
  [107.637, 6.905, 3100],
  [107.6205, 6.872, 21_000],
];
const LABELS = ['Indonesia', 'Jawa Barat', 'Kota Bandung', data.target.name];
// When the camera leaves a view and when it is at the next one.
const FLIGHTS = [
  [1.8, 3.6],
  [4.8, 6.4],
  [7.6, 9.2],
];
const HOME = [11.6, 13.6];

const layers = {
  provinces: paths(provinces),
  regencies: [...paths(data.regencies), ...paths(data.near)],
  villages: paths(data.villages),
};

/** Between two views. The place moves with the zoom, so the target never slides out of the picture. */
function fly(from, to, part) {
  const scale = from[2] * (to[2] / from[2]) ** part;
  const share = (1 / from[2] - 1 / scale) / (1 / from[2] - 1 / to[2]);

  return [mix(from[0], to[0], share), mix(from[1], to[1], share), scale];
}

/** From 0, the country, to 3, the village. */
const levelAt = (time) =>
  time >= HOME[0]
    ? 3 * (1 - ease(between(time, ...HOME)))
    : FLIGHTS.reduce((level, flight) => level + ease(between(time, ...flight)), 0);

const toneOf = (code) => TONES[[...code].reduce((total, sign) => total * 7 + sign.charCodeAt(0), 0) % TONES.length];

export default {
  seconds: 14,
  draw(pen, time, { locale }) {
    const level = levelAt(time);
    const step = Math.min(2, Math.floor(level));
    const [longitude, latitude, scale] = fly(VIEWS[step], VIEWS[step + 1], level - step);

    const layer = (shapes, target, alpha, width) => {
      if (alpha <= 0) {
        return;
      }

      pen.save();
      pen.globalAlpha = alpha;
      pen.translate(...AT);
      pen.scale(scale, scale);
      pen.translate(-longitude, -latitude);
      pen.lineWidth = width / scale;
      pen.lineJoin = 'round';
      pen.strokeStyle = COLORS.indigo;

      for (const [code, path] of shapes) {
        pen.fillStyle = target(code) ? COLORS.apricot : toneOf(code);
        pen.fill(path, 'evenodd');
        pen.stroke(path);
      }

      pen.restore();
    };

    // The next target is apricot, until the camera is close enough for the one in it.
    layer(layers.provinces, (code) => code === '32' && level < 1.5, 1, 1.6);
    layer(layers.regencies, (code) => code === '32.73' && level < 1.7, clamp((level - 0.45) * 3), 2);
    layer(layers.villages, (code) => code === data.target.code && level > 1.6, clamp((level - 1.45) * 3), 2.4);

    const shown = Math.round(level);
    const away = clamp(1 - Math.abs(level - shown) * 3.2);
    title(pen, [numberOf(data.counts[shown], locale), WORDS[locale][shown]], COLORS.paper, { alpha: away });

    if (shown > 0) {
      const text = shown === 3 ? `${LABELS[3]} ${data.target.postal_code}` : LABELS[shown];
      pen.save();
      pen.globalAlpha = away;
      const width = write(pen, text, -4000, 0, { size: 44, weight: 700, tight: 0.02 });
      pen.fillStyle = COLORS.paper;
      pen.beginPath();
      leaf(pen, 1140 - width - 48, 628, width + 48, 72, 28);
      pen.fill();
      write(pen, text, 1140 - 24, 679, { size: 44, weight: 700, tight: 0.02, color: COLORS.ink, align: 'right' });
      pen.restore();
    }
  },
};
