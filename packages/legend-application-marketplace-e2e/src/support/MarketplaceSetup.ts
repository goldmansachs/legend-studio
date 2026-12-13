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

import { expect, type Page, type Request, type Route } from '@playwright/test';
import {
  seedAuthenticatedUser,
  TEST_OIDC_AUTHORITY,
  TEST_OIDC_CLIENT_ID,
  TEST_USER_ID,
} from './AuthSeed.js';
import {
  DATA_SPACE_ENTITY,
  DATA_SPACE_SEARCH_RESPONSE,
} from './SearchAnswers.js';

const IDENTITY_PROVIDER_DISCOVERY_URL = `${TEST_OIDC_AUTHORITY}/.well-known/openid-configuration`;

/** Where the Marketplace dev server serves the app from. */
export const APP_ORIGIN = 'http://localhost:9008';

export interface MarketplaceBackends {
  /**
   * Backend calls that no handler answered, each with a `501` naming it.
   * Assert this stays empty.
   */
  unmockedCalls: string[];
  /** Identity provider discovery calls, answered with a `501` so sign-in and sign-out redirects fail. */
  identityProviderDiscoveryCalls: string[];
}

interface BackendAnswer {
  path: RegExp;
  json: unknown;
}

/**
 * The `GET` answers that let the home page, the header and the Data APIs page
 * load (the user, an empty cart, no data products, tasks or services) and a
 * DataSpaces search find a page of example DataSpaces.
 */
const BACKEND_ANSWERS: BackendAnswer[] = [
  { path: /^\/api\/server\/v1\/currentUser$/u, json: TEST_USER_ID },
  {
    path: /^\/api\/pure\/v1\/protocol\/pure\/getClassifierPathMap$/u,
    json: [],
  },
  {
    path: /^\/api\/pure\/v1\/protocol\/pure\/getSubtypeInfo$/u,
    json: { storeSubtypes: [], functionActivatorSubtypes: [] },
  },
  { path: /^\/api\/v1\/cart\/[^/]+$/u, json: {} },
  {
    path: /^\/api\/v1\/cart\/[^/]+\/summary$/u,
    json: { total_items: 0, total_cost: 0, formatted_total_cost: '$0.00' },
  },
  { path: /^\/api\/v1\/analytics\/top-products\/[^/]+$/u, json: [] },
  { path: /^\/api\/service\/v1\/list\/detailsFromCache$/u, json: [] },
  {
    path: /^\/api\/datacontractsReader\/tasks\/pending$/u,
    json: { privilegeManager: [], dataOwner: [], contracts: {} },
  },
  { path: /^\/api\/v1\/autosuggest\/dataSpaces$/u, json: { results: [] } },
  {
    path: /^\/api\/v1\/search\/dataSpaces$/u,
    json: DATA_SPACE_SEARCH_RESPONSE,
  },
  {
    path: /^\/depot\/api\/projects\/[^/]+\/[^/]+\/versions\/[^/]+\/entities\/[^/]+$/u,
    json: DATA_SPACE_ENTITY,
  },
];

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const getRecord = (
  value: Record<string, unknown>,
  key: string,
): Record<string, unknown> => {
  const child = value[key];
  return isRecord(child) ? child : {};
};

/**
 * The CORS headers a backend on another origin must send back: the app sends
 * credentials, so they name the calling origin instead of a wildcard.
 */
const corsHeaders = (request: Request): Record<string, string> => ({
  'access-control-allow-origin': request.headers().origin ?? APP_ORIGIN,
  'access-control-allow-credentials': 'true',
  'access-control-allow-methods': 'GET,POST,PUT,DELETE,OPTIONS',
  'access-control-allow-headers':
    request.headers()['access-control-request-headers'] ??
    'content-type,accept,authorization',
});

/**
 * The dev server's `config.json` with the test identity provider and the
 * responsive layout flag set as the test asks.
 */
const buildTestConfig = (
  config: unknown,
  enableResponsiveLayout: boolean,
): Record<string, unknown> => {
  if (!isRecord(config)) {
    throw new Error(
      `The Marketplace dev server's config.json is not a JSON object: run 'yarn workspace @finos/legend-application-marketplace-deployment setup'`,
    );
  }
  const marketplace = getRecord(config, 'marketplace');
  const oidcConfig = getRecord(marketplace, 'oidcConfig');
  const extensions = getRecord(config, 'extensions');
  return {
    ...config,
    marketplace: {
      ...marketplace,
      oidcConfig: {
        ...oidcConfig,
        authProviderProps: {
          ...getRecord(oidcConfig, 'authProviderProps'),
          authority: TEST_OIDC_AUTHORITY,
          client_id: TEST_OIDC_CLIENT_ID,
        },
      },
    },
    extensions: {
      ...extensions,
      core: {
        ...getRecord(extensions, 'core'),
        TEMPORARY__enableResponsiveLayout: enableResponsiveLayout,
      },
    },
  };
};

/**
 * Answers preflights, then images with a `404`, then `BACKEND_ANSWERS`;
 * records any other call, discovery apart from the rest, with a `501`.
 */
const answerBackendCall = async (
  route: Route,
  { unmockedCalls, identityProviderDiscoveryCalls }: MarketplaceBackends,
): Promise<void> => {
  const request = route.request();
  if (request.method() === 'OPTIONS') {
    await route.fulfill({ status: 204, headers: corsHeaders(request) });
    return;
  }
  if (request.resourceType() === 'image') {
    await route.fulfill({ status: 404, headers: corsHeaders(request) });
    return;
  }
  const url = new URL(request.url());
  const answer =
    request.method() === 'GET'
      ? BACKEND_ANSWERS.find(({ path }) => path.test(url.pathname))
      : undefined;
  if (answer) {
    await route.fulfill({ json: answer.json, headers: corsHeaders(request) });
    return;
  }
  const call = `${request.method()} ${url.origin}${url.pathname}`;
  if (`${url.origin}${url.pathname}` === IDENTITY_PROVIDER_DISCOVERY_URL) {
    identityProviderDiscoveryCalls.push(call);
  } else {
    unmockedCalls.push(call);
  }
  await route.fulfill({
    status: 501,
    headers: corsHeaders(request),
    json: {
      status: 501,
      message: `Unmocked backend endpoint called in e2e test: ${call}: add a handler in MarketplaceSetup.ts`,
    },
  });
};

/**
 * Signs the test user in and answers every request outside the app's origin in
 * the browser, for every tab of the test's context, before the test navigates.
 */
export const setupMarketplace = async (
  page: Page,
  { enableResponsiveLayout }: { enableResponsiveLayout: boolean },
): Promise<MarketplaceBackends> => {
  const context = page.context();
  const backends: MarketplaceBackends = {
    unmockedCalls: [],
    identityProviderDiscoveryCalls: [],
  };

  await seedAuthenticatedUser(context);
  await context.route(/\/marketplace\/config\.json$/u, async (route) => {
    const response = await route.fetch();
    const config: unknown = await response.json();
    await route.fulfill({
      json: buildTestConfig(config, enableResponsiveLayout),
    });
  });
  await context.route(
    (url) => url.origin !== APP_ORIGIN,
    (route) => answerBackendCall(route, backends),
  );

  return backends;
};

/** Opens the home page and waits for the header. */
export const openHome = async (page: Page): Promise<void> => {
  await page.goto('./');
  await expect(page.getByRole('banner')).toBeVisible();
};
