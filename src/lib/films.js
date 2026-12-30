// Plays the covers. A film loads when it is first on the screen, and runs only while you see it.
const STORAGE_KEY = 'pictures';

export function playFilms(films, button) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const visible = new Set();
  let moving = !calm.matches;

  try {
    moving &&= localStorage.getItem(STORAGE_KEY) !== 'still';
  } catch {
    // Without storage, a pause is only for this page.
  }

  const update = () => {
    for (const film of films) {
      if (moving && !document.hidden && visible.has(film)) {
        film.src ||= film.dataset.src;
        // The browser can refuse, for example to save power. Then the still picture stays.
        film.play().catch(() => {});
      } else {
        film.pause();
      }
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

  // Only a click on the button can start the films again.
  calm.addEventListener('change', () => {
    if (calm.matches) {
      setMoving(false);
    }
  });

  const onScreen = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        visible[isIntersecting ? 'add' : 'delete'](target);
      }

      update();
    },
    // The part behind the header, 48px and its line, does not count.
    { rootMargin: '-49px 0px 0px', threshold: 0.25 },
  );

  for (const film of films) {
    onScreen.observe(film);
  }

  document.addEventListener('visibilitychange', update);
  setMoving(moving);
}
