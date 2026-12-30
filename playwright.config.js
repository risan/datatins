// Browser tests of the built site.
import { defineConfig } from '@playwright/test';

const url = 'http://127.0.0.1:4467';

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: 2,
  reporter: process.env.CI ? [['list'], ['github']] : 'list',
  use: {
    baseURL: url,
    // GitHub's runners have Chrome, so the check downloads no browser.
    channel: process.env.CI ? 'chrome' : undefined,
    actionTimeout: 10_000,
    // A test is not a visit: the counter must never hear from it.
    launchOptions: { args: ['--no-proxy-server', '--host-resolver-rules=MAP patrol.risanb.com ~NOTFOUND'] },
  },
  // Without --ignore-lock, Astro moves the server to the background when an AI agent runs the tests.
  // It waits for the text, because a closed port never answers in WSL with a mirrored network. The text has the port:
  // when another server has it, Astro takes the next one, and the tests would run on that other server.
  webServer: {
    command: 'npx astro preview --host 127.0.0.1 --port 4467 --ignore-lock',
    wait: { stdout: /127\.0\.0\.1:4467/ },
    timeout: 60_000,
  },
});
