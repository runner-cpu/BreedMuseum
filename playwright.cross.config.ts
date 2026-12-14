import { defineConfig } from 'playwright/test';
import base from './playwright.config';

// Optional suite. The default command and CI continue to require only Chromium.
export default defineConfig({
  ...base,
  projects: [
    { name: 'firefox', use: { browserName: 'firefox', viewport: { width: 1440, height: 900 } } },
    { name: 'webkit', use: { browserName: 'webkit', viewport: { width: 1440, height: 900 } } },
    { name: 'webkit-mobile', use: { browserName: 'webkit', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
  ],
});
