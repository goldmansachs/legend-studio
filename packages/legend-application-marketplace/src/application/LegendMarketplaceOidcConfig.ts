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

import type { AuthProviderProps } from 'react-oidc-context';
import type { User } from 'oidc-client-ts';
import {
  assertTrue,
  getSafeSameOriginPath,
  isBoolean,
  isNumber,
  isPlainObject,
  isString,
  returnUndefOnError,
} from '@finos/legend-shared';

export interface LegendMarketplaceOriginScopedAuthProviderProps {
  fetchRequestCredentials?: RequestCredentials;
  silentRequestTimeoutInSeconds?: number;
  monitorSession?: boolean;
}

export interface LegendMarketplaceOidcConfig {
  redirectPath: string;
  silentRedirectPath: string;
  authProviderProps: AuthProviderProps;
  /**
   * Extra provider settings applied only when the app is served from one of `origins`.
   * Limited to transport and renewal settings, so it can never change the authority or client.
   */
  originScopedAuthProviderProps?:
    | {
        origins: string[];
        props: LegendMarketplaceOriginScopedAuthProviderProps;
      }
    | undefined;
  /**
   * Recovers the session when the token renewal fails or stalls, and when the sign-in
   * callback lost its state, instead of leaving the user signed out or stuck.
   */
  enableSessionRecovery?: boolean | undefined;
}

const ORIGIN_SCOPED_AUTH_PROVIDER_PROP_VALIDATORS: Record<
  keyof LegendMarketplaceOriginScopedAuthProviderProps,
  (value: unknown) => boolean
> = {
  fetchRequestCredentials: (value) =>
    isString(value) && ['omit', 'same-origin', 'include'].includes(value),
  silentRequestTimeoutInSeconds: (value) => isNumber(value) && value > 0,
  monitorSession: isBoolean,
};

const isValidOriginScopedAuthProviderProps = (props: unknown): boolean =>
  isPlainObject(props) &&
  Object.entries(ORIGIN_SCOPED_AUTH_PROVIDER_PROP_VALIDATORS).every(
    ([key, isValid]) => props[key] === undefined || isValid(props[key]),
  );

/**
 * Fails to configure the application when the origin-scoped props or the session recovery
 * flag in the raw config do not have the expected shape.
 */
export const validateLegendMarketplaceOidcConfig = (
  oidcConfig: LegendMarketplaceOidcConfig | undefined,
): void => {
  const originScoped = oidcConfig?.originScopedAuthProviderProps;
  if (originScoped !== undefined) {
    assertTrue(
      isPlainObject(originScoped) &&
        Array.isArray(originScoped.origins) &&
        originScoped.origins.every(
          (origin) =>
            returnUndefOnError(() => new URL(origin).origin) === origin,
        ),
      `Can't configure application: 'marketplace.oidcConfig.originScopedAuthProviderProps.origins' field must be a list of origins, such as 'https://example.test'`,
    );
    assertTrue(
      isValidOriginScopedAuthProviderProps(originScoped.props),
      `Can't configure application: 'marketplace.oidcConfig.originScopedAuthProviderProps.props' field must be an object whose ${Object.keys(
        ORIGIN_SCOPED_AUTH_PROVIDER_PROP_VALIDATORS,
      )
        .map((key) => `'${key}'`)
        .join(', ')} values, when set, are valid`,
    );
  }
  assertTrue(
    oidcConfig?.enableSessionRecovery === undefined ||
      isBoolean(oidcConfig.enableSessionRecovery),
    `Can't configure application: 'marketplace.oidcConfig.enableSessionRecovery' field must be a boolean`,
  );
};

/**
 * Copies only the allowed origin-scoped settings, so extra keys in the config, such as
 * `authority` or `client_id`, are dropped at runtime and not only by the type.
 */
const pickOriginScopedAuthProviderProps = (
  props: LegendMarketplaceOriginScopedAuthProviderProps,
): LegendMarketplaceOriginScopedAuthProviderProps =>
  Object.fromEntries(
    Object.entries(props).filter(([key]) =>
      Object.hasOwn(ORIGIN_SCOPED_AUTH_PROVIDER_PROP_VALIDATORS, key),
    ),
  );

/**
 * Merges the configured props, the origin-scoped props when the origin is listed, then the runtime
 * redirect URIs and a sign-in callback that replaces the spent callback URL with a same-origin path.
 */
export const buildLegendMarketplaceAuthProviderProps = (
  oidcConfig: LegendMarketplaceOidcConfig,
  location: Pick<Location, 'origin' | 'replace'>,
): AuthProviderProps => {
  const originScoped = oidcConfig.originScopedAuthProviderProps;
  return {
    ...oidcConfig.authProviderProps,
    ...(originScoped?.origins.includes(location.origin)
      ? pickOriginScopedAuthProviderProps(originScoped.props)
      : {}),
    redirect_uri: `${location.origin}${oidcConfig.redirectPath}`,
    silent_redirect_uri: `${location.origin}${oidcConfig.silentRedirectPath}`,
    onSigninCallback: (user: User | undefined) =>
      location.replace(getSafeSameOriginPath(user?.state, location.origin)),
  };
};
