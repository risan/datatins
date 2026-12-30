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
  const preview = await PICTURES[`../previews/${name}.js`]();
  // A picture without its font or image is still better than no picture.
  const [pictures] = await Promise.all([
    Promise.all((preview.images ?? []).map(loadPicture)),
    Promise.allSettled([
      ...FONTS.map((font) => document.fonts.load(font)),
      name === 'quran' && document.fonts.load('400 40px "Amiri"', 'بسم'),
    ]),
  ]);

  // The time starts when the picture first moves. Until then it shows its still moment.
  return { canvas, locale, preview, pictures, time: undefined };
}

function paint({ canvas, locale, preview, pictures, time = preview.still }) {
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

  // A picture that fails must not stop the other ones.
  const tryToPaint = (player) => {
    try {
      paint(player);
    } catch (error) {
      players.delete(player.canvas);
      update();
      reportError(error);
    }
  };

  const tick = (now) => {
    frame = requestAnimationFrame(tick);

    // 30 pictures a second are enough for these slow movements, and save battery.
    if (now - last < 30) {
      return;
    }

    // After a pause or a hidden tab, the pictures go on where they were.
    const step = Math.min(0.1, (now - last) / 1000);
    last = now;

    for (const canvas of visible) {
      const player = players.get(canvas);

      if (player) {
        player.time = player.time === undefined ? 0 : (player.time + step) % player.preview.seconds;
        tryToPaint(player);
      }
    }
  };

  const update = () => {
    const wanted = moving && [...visible].some((canvas) => players.has(canvas));

    if (wanted && frame === 0) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    } else if (!wanted && frame !== 0) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  };

  const setMoving = (value) => {
    moving = value;
    button.setAttribute('aria-pressed', String(!moving));
    button.title = moving ? button.dataset.pause : button.dataset.play;
    button.setAttribute('aria-label', button.title);
    update();
  };

  button.addEventListener('click', () => {
    setMoving(!moving);

    try {
      if (moving) {
        localStorage.removeItem(STORAGE_KEY);
      } else {
        localStorage.setItem(STORAGE_KEY, 'still');
      }
    } catch {
      // Same as above.
    }
  });

  // Only a click on the button can start the pictures again.
  calm.addEventListener('change', () => {
    if (calm.matches) {
      setMoving(false);
    }
  });

  const near = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        if (isIntersecting) {
          near.unobserve(target);
          start(target, locale).then((player) => {
            // Without this, a picture on the screen shows its still moment for a blink before it starts.
            player.time = moving && visible.has(target) ? 0 : undefined;
            players.set(target, player);
            tryToPaint(player);
            update();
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

    update();
  });
  const resized = new ResizeObserver((entries) => {
    for (const { target } of entries) {
      if (players.has(target)) {
        tryToPaint(players.get(target));
      }
    }
  });

  for (const canvas of canvases) {
    near.observe(canvas);
    onScreen.observe(canvas);
    resized.observe(canvas);
  }

  setMoving(moving);
}
