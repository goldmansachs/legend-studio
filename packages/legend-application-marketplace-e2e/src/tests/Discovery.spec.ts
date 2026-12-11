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
  DATA_SPACE_SEARCH_PAGE_COUNT,
  DATA_SPACE_SEARCH_TOTAL_COUNT,
  getExampleDataSpaceTitle,
} from '../support/SearchAnswers.js';
import {
  expectNoHorizontalOverflow,
  expectNotObscured,
  expectTouchTarget,
  isCompactViewport,
  isPhoneViewport,
} from '../support/LayoutAssertions.js';

const SEARCH_QUERY = 'prices';

const SIDEBAR_SELECTOR = '.marketplace-lakehouse-search-results__sidebar';

const LIST_VIEW_SELECTOR = '.marketplace-lakehouse-search-results__list-view';

const getFiltersButton = (page: Page) =>
  page.getByRole('button', { name: /^Filters/u });

const getFiltersSheet = (page: Page) =>
  page.getByRole('dialog', { name: 'Filters' });

/** Searches DataSpaces from the home page and waits for the first result. */
const searchFromHome = async (page: Page): Promise<void> => {
  await openHome(page);
  const searchField = page.getByPlaceholder('Which data can I help you find?');
  await searchField.fill(SEARCH_QUERY);
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await expect(page).toHaveURL(/\/marketplace\/dataSpace\/results\?/u);
  await expect(
    page.getByText(`${DATA_SPACE_SEARCH_TOTAL_COUNT} Data Spaces`),
  ).toBeVisible();
  await expect(
    page.getByText(getExampleDataSpaceTitle(1), { exact: true }),
  ).toBeVisible();
};

let backends: MarketplaceBackends;

test.afterEach(() => {
  expect(backends.unmockedCalls).toEqual([]);
});

test.describe('with the responsive layout on', () => {
  test.beforeEach(async ({ page }) => {
    backends = await setupMarketplace(page, { enableResponsiveLayout: true });
    await searchFromHome(page);
  });

  test.describe('on a compact viewport', () => {
    test.skip(
      ({ viewport }) => !isCompactViewport(viewport),
      'the filters sheet only shows below the compact breakpoint',
    );

    test('the search results load without horizontal overflow', async ({
      page,
    }) => {
      await expectNoHorizontalOverflow(page.locator('.app'));
    });

    test('a filters button replaces the sidebar', async ({ page }) => {
      await expect(page.locator(SIDEBAR_SELECTOR)).toHaveCount(0);
      await expectTouchTarget(getFiltersButton(page));
      await expect(getFiltersButton(page)).toHaveAttribute(
        'aria-expanded',
        'false',
      );
    });

    test('the filters sheet applies a filter and shows the results', async ({
      page,
    }) => {
      await getFiltersButton(page).click();
      const sheet = getFiltersSheet(page);
      await expect(sheet).toBeVisible();
      await expectNoHorizontalOverflow(sheet);
      const showResults = sheet.getByRole('button', {
        name: 'Show results',
        exact: true,
      });
      await expectTouchTarget(showResults);
      await expectNotObscured(showResults);

      await sheet.getByText('External', { exact: true }).click();
      await showResults.click();

      await expect(sheet).toBeHidden();
      await expect(
        page.getByRole('button', { name: 'Filters (applied)', exact: true }),
      ).toBeVisible();
      await expect(
        page.getByText(getExampleDataSpaceTitle(1), { exact: true }),
      ).toBeVisible();
    });

    test('the filters sheet closes on Escape and returns focus', async ({
      page,
    }) => {
      await getFiltersButton(page).focus();
      await page.keyboard.press('Enter');
      await expect(getFiltersSheet(page)).toBeVisible();

      await page.keyboard.press('Escape');
      await expect(getFiltersSheet(page)).toBeHidden();
      await expect(getFiltersButton(page)).toBeFocused();
    });
  });

  test.describe('on a phone viewport', () => {
    test.skip(
      ({ viewport }) => !isPhoneViewport(viewport),
      'the grid view and full pagination only go away below the phone breakpoint',
    );

    test('the results offer only the tile and list views', async ({ page }) => {
      await expectTouchTarget(page.getByTitle('Tile View', { exact: true }));
      await expectTouchTarget(page.getByTitle('List View', { exact: true }));
      await expect(page.getByTitle('Grid View', { exact: true })).toHaveCount(
        0,
      );
    });

    test('the list view and compact pagination fit the screen', async ({
      page,
    }) => {
      await page.getByTitle('List View', { exact: true }).click();
      await expect(page.locator(LIST_VIEW_SELECTOR)).toBeVisible();
      await expect(
        page.getByText(getExampleDataSpaceTitle(1), { exact: true }),
      ).toBeVisible();

      await expect(page.getByText('Items per page:')).toHaveCount(0);
      await expect(
        page.getByRole('button', { name: 'Go to first page' }),
      ).toHaveCount(0);
      await expect(
        page.getByRole('button', {
          name: `Go to page ${DATA_SPACE_SEARCH_PAGE_COUNT}`,
        }),
      ).toBeVisible();
      await expectTouchTarget(
        page.getByRole('button', { name: 'Go to next page' }),
      );
      await expectNoHorizontalOverflow(page.locator('.app'));
    });
  });

  test.describe('on a wide viewport', () => {
    test.skip(
      ({ viewport }) => isCompactViewport(viewport),
      'the filters sidebar only shows from the compact breakpoint up',
    );

    test('the filters stay in the sidebar', async ({ page }) => {
      await expect(page.locator(SIDEBAR_SELECTOR)).toBeVisible();
      await expect(getFiltersButton(page)).toHaveCount(0);
    });
  });
});

test.describe('with the responsive layout off', () => {
  test.beforeEach(async ({ page }) => {
    backends = await setupMarketplace(page, { enableResponsiveLayout: false });
    await searchFromHome(page);
  });

  test('the filters stay in the sidebar at every viewport', async ({
    page,
  }) => {
    await expect(page.locator(SIDEBAR_SELECTOR)).toBeAttached();
    await expect(getFiltersButton(page)).toHaveCount(0);
  });
});
