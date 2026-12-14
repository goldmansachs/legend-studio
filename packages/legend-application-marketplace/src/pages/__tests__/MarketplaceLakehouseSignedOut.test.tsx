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
import { useAuth } from 'react-oidc-context';
import { unitTest } from '@finos/legend-shared/test';
import {
  TEST__provideMockLegendMarketplaceBaseStore,
  TEST__setUpMarketplaceLakehouse,
} from '../../components/__test-utils__/LegendMarketplaceStoreTestUtils.js';

jest.mock('react-oidc-context', () => {
  const { MOCK__reactOIDCContext } = jest.requireActual<{
    MOCK__reactOIDCContext: { useAuth: () => unknown };
  }>('@finos/legend-shared/test');
  const auth = MOCK__reactOIDCContext.useAuth();
  return { ...MOCK__reactOIDCContext, useAuth: () => auth };
});

const SIGNED_OUT_TITLE = 'You are signed out';

afterEach(() => {
  window.sessionStorage.clear();
});

describe(unitTest('Protected pages after a sign out in this tab'), () => {
  test('show the signed-out page until the user signs in again', async () => {
    jest.replaceProperty(useAuth(), 'isAuthenticated', false);
    const MOCK__baseStore = await TEST__provideMockLegendMarketplaceBaseStore();
    MOCK__baseStore.setSignedOutLocally(true);
    await TEST__setUpMarketplaceLakehouse(MOCK__baseStore);

    expect(
      await screen.findByRole('heading', { name: SIGNED_OUT_TITLE }),
    ).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    await waitFor(() =>
      expect(
        screen.queryByRole('heading', { name: SIGNED_OUT_TITLE }),
      ).toBeNull(),
    );
    expect(MOCK__baseStore.isSignedOutLocally).toBe(false);
    expect(window.sessionStorage.length).toBe(0);
  });

  test('stop showing the signed-out page once the user is signed in again', async () => {
    const MOCK__baseStore = await TEST__provideMockLegendMarketplaceBaseStore();
    MOCK__baseStore.setSignedOutLocally(true);
    const { renderResult } =
      await TEST__setUpMarketplaceLakehouse(MOCK__baseStore);

    await waitFor(() => expect(MOCK__baseStore.isSignedOutLocally).toBe(false));
    expect(window.sessionStorage.length).toBe(0);
    renderResult.unmount();

    jest.replaceProperty(useAuth(), 'isAuthenticated', false);
    await TEST__setUpMarketplaceLakehouse(MOCK__baseStore);

    expect(
      screen.queryByRole('heading', { name: SIGNED_OUT_TITLE }),
    ).toBeNull();
  });

  test('stay visible to a user who is still signed in', async () => {
    const MOCK__baseStore = await TEST__provideMockLegendMarketplaceBaseStore();
    MOCK__baseStore.setSignedOutLocally(true);
    await TEST__setUpMarketplaceLakehouse(MOCK__baseStore);

    expect(
      screen.queryByRole('heading', { name: SIGNED_OUT_TITLE }),
    ).toBeNull();
  });
});
