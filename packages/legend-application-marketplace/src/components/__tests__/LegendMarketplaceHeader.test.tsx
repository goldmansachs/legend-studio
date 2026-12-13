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

import { afterEach, describe, expect, jest, test } from '@jest/globals';
import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { useAuth } from 'react-oidc-context';
import {
  ApplicationStore,
  LEGEND_APPLICATION_COLOR_THEME,
} from '@finos/legend-application';
import { guaranteeNonNullable, noop } from '@finos/legend-shared';
import { createSpy, unitTest } from '@finos/legend-shared/test';
import { setViewportWidth } from '@finos/legend-dev-utils/jest/mockMatchMedia';
import {
  TEST__provideMockLegendMarketplaceBaseStore,
  TEST__setUpMarketplaceLakehouse,
} from '../__test-utils__/LegendMarketplaceStoreTestUtils.js';
import { TEST__getTestLegendMarketplaceApplicationConfig } from '../../application/__test-utils__/LegendMarketplaceApplicationTestUtils.js';
import { LegendMarketplacePluginManager } from '../../application/LegendMarketplacePluginManager.js';
import { LEGEND_MARKETPLACE_TEST_ID } from '../../__lib__/LegendMarketplaceTesting.js';
import { LEGEND_MARKETPLACE_APP_EVENT } from '../../__lib__/LegendMarketplaceAppEvent.js';
import { LEGEND_MARKETPLACE_ROUTE_PATTERN } from '../../__lib__/LegendMarketplaceNavigation.js';
import { LegendMarketplaceTelemetryHelper } from '../../__lib__/LegendMarketplaceTelemetryHelper.js';

const PHONE_WIDTH = 375;
const DESKTOP_WIDTH = 1280;
const DEFAULT_WIDTH = 1024;
jest.mock('react-oidc-context', () => {
  const { MOCK__reactOIDCContext } = jest.requireActual<{
    MOCK__reactOIDCContext: { useAuth: () => unknown };
  }>('@finos/legend-shared/test');
  const auth = MOCK__reactOIDCContext.useAuth();
  return { ...MOCK__reactOIDCContext, useAuth: () => auth };
});

const THEME_TOGGLE_LABELS = ['Switch to Dark Mode', 'Switch to Light Mode'];
const PAGE_TITLES = [
  'Home',
  'Data Spaces',
  'Data Products',
  'Data APIs',
  'Intelligence and AI Agents',
  'Terminals and Addons',
];

const setUpHeader = async (options: {
  enableResponsiveLayout: boolean;
  viewportWidth: number;
}) => {
  setViewportWidth(options.viewportWidth);
  const pluginManager = LegendMarketplacePluginManager.create();
  const MOCK__baseStore = await TEST__provideMockLegendMarketplaceBaseStore({
    pluginManager,
    applicationStore: new ApplicationStore(
      TEST__getTestLegendMarketplaceApplicationConfig({
        enableResponsiveLayout: options.enableResponsiveLayout,
      }),
      pluginManager,
    ),
  });
  await TEST__setUpMarketplaceLakehouse(MOCK__baseStore);
  return {
    MOCK__baseStore,
    header: screen.getByTestId(LEGEND_MARKETPLACE_TEST_ID.HEADER),
  };
};

const openNavDrawer = async (): Promise<HTMLElement> => {
  fireEvent.click(
    screen.getByTestId(LEGEND_MARKETPLACE_TEST_ID.HEADER_MENU_BUTTON),
  );
  return screen.findByTestId(LEGEND_MARKETPLACE_TEST_ID.MOBILE_NAV_DRAWER);
};

afterEach(() => {
  setViewportWidth(DEFAULT_WIDTH);
});

describe(unitTest('LegendMarketplaceHeader layout'), () => {
  test('shows the page tabs on a phone while the responsive layout is off', async () => {
    const { header } = await setUpHeader({
      enableResponsiveLayout: false,
      viewportWidth: PHONE_WIDTH,
    });

    expect(within(header).getByText('Data Spaces')).toBeDefined();
    expect(
      screen.queryByTestId(LEGEND_MARKETPLACE_TEST_ID.HEADER_MENU_BUTTON),
    ).toBeNull();
  });

  test('replaces the page tabs with a menu button on a phone', async () => {
    const { header } = await setUpHeader({
      enableResponsiveLayout: true,
      viewportWidth: PHONE_WIDTH,
    });

    expect(within(header).queryByText('Data Spaces')).toBeNull();
    expect(
      within(header)
        .getByTestId(LEGEND_MARKETPLACE_TEST_ID.HEADER_MENU_BUTTON)
        .getAttribute('aria-label'),
    ).toBe('Open navigation menu');
  });

  test('labels the header icons and moves the theme toggle into the drawer on a phone', async () => {
    const { header } = await setUpHeader({
      enableResponsiveLayout: true,
      viewportWidth: PHONE_WIDTH,
    });

    ['Account menu', 'Cart', 'Help'].forEach((name) =>
      expect(within(header).getByRole('button', { name })).toBeDefined(),
    );
    THEME_TOGGLE_LABELS.forEach((label) =>
      expect(header.querySelector(`[data-tooltip="${label}"]`)).toBeNull(),
    );
  });

  test('marks the help menu button as expanded while its menu is open', async () => {
    const { header } = await setUpHeader({
      enableResponsiveLayout: true,
      viewportWidth: PHONE_WIDTH,
    });
    const helpButton = within(header).getByRole('button', { name: 'Help' });

    expect(helpButton.getAttribute('aria-haspopup')).toBe('menu');
    expect(helpButton.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(helpButton);

    expect(await screen.findByRole('menu')).toBeDefined();
    expect(helpButton.getAttribute('aria-expanded')).toBe('true');
  });

  test('keeps the page tabs on a desktop', async () => {
    const { header } = await setUpHeader({
      enableResponsiveLayout: true,
      viewportWidth: DESKTOP_WIDTH,
    });

    expect(within(header).getByText('Data Spaces')).toBeDefined();
    expect(
      screen.queryByTestId(LEGEND_MARKETPLACE_TEST_ID.HEADER_MENU_BUTTON),
    ).toBeNull();
    expect(
      THEME_TOGGLE_LABELS.some(
        (label) => header.querySelector(`[data-tooltip="${label}"]`) !== null,
      ),
    ).toBe(true);
  });
});

describe(unitTest('LegendMarketplaceMobileNavDrawer'), () => {
  test('is a labelled dialog that closes from its close button', async () => {
    await setUpHeader({
      enableResponsiveLayout: true,
      viewportWidth: PHONE_WIDTH,
    });

    await openNavDrawer();
    const dialog = screen.getByRole('dialog', { name: 'Menu' });
    expect(
      screen
        .getByTestId(LEGEND_MARKETPLACE_TEST_ID.HEADER_MENU_BUTTON)
        .getAttribute('aria-controls'),
    ).toBe(dialog.id);
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Close navigation menu' }),
    );

    await waitFor(() =>
      expect(
        screen.queryByTestId(LEGEND_MARKETPLACE_TEST_ID.MOBILE_NAV_DRAWER),
      ).toBeNull(),
    );
  });

  test('stays closed when the layout leaves and re-enters the compact width', async () => {
    await setUpHeader({
      enableResponsiveLayout: true,
      viewportWidth: PHONE_WIDTH,
    });

    await openNavDrawer();
    act(() => setViewportWidth(DESKTOP_WIDTH));
    await waitFor(() =>
      expect(
        screen.queryByTestId(LEGEND_MARKETPLACE_TEST_ID.HEADER_MENU_BUTTON),
      ).toBeNull(),
    );
    act(() => setViewportWidth(PHONE_WIDTH));

    const menuButton = await screen.findByTestId(
      LEGEND_MARKETPLACE_TEST_ID.HEADER_MENU_BUTTON,
    );
    expect(menuButton.getAttribute('aria-expanded')).toBe('false');
    expect(
      screen.queryByTestId(LEGEND_MARKETPLACE_TEST_ID.MOBILE_NAV_DRAWER),
    ).toBeNull();
  });

  test('navigates to the selected page, logs the tab click and closes', async () => {
    const { MOCK__baseStore } = await setUpHeader({
      enableResponsiveLayout: true,
      viewportWidth: PHONE_WIDTH,
    });
    const applicationStore = MOCK__baseStore.applicationStore;
    const goToLocation = createSpy(
      applicationStore.navigationService.navigator,
      'goToLocation',
    ).mockImplementation(noop);
    const logEvent_ClickHeadertab = createSpy(
      LegendMarketplaceTelemetryHelper,
      'logEvent_ClickHeadertab',
    ).mockImplementation(noop);

    const drawer = await openNavDrawer();
    PAGE_TITLES.forEach((title) =>
      expect(within(drawer).getByText(title)).toBeDefined(),
    );
    fireEvent.click(within(drawer).getByText('Data Products'));

    expect(goToLocation).toHaveBeenCalledWith(
      LEGEND_MARKETPLACE_ROUTE_PATTERN.LAKEHOUSE_ACCESS_SEARCH_RESULTS,
    );
    expect(logEvent_ClickHeadertab).toHaveBeenCalledWith(
      applicationStore.telemetryService,
      'Data Products',
    );
    await waitFor(() =>
      expect(
        screen.queryByTestId(LEGEND_MARKETPLACE_TEST_ID.MOBILE_NAV_DRAWER),
      ).toBeNull(),
    );
  });

  test('goes to the home page from its first row', async () => {
    const { MOCK__baseStore } = await setUpHeader({
      enableResponsiveLayout: true,
      viewportWidth: PHONE_WIDTH,
    });
    const goToLocation = createSpy(
      MOCK__baseStore.applicationStore.navigationService.navigator,
      'goToLocation',
    ).mockImplementation(noop);

    const drawer = await openNavDrawer();
    const pageRows = within(
      within(drawer).getByRole('navigation'),
    ).getAllByRole('button');
    expect(pageRows[0]?.textContent).toBe('Home');
    fireEvent.click(guaranteeNonNullable(pageRows[0]));

    expect(goToLocation).toHaveBeenCalledWith(
      LEGEND_MARKETPLACE_ROUTE_PATTERN.HOME_PAGE,
    );
  });

  test('offers no feedback on a data product page, where the AI chat replaces it', async () => {
    const { MOCK__baseStore } = await setUpHeader({
      enableResponsiveLayout: true,
      viewportWidth: PHONE_WIDTH,
    });
    createSpy(
      MOCK__baseStore.applicationStore.navigationService.navigator,
      'getCurrentLocation',
    ).mockReturnValue('/dataProduct/deployed/example-product/1');

    const drawer = await openNavDrawer();

    expect(within(drawer).getByText('Home')).toBeDefined();
    expect(within(drawer).queryByText('Send feedback')).toBeNull();
  });

  test('opens the feedback panel and returns focus to the menu button', async () => {
    const { MOCK__baseStore } = await setUpHeader({
      enableResponsiveLayout: true,
      viewportWidth: PHONE_WIDTH,
    });

    act(() =>
      screen.getByTestId(LEGEND_MARKETPLACE_TEST_ID.HEADER_MENU_BUTTON).focus(),
    );
    const drawer = await openNavDrawer();
    fireEvent.click(within(drawer).getByText('Send feedback'));

    expect(MOCK__baseStore.isFeedbackWidgetOpen).toBe(true);
    const popup = guaranteeNonNullable(
      (await screen.findByText('Marketplace Feedback')).closest<HTMLElement>(
        '.legend-marketplace-feedback-widget__popup',
      ),
    );
    expect(popup.style.top).toBe('');
    expect(popup.style.left).toBe('');

    fireEvent.click(
      within(popup).getByRole('button', { name: 'Close feedback' }),
    );

    await waitFor(() =>
      expect(document.activeElement).toBe(
        screen.getByTestId(LEGEND_MARKETPLACE_TEST_ID.HEADER_MENU_BUTTON),
      ),
    );
  });

  test('switches the color theme', async () => {
    const { MOCK__baseStore } = await setUpHeader({
      enableResponsiveLayout: true,
      viewportWidth: PHONE_WIDTH,
    });
    const applicationStore = MOCK__baseStore.applicationStore;
    const setColorTheme = createSpy(
      applicationStore.layoutService,
      'setColorTheme',
    ).mockImplementation(noop);
    const logEvent_ToggleThemeMode = createSpy(
      LegendMarketplaceTelemetryHelper,
      'logEvent_ToggleThemeMode',
    ).mockImplementation(noop);
    const isDarkMode =
      !applicationStore.layoutService.TEMPORARY__isLightColorThemeEnabled;

    const drawer = await openNavDrawer();
    fireEvent.click(
      within(drawer).getByText(
        isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode',
      ),
    );

    expect(setColorTheme).toHaveBeenCalledWith(
      isDarkMode
        ? LEGEND_APPLICATION_COLOR_THEME.HIGH_CONTRAST_LIGHT
        : LEGEND_APPLICATION_COLOR_THEME.HIGH_CONTRAST_DARK,
      { persist: true },
    );
    expect(logEvent_ToggleThemeMode).toHaveBeenCalledWith(
      applicationStore.telemetryService,
      !isDarkMode,
    );
    expect(
      screen.getByTestId(LEGEND_MARKETPLACE_TEST_ID.MOBILE_NAV_DRAWER),
    ).toBeDefined();
  });

  test('signs out at the identity provider', async () => {
    const { MOCK__baseStore } = await setUpHeader({
      enableResponsiveLayout: true,
      viewportWidth: PHONE_WIDTH,
    });
    const applicationStore = MOCK__baseStore.applicationStore;
    const auth = useAuth();
    const signoutRedirect = createSpy(auth, 'signoutRedirect').mockReturnValue(
      new Promise(noop),
    );
    const removeUser = createSpy(auth, 'removeUser');
    const setAccessToken = createSpy(applicationStore, 'setAccessToken');
    const goToLocation = createSpy(
      applicationStore.navigationService.navigator,
      'goToLocation',
    ).mockImplementation(noop);

    const drawer = await openNavDrawer();
    fireEvent.click(
      within(drawer).getByTestId(LEGEND_MARKETPLACE_TEST_ID.SIGN_OUT_BUTTON),
    );

    expect(setAccessToken).toHaveBeenCalledWith(undefined);
    expect(signoutRedirect).toHaveBeenCalledTimes(1);
    expect(removeUser).not.toHaveBeenCalled();
    expect(goToLocation).not.toHaveBeenCalled();
  });

  test.each([
    ['resolves without redirecting', (): Promise<void> => Promise.resolve()],
    [
      'throws',
      (): Promise<void> => Promise.reject(new Error('No end session endpoint')),
    ],
  ])(
    'signs out locally when the identity provider redirect %s',
    async (_description, signoutRedirectResult) => {
      const { MOCK__baseStore } = await setUpHeader({
        enableResponsiveLayout: true,
        viewportWidth: PHONE_WIDTH,
      });
      const applicationStore = MOCK__baseStore.applicationStore;
      const auth = useAuth();
      createSpy(auth, 'signoutRedirect').mockImplementation(
        signoutRedirectResult,
      );
      const removeUser = createSpy(auth, 'removeUser').mockResolvedValue(
        undefined,
      );
      const warn = createSpy(applicationStore.logService, 'warn');
      const alertUnhandledError = createSpy(
        applicationStore,
        'alertUnhandledError',
      );
      const goToLocation = createSpy(
        applicationStore.navigationService.navigator,
        'goToLocation',
      ).mockImplementation(noop);

      removeUser.mockClear();
      const drawer = await openNavDrawer();
      fireEvent.click(
        within(drawer).getByTestId(LEGEND_MARKETPLACE_TEST_ID.SIGN_OUT_BUTTON),
      );

      await waitFor(() =>
        expect(goToLocation).toHaveBeenCalledWith(
          LEGEND_MARKETPLACE_ROUTE_PATTERN.HOME_PAGE,
        ),
      );
      expect(removeUser).toHaveBeenCalledTimes(1);
      expect(warn).toHaveBeenCalledWith(
        expect.objectContaining({
          name: LEGEND_MARKETPLACE_APP_EVENT.SIGN_OUT_REDIRECT_FAILURE,
        }),
        expect.any(String),
      );
      expect(alertUnhandledError).not.toHaveBeenCalled();
    },
  );

  test('offers no sign out to a signed-out user', async () => {
    jest.replaceProperty(useAuth(), 'isAuthenticated', false);
    await setUpHeader({
      enableResponsiveLayout: true,
      viewportWidth: PHONE_WIDTH,
    });

    const drawer = await openNavDrawer();

    expect(within(drawer).getByText('Send feedback')).toBeDefined();
    expect(
      within(drawer).queryByTestId(LEGEND_MARKETPLACE_TEST_ID.SIGN_OUT_BUTTON),
    ).toBeNull();
  });
});
