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

import { beforeEach, describe, expect, jest, test } from '@jest/globals';
import { ApplicationStore } from '@finos/legend-application';
import { noop } from '@finos/legend-shared';
import { createSpy, unitTest } from '@finos/legend-shared/test';
import { TEST__getTestLegendMarketplaceApplicationConfig } from '../../application/__test-utils__/LegendMarketplaceApplicationTestUtils.js';
import { LegendMarketplacePluginManager } from '../../application/LegendMarketplacePluginManager.js';
import { LegendMarketplaceBaseStore } from '../../stores/LegendMarketplaceBaseStore.js';
import { LEGEND_MARKETPLACE_APP_EVENT } from '../LegendMarketplaceAppEvent.js';
import { LEGEND_MARKETPLACE_ROUTE_PATTERN } from '../LegendMarketplaceNavigation.js';
import { signOut } from '../LegendMarketplaceSignOut.js';

const createBaseStore = (): LegendMarketplaceBaseStore =>
  new LegendMarketplaceBaseStore(
    new ApplicationStore(
      TEST__getTestLegendMarketplaceApplicationConfig(),
      LegendMarketplacePluginManager.create(),
    ),
  );

const createAuth = (signoutRedirect: () => Promise<void>) => ({
  signoutRedirect: jest.fn(signoutRedirect),
  removeUser: jest.fn(() => Promise.resolve()),
});

const flushPromises = (): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, 0));

beforeEach(() => {
  window.sessionStorage.clear();
});

describe(unitTest('Marketplace sign out'), () => {
  test('clears the token, keeps this tab signed out and redirects to the identity provider', async () => {
    const marketplaceBaseStore = createBaseStore();
    const applicationStore = marketplaceBaseStore.applicationStore;
    applicationStore.setAccessToken('example-token');
    const auth = createAuth(() => new Promise(noop));

    signOut(auth, marketplaceBaseStore).catch(noop);
    await flushPromises();

    expect(applicationStore.getAccessToken()).toBeUndefined();
    expect(auth.signoutRedirect).toHaveBeenCalledTimes(1);
    expect(auth.removeUser).not.toHaveBeenCalled();
    expect(marketplaceBaseStore.isSignedOutLocally).toBe(true);
    expect(createBaseStore().isSignedOutLocally).toBe(true);
  });

  test('signs out on this device only when the redirect resolves without leaving', async () => {
    const marketplaceBaseStore = createBaseStore();
    const applicationStore = marketplaceBaseStore.applicationStore;
    const warn = createSpy(applicationStore.logService, 'warn');
    const notifyWarning = createSpy(
      applicationStore.notificationService,
      'notifyWarning',
    );
    const goToLocation = createSpy(
      applicationStore.navigationService.navigator,
      'goToLocation',
    ).mockImplementation(noop);
    const auth = createAuth(() => Promise.resolve());

    await signOut(auth, marketplaceBaseStore);

    expect(warn).toHaveBeenCalledWith(
      expect.objectContaining({
        name: LEGEND_MARKETPLACE_APP_EVENT.SIGN_OUT_REDIRECT_FAILURE,
      }),
      expect.any(String),
    );
    expect(auth.removeUser).toHaveBeenCalledTimes(1);
    expect(notifyWarning).toHaveBeenCalledTimes(1);
    expect(goToLocation).toHaveBeenCalledWith(
      LEGEND_MARKETPLACE_ROUTE_PATTERN.HOME_PAGE,
    );
    expect(marketplaceBaseStore.isSignedOutLocally).toBe(true);
  });

  test('logs why the redirect failed when it rejects, then signs out on this device only', async () => {
    const marketplaceBaseStore = createBaseStore();
    const applicationStore = marketplaceBaseStore.applicationStore;
    const warn = createSpy(applicationStore.logService, 'warn');
    createSpy(
      applicationStore.navigationService.navigator,
      'goToLocation',
    ).mockImplementation(noop);
    const error = new Error('No end session endpoint');
    const auth = createAuth(() => Promise.reject(error));

    await signOut(auth, marketplaceBaseStore);

    expect(warn).toHaveBeenCalledWith(
      expect.objectContaining({
        name: LEGEND_MARKETPLACE_APP_EVENT.SIGN_OUT_REDIRECT_FAILURE,
      }),
      error,
    );
    expect(auth.removeUser).toHaveBeenCalledTimes(1);
  });
});
