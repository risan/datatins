// Plays the covers. A film loads when it is first on the screen, and runs only while you see it.
const STORAGE_KEY = 'pictures';

export function playFilms(films, button) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const visible = new Set();
  const loading = new Set();
  let moving = !calm.matches;

  try {
    moving &&= localStorage.getItem(STORAGE_KEY) !== 'still';
  } catch {
    // Without storage, a pause is only for this page.
  }

  // Safari plays a film only from a server that can send parts of a file, and Cloudflare sends these files only whole.
  // So the page downloads the film first. A film that fails keeps its still picture until the next try.
  const load = async (film) => {
    loading.add(film);

    try {
      const response = await fetch(film.dataset.src);

      if (response.ok) {
        film.src = URL.createObjectURL(await response.blob());
        refresh(film);
      }
    } catch {
      // The reader is offline.
    } finally {
      loading.delete(film);
    }
  };

  const refresh = (film) => {
    if (!moving || document.hidden || !visible.has(film)) {
      film.pause();
    } else if (film.src) {
      // The browser can refuse, for example to save power. Then the still picture stays.
      film.play().catch(() => {});
    } else if (!loading.has(film)) {
      load(film);
    }
  };

  const refreshAll = () => films.forEach(refresh);

  const setMoving = (value) => {
    moving = value;
    button.setAttribute('aria-pressed', String(!moving));
    button.title = moving ? button.dataset.pause : button.dataset.play;
    button.setAttribute('aria-label', button.title);
    refreshAll();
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
        refresh(target);
      }
    },
    // The part behind the header, 48px and its line, does not count.
    { rootMargin: '-49px 0px 0px', threshold: 0.25 },
  );

  for (const film of films) {
    // Safari only starts a film by itself when the property is set too.
    film.muted = true;
    onScreen.observe(film);
  }

  document.addEventListener('visibilitychange', refreshAll);
  setMoving(moving);
}
