/**
 * Copyright (c) 2020-present, Goldman Sachs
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

import { useEffect, useRef } from 'react';
import { Button, Container } from '@mui/material';
import { LegendMarketplacePage } from '../LegendMarketplacePage.js';
import {
  CubesLoadingIndicator,
  CubesLoadingIndicatorIcon,
} from '@finos/legend-art';
import {
  SIGN_IN_CALLBACK_RECOVERY_STATUS,
  useSignInCallbackRecovery,
} from '@finos/legend-application';
import { useLegendMarketplaceApplicationStore } from '../../application/providers/LegendMarketplaceFrameworkProvider.js';
import { LEGEND_MARKETPLACE_ROUTE_PATTERN } from '../../__lib__/LegendMarketplaceNavigation.js';

export const MarketplaceLakehouseOAuthCallback = () => {
  const applicationStore = useLegendMarketplaceApplicationStore();
  const { status, retry } = useSignInCallbackRecovery(
    applicationStore.config.marketplaceOidcConfig?.enableSessionRecovery ??
      false,
    applicationStore.navigationService.navigator.generateAddress(
      LEGEND_MARKETPLACE_ROUTE_PATTERN.HOME_PAGE,
    ),
  );
  const signInAgainButtonRef = useRef<HTMLButtonElement>(null);
  const isFailed = status === SIGN_IN_CALLBACK_RECOVERY_STATUS.FAILED;

  useEffect(() => {
    if (isFailed) {
      signInAgainButtonRef.current?.focus();
    }
  }, [isFailed]);

  return (
    <LegendMarketplacePage className="legend-marketplace-oauth-callback">
      <Container
        maxWidth="xxl"
        className="legend-marketplace-oauth-callback__container"
      >
        {isFailed ? (
          <div className="legend-marketplace-oauth-callback__content">
            <div
              role="alert"
              className="legend-marketplace-oauth-callback__message"
            >
              <h1 className="legend-marketplace-oauth-callback__title">
                Sign-in could not be completed
              </h1>
              <p className="legend-marketplace-oauth-callback__detail">
                Your sign-in was interrupted. Sign in again to continue.
              </p>
            </div>
            <Button
              ref={signInAgainButtonRef}
              className="legend-marketplace-oauth-callback__action"
              variant="contained"
              size="large"
              onClick={retry}
            >
              Sign in again
            </Button>
          </div>
        ) : (
          <CubesLoadingIndicator
            isLoading={true}
            role="status"
            className="legend-marketplace-oauth-callback__loading-indicator"
          >
            <CubesLoadingIndicatorIcon />
            <div>Authenticating...</div>
          </CubesLoadingIndicator>
        )}
      </Container>
    </LegendMarketplacePage>
  );
};
