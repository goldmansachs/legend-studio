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

import { expect, test, type Page } from '@playwright/test';
import {
  openHome,
  setupMarketplace,
  type MarketplaceBackends,
} from '../support/MarketplaceSetup.js';
import {
  expectNoHorizontalOverflow,
  expectNotObscured,
  expectTouchTarget,
  isCompactViewport,
} from '../support/LayoutAssertions.js';

const HEADER_PAGES = [
  'Data Spaces',
  'Data Products',
  'Data APIs',
  'Intelligence and AI Agents',
  'Terminals and Addons',
];

const getHeader = (page: Page) => page.getByRole('banner');

const getMenuButton = (page: Page) =>
  page.getByRole('button', { name: 'Open navigation menu' });

const getNavDrawer = (page: Page) => page.getByRole('dialog', { name: 'Menu' });

test.describe('with the responsive layout off', () => {
  test.beforeEach(async ({ page }) => {
    await setupMarketplace(page, { enableResponsiveLayout: false });
    await openHome(page);
  });

  test('the header keeps the page tabs at every viewport', async ({ page }) => {
    for (const title of HEADER_PAGES) {
      await expect(
        getHeader(page).getByText(title, { exact: true }),
      ).toBeAttached();
    }
    await expect(getMenuButton(page)).toHaveCount(0);
  });
});

test.describe('with the responsive layout on', () => {
  let backends: MarketplaceBackends;

  test.beforeEach(async ({ page }) => {
    backends = await setupMarketplace(page, { enableResponsiveLayout: true });
    await openHome(page);
  });

  test('the home page loads with every backend call answered', async ({
    page,
  }) => {
    await expectNoHorizontalOverflow(getHeader(page));
    await page.waitForLoadState('networkidle');
    expect(backends.unmockedCalls).toEqual([]);
  });

  test.describe('on a compact viewport', () => {
    test.skip(
      ({ viewport }) => !isCompactViewport(viewport),
      'the compact header only shows below the compact breakpoint',
    );

    test('the header swaps the page tabs for a menu button', async ({
      page,
    }) => {
      await expectTouchTarget(getMenuButton(page));
      await expectNotObscured(getMenuButton(page));
      for (const title of HEADER_PAGES) {
        await expect(
          getHeader(page).getByText(title, { exact: true }),
        ).toHaveCount(0);
      }
    });

    test('the navigation drawer lists the pages and sign out', async ({
      page,
    }) => {
      await getMenuButton(page).click();
      const drawer = getNavDrawer(page);
      await expect(drawer).toBeVisible();
      for (const title of HEADER_PAGES) {
        await expectTouchTarget(
          drawer.getByRole('button', { name: title, exact: true }),
        );
      }
      const signOut = drawer.getByRole('button', {
        name: 'Sign out',
        exact: true,
      });
      await expectTouchTarget(signOut);
      await expectNotObscured(signOut);
      await expectNoHorizontalOverflow(drawer);

      await page.keyboard.press('Escape');
      await expect(drawer).toBeHidden();
      await expect(getMenuButton(page)).toHaveAttribute(
        'aria-expanded',
        'false',
      );
    });

    test('choosing a page navigates and closes the drawer', async ({
      page,
    }) => {
      await getMenuButton(page).click();
      const drawer = getNavDrawer(page);
      await drawer
        .getByRole('button', { name: 'Data APIs', exact: true })
        .click();
      await expect(page).toHaveURL(/\/marketplace\/data-apis$/u);
      await expect(drawer).toBeHidden();
    });
  });

  test.describe('on a wide viewport', () => {
    test.skip(
      ({ viewport }) => isCompactViewport(viewport),
      'the page tabs only show from the compact breakpoint up',
    );

    test('the header keeps the page tabs', async ({ page }) => {
      for (const title of HEADER_PAGES) {
        await expect(
          getHeader(page).getByText(title, { exact: true }),
        ).toBeVisible();
      }
      await expect(getMenuButton(page)).toHaveCount(0);
    });
  });
});
