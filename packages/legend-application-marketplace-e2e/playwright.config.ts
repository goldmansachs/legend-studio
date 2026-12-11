/**
 * Copyright (c) 2026-present, Goldman Sachs
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { defineConfig, devices } from '@playwright/test';

const IS_CI = Boolean(process.env.CI);

/**
 * The Marketplace webapp from the deployment dev server, with every backend mocked
 * in the browser by `setupMarketplace()` (see `src/support/MarketplaceSetup.ts`).
 */
export default defineConfig({
  testDir: './src/tests',
  outputDir: './build/test-results',
  timeout: 60_000,
  expect: {
    timeout: 15_000,
  },
  fullyParallel: true,
  forbidOnly: IS_CI,
  retries: IS_CI ? 2 : 0,
  reporter: [
    ['list'],
    ['html', { outputFolder: './build/playwright-report', open: 'never' }],
  ],
  use: {
    baseURL: 'http://localhost:9008/marketplace/',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'desktop-chrome',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'pixel-7',
      use: { ...devices['Pixel 7'] },
    },
    {
      name: 'galaxy-s8',
      use: { ...devices['Galaxy S8'] },
    },
    {
      name: 'iphone-se',
      use: { ...devices['iPhone SE'] },
    },
    {
      name: 'iphone-13',
      use: { ...devices['iPhone 13'] },
    },
    {
      name: 'iphone-13-landscape',
      use: { ...devices['iPhone 13 landscape'] },
    },
    {
      name: 'ipad-portrait',
      use: { ...devices['iPad (gen 7)'] },
    },
    {
      name: 'ipad-landscape',
      use: { ...devices['iPad (gen 7) landscape'] },
    },
  ],
  webServer: [
    {
      command:
        'yarn workspace @finos/legend-application-marketplace-deployment setup && yarn workspace @finos/legend-application-marketplace-deployment build:tailwindcss && yarn workspace @finos/legend-application-marketplace-deployment dev:webpack',
      url: 'http://localhost:9008/marketplace/',
      reuseExistingServer: !IS_CI,
      timeout: 300_000,
    },
  ],
});
