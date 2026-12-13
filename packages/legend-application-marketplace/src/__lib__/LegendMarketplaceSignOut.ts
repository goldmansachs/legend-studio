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

import type { AuthContextProps } from 'react-oidc-context';
import { assertErrorThrown, LogEvent } from '@finos/legend-shared';
import type { LegendMarketplaceBaseStore } from '../stores/LegendMarketplaceBaseStore.js';
import { LEGEND_MARKETPLACE_APP_EVENT } from './LegendMarketplaceAppEvent.js';
import { LEGEND_MARKETPLACE_ROUTE_PATTERN } from './LegendMarketplaceNavigation.js';

/**
 * Clears the token, keeps this tab signed out and ends the identity provider session; when
 * `signoutRedirect` settles instead of leaving the page, signs out on this device only.
 */
export const signOut = async (
  auth: Pick<AuthContextProps, 'signoutRedirect' | 'removeUser'>,
  marketplaceBaseStore: LegendMarketplaceBaseStore,
): Promise<void> => {
  const applicationStore = marketplaceBaseStore.applicationStore;
  applicationStore.setAccessToken(undefined);
  marketplaceBaseStore.setSignedOutLocally(true);
  try {
    await auth.signoutRedirect();
    applicationStore.logService.warn(
      LogEvent.create(LEGEND_MARKETPLACE_APP_EVENT.SIGN_OUT_REDIRECT_FAILURE),
      'Identity provider sign out did not redirect, signing out on this device only',
    );
  } catch (error) {
    assertErrorThrown(error);
    applicationStore.logService.warn(
      LogEvent.create(LEGEND_MARKETPLACE_APP_EVENT.SIGN_OUT_REDIRECT_FAILURE),
      error,
    );
  }
  await auth.removeUser();
  applicationStore.notificationService.notifyWarning(
    'Signed out on this device only: the identity provider session may still be active',
  );
  applicationStore.navigationService.navigator.goToLocation(
    LEGEND_MARKETPLACE_ROUTE_PATTERN.HOME_PAGE,
  );
};
