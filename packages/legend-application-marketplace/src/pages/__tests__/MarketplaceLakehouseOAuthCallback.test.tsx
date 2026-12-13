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
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { ApplicationStore } from '@finos/legend-application';
import { integrationTest } from '@finos/legend-shared/test';
import {
  TEST__provideMockLegendMarketplaceBaseStore,
  TEST__setUpMarketplaceLakehouse,
} from '../../components/__test-utils__/LegendMarketplaceStoreTestUtils.js';
import { TEST__getTestLegendMarketplaceApplicationConfig } from '../../application/__test-utils__/LegendMarketplaceApplicationTestUtils.js';
import { LegendMarketplacePluginManager } from '../../application/LegendMarketplacePluginManager.js';
import { LEGEND_MARKETPLACE_ROUTE_PATTERN } from '../../__lib__/LegendMarketplaceNavigation.js';

const MOCK__useAuth = jest.fn<() => unknown>();

jest.mock('react-oidc-context', () => {
  const { MOCK__reactOIDCContext: mockContext } = jest.requireActual<{
    MOCK__reactOIDCContext: Record<string, unknown>;
  }>('@finos/legend-shared/test');
  return { ...mockContext, useAuth: () => MOCK__useAuth() };
});

const STATE_NOT_FOUND_ERROR = {
  source: 'signinCallback',
  name: 'Error',
  message: 'No matching state found in storage',
};

const ACCESS_DENIED_ERROR = {
  source: 'signinCallback',
  name: 'ErrorResponse',
  message: 'access_denied',
};

const setUpCallbackPage = async (options: {
  enableSessionRecovery: boolean;
  error: { source: string; name: string; message: string };
}) => {
  const signinRedirect = jest.fn(() => Promise.resolve(null));
  MOCK__useAuth.mockReturnValue({
    isLoading: false,
    isAuthenticated: false,
    user: undefined,
    activeNavigator: undefined,
    settings: {},
    error: options.error,
    signinRedirect,
    signoutRedirect: jest.fn(),
    removeUser: jest.fn(),
  });
  const pluginManager = LegendMarketplacePluginManager.create();
  const MOCK__baseStore = await TEST__provideMockLegendMarketplaceBaseStore({
    pluginManager,
    applicationStore: new ApplicationStore(
      TEST__getTestLegendMarketplaceApplicationConfig({
        oidcConfig: {
          redirectPath: LEGEND_MARKETPLACE_ROUTE_PATTERN.OAUTH_CALLBACK,
          silentRedirectPath: LEGEND_MARKETPLACE_ROUTE_PATTERN.OAUTH_CALLBACK,
          authProviderProps: {},
          enableSessionRecovery: options.enableSessionRecovery,
        },
      }),
      pluginManager,
    ),
  });
  await TEST__setUpMarketplaceLakehouse(
    MOCK__baseStore,
    LEGEND_MARKETPLACE_ROUTE_PATTERN.OAUTH_CALLBACK,
  );
  const homeAddress =
    MOCK__baseStore.applicationStore.navigationService.navigator.generateAddress(
      LEGEND_MARKETPLACE_ROUTE_PATTERN.HOME_PAGE,
    );
  return {
    signinRedirect,
    homeAddress,
    homePath: new URL(homeAddress).pathname,
  };
};

afterEach(() => {
  window.sessionStorage.clear();
  window.history.replaceState(null, '', '/');
});

describe(integrationTest('Sign-in callback recovery'), () => {
  test('restarts sign-in from the home page when session recovery is enabled in the config', async () => {
    const { signinRedirect, homeAddress, homePath } = await setUpCallbackPage({
      enableSessionRecovery: true,
      error: STATE_NOT_FOUND_ERROR,
    });

    await waitFor(() => expect(signinRedirect).toHaveBeenCalledTimes(1));
    expect(signinRedirect).toHaveBeenCalledWith({ state: homePath });
    expect(window.location.href).toBe(homeAddress);
    screen.getByRole('status');
  });

  test('shows the failure with a focused 44px Sign in again action that restarts sign-in', async () => {
    const { signinRedirect, homePath } = await setUpCallbackPage({
      enableSessionRecovery: true,
      error: ACCESS_DENIED_ERROR,
    });

    const heading = await screen.findByRole('heading', {
      name: 'Sign-in could not be completed',
    });
    expect(heading.closest('[role="alert"]')).not.toBeNull();
    const signInAgainButton = screen.getByRole('button', {
      name: 'Sign in again',
    });
    expect(
      signInAgainButton.classList.contains(
        'legend-marketplace-oauth-callback__action',
      ),
    ).toBe(true);
    expect(document.activeElement).toBe(signInAgainButton);
    expect(signinRedirect).not.toHaveBeenCalled();

    fireEvent.click(signInAgainButton);

    expect(signinRedirect).toHaveBeenCalledTimes(1);
    expect(signinRedirect).toHaveBeenCalledWith({ state: homePath });
    expect(screen.queryByRole('button', { name: 'Sign in again' })).toBeNull();
    screen.getByRole('status');
  });

  test('keeps waiting on the callback page when session recovery is off', async () => {
    const { signinRedirect } = await setUpCallbackPage({
      enableSessionRecovery: false,
      error: ACCESS_DENIED_ERROR,
    });

    expect((await screen.findByRole('status')).textContent).toContain(
      'Authenticating...',
    );
    expect(screen.queryByRole('button', { name: 'Sign in again' })).toBeNull();
    expect(signinRedirect).not.toHaveBeenCalled();
  });
});
