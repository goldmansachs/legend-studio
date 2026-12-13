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
import { TEST_OIDC_USER_STORAGE_KEY } from '../support/AuthSeed.js';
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

const COMPACT_HEADER_ICON_BUTTONS = ['Account menu', 'Cart', 'Help'];

const HEADER_TOOLBAR_SECTIONS = [
  'legend-marketplace-header__name',
  'legend-marketplace-header__tabs',
  'legend-marketplace-header__icons',
];

const IOS_NO_ZOOM_FONT_SIZE = 16;

/** Enough presses to pass every drawer control, Home included, and wrap back to the first. */
const DRAWER_TAB_PRESSES = HEADER_PAGES.length + 6;

const SHORT_VIEWPORT_HEIGHT = 500;

const ACCESS_TOKEN_COOKIE_NAME = 'legend-access-token';

const SIGN_IN_RETRY_WATCH_MS = 3_000;

const MAX_DISCOVERY_CALLS_AFTER_RELOAD = 1;

const KEYBOARD_INSET = 300;

const getHeader = (page: Page) => page.getByRole('banner');

const getMenuButton = (page: Page) =>
  page.getByRole('button', { name: 'Open navigation menu' });

const getNavDrawer = (page: Page) => page.getByRole('dialog', { name: 'Menu' });

const getSignedOutTitle = (page: Page) =>
  page.getByRole('heading', { name: 'You are signed out' });

const getSearchField = (page: Page) =>
  page.getByPlaceholder('Which data can I help you find?');

const getViewportContent = (page: Page): Promise<string | null> =>
  page
    .locator('meta[name="viewport"]')
    .evaluate((meta) => meta.getAttribute('content'));

const getStoredUser = (page: Page): Promise<string | null> =>
  page.evaluate(
    (storageKey) => window.sessionStorage.getItem(storageKey),
    TEST_OIDC_USER_STORAGE_KEY,
  );

const hasAccessTokenCookie = async (page: Page): Promise<boolean> =>
  (await page.context().cookies()).some(
    (cookie) => cookie.name === ACCESS_TOKEN_COOKIE_NAME,
  );

const isFocusWithin = (page: Page): Promise<boolean> =>
  getNavDrawer(page).evaluate((drawer) =>
    drawer.contains(document.activeElement),
  );

let backends: MarketplaceBackends;

test.afterEach(() => {
  expect(backends.unmockedCalls).toEqual([]);
});

test.describe('with the responsive layout off', () => {
  test.beforeEach(async ({ page }) => {
    backends = await setupMarketplace(page, { enableResponsiveLayout: false });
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

  test('the header toolbar keeps the logo, tabs and icons in order', async ({
    page,
  }) => {
    const sections = await getHeader(page)
      .locator('.legend-marketplace-header__toolbar > *')
      .evaluateAll(
        (elements, knownSections) =>
          elements.map((element) =>
            knownSections.find((section) =>
              element.classList.contains(section),
            ),
          ),
        HEADER_TOOLBAR_SECTIONS,
      );
    expect(sections).toEqual(HEADER_TOOLBAR_SECTIONS);
  });

  test('the viewport meta tag is left as the page serves it', async ({
    page,
  }) => {
    const servedPage = await page.request.get('./');
    const servedContent = await page.evaluate(
      (html) =>
        new DOMParser()
          .parseFromString(html, 'text/html')
          .querySelector('meta[name="viewport"]')
          ?.getAttribute('content') ?? null,
      await servedPage.text(),
    );
    expect(servedContent).not.toBeNull();
    expect(await getViewportContent(page)).toBe(servedContent);
  });
});

test.describe('with the responsive layout on', () => {
  test.beforeEach(async ({ page }) => {
    backends = await setupMarketplace(page, { enableResponsiveLayout: true });
    await openHome(page);
  });

  test('the home page loads without horizontal overflow', async ({ page }) => {
    await expect(getSearchField(page)).toBeVisible();
    await expectNoHorizontalOverflow(getHeader(page));
    await expectNoHorizontalOverflow(page.locator('.app'));
  });

  test('the viewport follows the device width and allows zoom', async ({
    page,
  }) => {
    const content = await getViewportContent(page);
    expect(content).toContain('width=device-width');
    expect(content).not.toContain('maximum-scale');
    expect(content).not.toContain('user-scalable=no');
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
      for (const name of COMPACT_HEADER_ICON_BUTTONS) {
        await expectTouchTarget(getHeader(page).getByRole('button', { name }));
      }
      for (const title of HEADER_PAGES) {
        await expect(
          getHeader(page).getByText(title, { exact: true }),
        ).toHaveCount(0);
      }
    });

    test('the navigation drawer lists the pages and sign out', async ({
      page,
      viewport,
    }) => {
      await getMenuButton(page).click();
      const drawer = getNavDrawer(page);
      await expect(drawer).toBeVisible();
      for (const title of ['Home', ...HEADER_PAGES]) {
        await expectTouchTarget(
          drawer.getByRole('button', { name: title, exact: true }),
        );
      }
      const signOut = drawer.getByRole('button', {
        name: 'Sign out',
        exact: true,
      });
      await expectTouchTarget(signOut);
      await signOut.scrollIntoViewIfNeeded();
      await expectNotObscured(signOut);
      await expectNoHorizontalOverflow(drawer);
      if ((viewport?.height ?? Infinity) < SHORT_VIEWPORT_HEIGHT) {
        expect(
          await drawer.evaluate(
            (element) => element.scrollHeight > element.clientHeight,
          ),
          'the drawer scrolls to the rows that do not fit',
        ).toBe(true);
      }

      await page.keyboard.press('Escape');
      await expect(drawer).toBeHidden();
      await expect(getMenuButton(page)).toHaveAttribute(
        'aria-expanded',
        'false',
      );
    });

    test('the navigation drawer traps focus and returns it on close', async ({
      page,
    }) => {
      await getMenuButton(page).focus();
      await page.keyboard.press('Enter');
      await expect(getNavDrawer(page)).toBeVisible();
      await expect.poll(() => isFocusWithin(page)).toBe(true);
      for (let press = 0; press < DRAWER_TAB_PRESSES; press++) {
        await page.keyboard.press('Tab');
        await expect.poll(() => isFocusWithin(page)).toBe(true);
      }

      await page.keyboard.press('Escape');
      await expect(getNavDrawer(page)).toBeHidden();
      await expect(getMenuButton(page)).toBeFocused();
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

    test('signing out clears the stored user and the token cookie, and survives a reload', async ({
      page,
      browserName,
    }) => {
      await expect(getSearchField(page)).toBeVisible();
      if (browserName === 'chromium') {
        expect(
          await hasAccessTokenCookie(page),
          'the token cookie is set before signing out',
        ).toBe(true);
      }
      await getMenuButton(page).click();
      await getNavDrawer(page)
        .getByRole('button', { name: 'Sign out', exact: true })
        .click();
      await expect(getSignedOutTitle(page)).toBeVisible();
      await expect(page).toHaveURL(/\/marketplace\/?$/u);
      await expect(getSearchField(page)).toBeHidden();
      expect(await getStoredUser(page)).toBeNull();
      expect(await hasAccessTokenCookie(page)).toBe(false);

      const discoveryCallsBeforeReload =
        backends.identityProviderDiscoveryCalls.length;
      await page.reload();
      await expect(getSignedOutTitle(page)).toBeVisible();
      await page.waitForTimeout(SIGN_IN_RETRY_WATCH_MS);
      expect(
        backends.identityProviderDiscoveryCalls.length -
          discoveryCallsBeforeReload,
        'the signed-out page does not retry the sign-in redirect',
      ).toBeLessThanOrEqual(MAX_DISCOVERY_CALLS_AFTER_RELOAD);
      expect(await getStoredUser(page)).toBeNull();
      expect(await hasAccessTokenCookie(page)).toBe(false);
      await expect(getSearchField(page)).toBeHidden();
    });

    test('the feedback panel stays above the on-screen keyboard', async ({
      page,
    }) => {
      await getMenuButton(page).click();
      await getNavDrawer(page)
        .getByRole('button', { name: 'Send feedback', exact: true })
        .click();
      const panel = page.locator('.legend-marketplace-feedback-widget__popup');
      await expect(panel).toBeVisible();
      await page.evaluate(
        (inset) =>
          document.body.style.setProperty(
            '--legend-keyboard-inset',
            `${inset}px`,
          ),
        KEYBOARD_INSET,
      );
      await expect
        .poll(() =>
          panel.evaluate((element) =>
            parseFloat(window.getComputedStyle(element).bottom),
          ),
        )
        .toBeGreaterThanOrEqual(KEYBOARD_INSET);
    });

    test('form fields keep a font size that stops iOS zooming in on focus', async ({
      page,
      hasTouch,
    }) => {
      test.skip(!hasTouch, 'the font floor only applies to touch screens');
      test.skip(
        !(await page.evaluate(
          () => window.matchMedia('(pointer: coarse)').matches,
        )),
        'the browser does not report a coarse pointer for emulated touch',
      );
      const fontSize = await getSearchField(page).evaluate((field) =>
        parseFloat(window.getComputedStyle(field).fontSize),
      );
      expect(fontSize).toBeGreaterThanOrEqual(IOS_NO_ZOOM_FONT_SIZE);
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
