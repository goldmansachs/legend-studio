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

import type { BrowserContext } from '@playwright/test';

/** The identity provider `setupMarketplace()` configures; nothing answers it, so redirects to it fail. */
export const TEST_OIDC_AUTHORITY = 'http://localhost:6490/auth';
export const TEST_OIDC_CLIENT_ID = 'e2e-test-client';
export const TEST_USER_ID = 'test-user';

const TOKEN_LIFETIME_IN_SECONDS = 3600;

/** Where the user is stored, under the key `oidc-client-ts` reads it from. */
export const TEST_OIDC_USER_STORAGE_KEY = `oidc.user:${TEST_OIDC_AUTHORITY}:${TEST_OIDC_CLIENT_ID}`;

const SEEDED_MARKER_STORAGE_KEY = 'e2e.authSeeded';

/**
 * Signs the test user in on the tab's first page load only, so protected pages
 * render without a sign-in redirect and a sign out survives reloads.
 */
export const seedAuthenticatedUser = async (
  context: BrowserContext,
): Promise<void> => {
  await context.addInitScript(
    ({ storageKey, markerKey, userId, issuer, audience, lifetime }) => {
      if (window.sessionStorage.getItem(markerKey) !== null) {
        return;
      }
      window.sessionStorage.setItem(markerKey, 'true');
      const issuedAt = Math.floor(Date.now() / 1000);
      window.sessionStorage.setItem(
        storageKey,
        JSON.stringify({
          access_token: 'e2e-access-token',
          token_type: 'Bearer',
          scope: 'openid profile',
          profile: {
            sub: userId,
            iss: issuer,
            aud: audience,
            iat: issuedAt,
            exp: issuedAt + lifetime,
          },
          expires_at: issuedAt + lifetime,
        }),
      );
    },
    {
      storageKey: TEST_OIDC_USER_STORAGE_KEY,
      markerKey: SEEDED_MARKER_STORAGE_KEY,
      userId: TEST_USER_ID,
      issuer: TEST_OIDC_AUTHORITY,
      audience: TEST_OIDC_CLIENT_ID,
      lifetime: TOKEN_LIFETIME_IN_SECONDS,
    },
  );
};
