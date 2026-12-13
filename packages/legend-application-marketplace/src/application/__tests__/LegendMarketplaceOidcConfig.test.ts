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

import { describe, expect, jest, test } from '@jest/globals';
import { User } from 'oidc-client-ts';
import { guaranteeNonNullable } from '@finos/legend-shared';
import { unitTest } from '@finos/legend-shared/test';
import {
  type LegendMarketplaceOidcConfig,
  buildLegendMarketplaceAuthProviderProps,
} from '../LegendMarketplaceOidcConfig.js';
import { TEST__getTestLegendMarketplaceApplicationConfig } from '../__test-utils__/LegendMarketplaceApplicationTestUtils.js';

const DESKTOP_ORIGIN = 'https://example.test';
const MOBILE_ORIGIN = 'https://m.example.test';

const TEST_DATA__oidcConfig: LegendMarketplaceOidcConfig = {
  redirectPath: '/callback',
  silentRedirectPath: '/callback?silent=true',
  authProviderProps: {
    authority: 'https://idp.example.test',
    client_id: 'example-client',
    scope: 'openid',
    monitorSession: true,
    redirect_uri: 'https://other.example.test/callback',
  },
  originScopedAuthProviderProps: {
    origins: [MOBILE_ORIGIN],
    props: { fetchRequestCredentials: 'include' },
  },
};

const createConfig = (oidcConfig: LegendMarketplaceOidcConfig) =>
  TEST__getTestLegendMarketplaceApplicationConfig({ oidcConfig });

const createLocation = (origin: string) => ({
  origin,
  replace: jest.fn<(url: string) => void>(),
});

describe(unitTest('buildLegendMarketplaceAuthProviderProps'), () => {
  test('applies the origin-scoped props only on a listed origin', () => {
    expect(
      buildLegendMarketplaceAuthProviderProps(
        TEST_DATA__oidcConfig,
        createLocation(MOBILE_ORIGIN),
      ),
    ).toEqual({
      authority: 'https://idp.example.test',
      client_id: 'example-client',
      scope: 'openid',
      monitorSession: true,
      fetchRequestCredentials: 'include',
      redirect_uri: `${MOBILE_ORIGIN}/callback`,
      silent_redirect_uri: `${MOBILE_ORIGIN}/callback?silent=true`,
      onSigninCallback: expect.any(Function),
    });
    expect(
      buildLegendMarketplaceAuthProviderProps(
        TEST_DATA__oidcConfig,
        createLocation(DESKTOP_ORIGIN),
      ),
    ).not.toHaveProperty('fetchRequestCredentials');
  });

  test('keeps the configured props when no origin-scoped props are set', () => {
    expect(
      buildLegendMarketplaceAuthProviderProps(
        { ...TEST_DATA__oidcConfig, originScopedAuthProviderProps: undefined },
        createLocation(MOBILE_ORIGIN),
      ),
    ).toMatchObject({
      ...TEST_DATA__oidcConfig.authProviderProps,
      redirect_uri: `${MOBILE_ORIGIN}/callback`,
      silent_redirect_uri: `${MOBILE_ORIGIN}/callback?silent=true`,
    });
  });

  test('only overrides the configured props an origin-scoped prop sets', () => {
    const authProviderProps = buildLegendMarketplaceAuthProviderProps(
      {
        ...TEST_DATA__oidcConfig,
        originScopedAuthProviderProps: {
          origins: [MOBILE_ORIGIN],
          props: { monitorSession: false, silentRequestTimeoutInSeconds: 30 },
        },
      },
      createLocation(MOBILE_ORIGIN),
    );

    expect(authProviderProps).toMatchObject({
      monitorSession: false,
      silentRequestTimeoutInSeconds: 30,
    });
    expect(authProviderProps).not.toHaveProperty('fetchRequestCredentials');
  });

  test('origin-scoped props from config cannot change the identity provider, client or redirects', () => {
    expect(
      buildLegendMarketplaceAuthProviderProps(
        JSON.parse(
          JSON.stringify({
            ...TEST_DATA__oidcConfig,
            originScopedAuthProviderProps: {
              origins: [MOBILE_ORIGIN],
              props: {
                fetchRequestCredentials: 'include',
                authority: 'https://other-idp.example.test',
                client_id: 'other-client',
                scope: 'openid offline_access',
                redirect_uri: 'https://other.example.test/callback',
                silent_redirect_uri: 'https://other.example.test/silent',
              },
            },
          }),
        ),
        createLocation(MOBILE_ORIGIN),
      ),
    ).toEqual({
      authority: 'https://idp.example.test',
      client_id: 'example-client',
      scope: 'openid',
      monitorSession: true,
      fetchRequestCredentials: 'include',
      redirect_uri: `${MOBILE_ORIGIN}/callback`,
      silent_redirect_uri: `${MOBILE_ORIGIN}/callback?silent=true`,
      onSigninCallback: expect.any(Function),
    });
  });
});

describe(unitTest('Marketplace sign-in callback'), () => {
  test.each([
    [
      'a same-origin route',
      '/dataProduct/example?tab=access#scopes',
      '/dataProduct/example?tab=access#scopes',
    ],
    ['a same-origin absolute URL', `${MOBILE_ORIGIN}/orders`, '/orders'],
    ['a protocol-relative URL', '//other.example.test/path', '/'],
    ['another origin', 'https://other.example.test/path', '/'],
    ['a script URL', 'javascript:alert(1)', '/'],
    ['no state', undefined, '/'],
  ])(
    'replaces the callback URL after sign-in with a safe path for %s',
    async (_, state, path) => {
      const location = createLocation(MOBILE_ORIGIN);
      const { onSigninCallback } = buildLegendMarketplaceAuthProviderProps(
        TEST_DATA__oidcConfig,
        location,
      );

      await guaranteeNonNullable(onSigninCallback)(
        new User({
          access_token: 'example-token',
          token_type: 'Bearer',
          profile: {
            sub: 'example',
            iss: 'example',
            aud: 'example',
            exp: 0,
            iat: 0,
          },
          userState: state,
        }),
      );

      expect(location.replace).toHaveBeenCalledTimes(1);
      expect(location.replace).toHaveBeenCalledWith(path);
    },
  );
});

describe(
  unitTest('LegendMarketplaceApplicationConfig - origin-scoped OIDC props'),
  () => {
    test('accepts a list of origins', () => {
      expect(createConfig(TEST_DATA__oidcConfig).marketplaceOidcConfig).toEqual(
        TEST_DATA__oidcConfig,
      );
    });

    test.each([
      ['a trailing slash', `${MOBILE_ORIGIN}/`],
      ['a path', `${MOBILE_ORIGIN}/marketplace`],
      ['no scheme', 'm.example.test'],
      ['an empty string', ''],
    ])('rejects an origin with %s', (_, origin) => {
      expect(() =>
        createConfig({
          ...TEST_DATA__oidcConfig,
          originScopedAuthProviderProps: {
            origins: [MOBILE_ORIGIN, origin],
            props: { fetchRequestCredentials: 'include' },
          },
        }),
      ).toThrow(
        `'marketplace.oidcConfig.originScopedAuthProviderProps.origins' field must be a list of origins`,
      );
    });

    test('rejects origins that are not a list', () => {
      expect(() =>
        createConfig(
          JSON.parse(
            JSON.stringify({
              ...TEST_DATA__oidcConfig,
              originScopedAuthProviderProps: {
                origins: MOBILE_ORIGIN,
                props: { fetchRequestCredentials: 'include' },
              },
            }),
          ),
        ),
      ).toThrow(
        `'marketplace.oidcConfig.originScopedAuthProviderProps.origins' field must be a list of origins`,
      );
    });

    test.each([
      ['no origins', { props: { fetchRequestCredentials: 'include' } }],
      ['null origins', { origins: null, props: {} }],
      ['a null value', null],
    ])('rejects origin-scoped props with %s', (_, originScoped) => {
      expect(() =>
        createConfig(
          JSON.parse(
            JSON.stringify({
              ...TEST_DATA__oidcConfig,
              originScopedAuthProviderProps: originScoped,
            }),
          ),
        ),
      ).toThrow(
        `'marketplace.oidcConfig.originScopedAuthProviderProps.origins' field must be a list of origins`,
      );
    });

    test.each([
      ['no props', { origins: [MOBILE_ORIGIN] }],
      ['null props', { origins: [MOBILE_ORIGIN], props: null }],
      ['list props', { origins: [MOBILE_ORIGIN], props: [] }],
      [
        'an unknown request credentials mode',
        { origins: [MOBILE_ORIGIN], props: { fetchRequestCredentials: 'all' } },
      ],
      [
        'a timeout that is not a positive number',
        {
          origins: [MOBILE_ORIGIN],
          props: { silentRequestTimeoutInSeconds: '30' },
        },
      ],
      [
        'a zero timeout',
        {
          origins: [MOBILE_ORIGIN],
          props: { silentRequestTimeoutInSeconds: 0 },
        },
      ],
      [
        'a session monitor flag that is not a boolean',
        { origins: [MOBILE_ORIGIN], props: { monitorSession: 'false' } },
      ],
    ])('rejects origin-scoped props with %s', (_, originScoped) => {
      expect(() =>
        createConfig(
          JSON.parse(
            JSON.stringify({
              ...TEST_DATA__oidcConfig,
              originScopedAuthProviderProps: originScoped,
            }),
          ),
        ),
      ).toThrow(
        `'marketplace.oidcConfig.originScopedAuthProviderProps.props' field must be an object`,
      );
    });

    test('rejects a session recovery flag that is not a boolean', () => {
      expect(() =>
        createConfig(
          JSON.parse(
            JSON.stringify({
              ...TEST_DATA__oidcConfig,
              enableSessionRecovery: 'true',
            }),
          ),
        ),
      ).toThrow(
        `'marketplace.oidcConfig.enableSessionRecovery' field must be a boolean`,
      );
    });

    test('reads the session recovery flag as configured', () => {
      expect(
        createConfig({
          ...TEST_DATA__oidcConfig,
          enableSessionRecovery: true,
        }).marketplaceOidcConfig?.enableSessionRecovery,
      ).toBe(true);
      expect(
        createConfig(TEST_DATA__oidcConfig).marketplaceOidcConfig
          ?.enableSessionRecovery,
      ).toBeUndefined();
    });
  },
);
