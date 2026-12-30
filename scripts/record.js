// Records the moving covers from the live sites: node scripts/record.js [name...]
// Needs ffmpeg. The clock of the page is ours, so every picture is exactly 1/25 second after the one before.
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { copyFile, mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import { SCENES } from './scenes.js';

const FPS = 25;
const FADE = 12;
const OUT = new URL('../public/covers/', import.meta.url).pathname;
const CURSOR = `<svg xmlns="http://www.w3.org/2000/svg" width="22" height="26" viewBox="0 0 22 26"><path d="M2 2v18.5l4.6-4.3 3 6.9 3.5-1.5-3-6.8 6.4-.5z" fill="#1b1a17" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>`;

const names = process.argv.slice(2);
const ease = (share) => share * share * (3 - 2 * share);

async function record(browser, name, folder) {
  const { url, theme, view, clip, seconds, ready, steps, large, speed = 1 } = SCENES[name];
  const [x, y, width] = clip;
  const height = width / 1.6;
  const pixels = large ? 1440 : 960;
  const context = await browser.newContext({
    viewport: { width: view[0], height: view[1] },
    colorScheme: theme,
    deviceScaleFactor: pixels / width,
  });
  // A recording is not a visit.
  await context.route(/patrol\.risanb|cloudflareinsights/, (route) => route.abort());
  const page = await context.newPage();
  await page.clock.install();
  const response = await page.goto(url);

  if (!response.ok()) {
    throw new Error(`${url}: ${response.status()}`);
  }

  await page.addStyleTag({
    content: '::-webkit-scrollbar { display: none } * { caret-color: transparent !important }',
  });
  await page.waitForTimeout(2500);
  await ready?.(page);
  await page.waitForTimeout(500);
  await page.evaluate((cursor) => {
    const element = document.createElement('div');
    element.id = 'cursor';
    element.style.cssText = 'position:fixed;left:-2px;top:-2px;z-index:2147483647;pointer-events:none';
    element.innerHTML = cursor;
    document.documentElement.append(element);
  }, CURSOR);

  let mouse = steps[0].to ?? [view[0] / 2, view[1] / 2];
  const frames = Math.round(seconds * FPS);
  const file = join(folder, name);
  const actions = [];
  const film = spawn(
    'ffmpeg',
    [
      '-v',
      'error',
      '-y',
      '-f',
      'image2pipe',
      '-c:v',
      'mjpeg',
      '-framerate',
      String(FPS),
      '-i',
      '-',
      '-vf',
      `scale=${pixels}:${pixels / 1.6}`,
      '-c:v',
      'libx264',
      '-crf',
      '12',
      '-preset',
      'veryfast',
      '-pix_fmt',
      'yuv420p',
      `${file}.raw.mp4`,
    ],
    { stdio: ['pipe', 'inherit', 'inherit'] },
  );
  const closed = once(film, 'close');
  await page.clock.pauseAt(new Date(Date.now() + 1500));

  for (let frame = 0; frame < frames + FADE; frame += 1) {
    const time = frame / FPS;

    for (const step of steps) {
      // A step can aim at a part of the page, which may only exist by now.
      if (step.over && !step.to && time >= step.at) {
        const box = await page.locator(step.over).first().boundingBox();
        step.to = [box.x + box.width / 2, box.y + box.height / 2];
      }

      if (step.to && time >= step.at && time <= step.at + (step.for ?? 0) + 1 / FPS) {
        step.from ??= mouse;
        const share = step.for ? ease(Math.min(1, (time - step.at) / step.for)) : 1;
        mouse = step.from.map((from, axis) => from + (step.to[axis] - from) * share);
      }

      if (step.do && !step.done && time >= step.at) {
        step.done = true;
        // Not awaited: a click waits for frames, and the frames wait for the clock below.
        const action = step.do === 'click' ? page.mouse.click(...mouse) : step.do(page);
        actions.push(action);
        // The failure comes out below, after the last picture.
        action.catch(() => {});
      }
    }

    await page.mouse.move(...mouse);
    await page.evaluate(([left, top]) => {
      document.querySelector('#cursor').style.transform = `translate(${left}px, ${top}px)`;
    }, mouse);
    await page.clock.runFor((1000 / FPS) * speed);
    const picture = await page.screenshot({ type: 'jpeg', quality: 96, clip: { x, y, width, height } });

    await new Promise((resolve, reject) => {
      film.stdin.write(picture, (error) => (error ? reject(error) : resolve()));
    });
  }

  film.stdin.end();
  const [code] = await closed;

  if (code !== 0) {
    throw new Error(`ffmpeg failed for ${name}`);
  }

  await page.clock.resume();
  await Promise.all(actions);
  await context.close();

  // The end fades into the start, so the film can run in a circle.
  const length = frames / FPS;
  const fade = FADE / FPS;
  const run = (...values) => {
    const { status } = spawnSync('ffmpeg', ['-v', 'error', '-y', ...values], { stdio: 'inherit' });

    if (status !== 0) {
      throw new Error(`ffmpeg failed for ${name}`);
    }
  };
  run(
    '-i',
    `${file}.raw.mp4`,
    '-filter_complex',
    `[0:v]split[a][b];[a]trim=${fade},setpts=PTS-STARTPTS[body];[b]trim=0:${fade},setpts=PTS-STARTPTS[head];[body][head]xfade=duration=${fade}:offset=${length - fade},format=yuv420p[v]`,
    '-map',
    '[v]',
    '-c:v',
    'libx264',
    '-preset',
    'slow',
    '-crf',
    large ? '27' : '26',
    '-movflags',
    '+faststart',
    `${file}.mp4`,
  );
  run('-i', `${file}.mp4`, '-frames:v', '1', '-c:v', 'libwebp', '-quality', '84', `${file}.webp`);
  // Only a recording without an error replaces the one before.
  await copyFile(`${file}.mp4`, join(OUT, `${name}.mp4`));
  await copyFile(`${file}.webp`, join(OUT, `${name}.webp`));
  console.log(name);
}

await mkdir(OUT, { recursive: true });
const folder = await mkdtemp(join(tmpdir(), 'covers-'));
const browser = await chromium.launch();
const jobs = names.length ? names : Object.keys(SCENES);
const work = async () => {
  while (jobs.length) {
    await record(browser, jobs.shift(), folder);
  }
};

try {
  await Promise.all([work(), work()]);
} finally {
  await browser.close();
  await rm(folder, { recursive: true });
}
