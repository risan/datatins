// Draws the moving pictures. Each one loads when it comes near the screen, and moves only while it is on the screen.
const PICTURES = import.meta.glob('../previews/*.js');
const FONTS = ['700 20px "Schibsted Grotesk Variable"', '400 11px "Fragment Mono"'];
const STORAGE_KEY = 'pictures';

const loadPicture = (src) =>
  new Promise((resolve) => {
    const picture = new Image();
    picture.onload = () => resolve(picture);
    picture.onerror = () => resolve(null);
    picture.src = src;
  });

async function start(canvas, locale) {
  const { name } = canvas.dataset;
  const [preview] = await Promise.all([
    PICTURES[`../previews/${name}.js`](),
    ...FONTS.map((font) => document.fonts.load(font)),
    name === 'quran' && document.fonts.load('400 40px "Amiri"', 'بسم'),
  ]);

  return {
    canvas,
    locale,
    preview,
    time: preview.still,
    pictures: await Promise.all((preview.images ?? []).map(loadPicture)),
  };
}

function paint({ canvas, locale, preview, time, pictures }) {
  const { clientWidth: w, clientHeight: h } = canvas;
  const scale = Math.min(devicePixelRatio, 2);
  const [width, height] = [Math.round(w * scale), Math.round(h * scale)];

  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }

  const ctx = canvas.getContext('2d');
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, w, h);
  preview.draw({ ctx, w, h, time, locale, pictures });
}

export function play(canvases, button, locale) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const players = new Map();
  const visible = new Set();
  let moving = !calm.matches;
  let last = 0;
  let frame = 0;

  try {
    moving &&= localStorage.getItem(STORAGE_KEY) !== 'still';
  } catch {
    // Without storage, a pause is only for this page.
  }

  const tick = (now) => {
    // 30 pictures a second are enough for these slow movements, and save battery.
    if (now - last < 30) {
      frame = requestAnimationFrame(tick);

      return;
    }

    // After a pause or a hidden tab, the pictures go on where they were.
    const step = Math.min(0.1, (now - last) / 1000);
    last = now;

    for (const canvas of visible) {
      const player = players.get(canvas);

      if (player) {
        player.time = (player.time + step) % player.preview.seconds;
        paint(player);
      }
    }

    frame = moving && visible.size > 0 ? requestAnimationFrame(tick) : 0;
  };

  const wake = () => {
    if (moving && frame === 0) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  };

  const show = () => {
    button.setAttribute('aria-pressed', String(!moving));
    button.title = moving ? button.dataset.pause : button.dataset.play;
    button.setAttribute('aria-label', button.title);
    wake();
  };

  button.addEventListener('click', () => {
    moving = !moving;

    try {
      if (moving) {
        localStorage.removeItem(STORAGE_KEY);
      } else {
        localStorage.setItem(STORAGE_KEY, 'still');
      }
    } catch {
      // Same as above.
    }

    show();
  });

  const near = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        if (isIntersecting) {
          near.unobserve(target);
          start(target, locale).then((player) => {
            // The first picture is the still one. It only starts from zero when it may move.
            player.time = moving ? 0 : player.time;
            players.set(target, player);
            paint(player);
          }, reportError);
        }
      }
    },
    { rootMargin: '400px' },
  );
  const onScreen = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      visible[isIntersecting ? 'add' : 'delete'](target);
    }

    wake();
  });
  const resized = new ResizeObserver((entries) => {
    for (const { target } of entries) {
      if (players.has(target)) {
        paint(players.get(target));
      }
    }
  });

  for (const canvas of canvases) {
    near.observe(canvas);
    onScreen.observe(canvas);
    resized.observe(canvas);
  }

  show();
}
