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

import { useEffect } from 'react';
import { observer } from 'mobx-react-lite';
import { Button } from '@mui/material';
import { useAuth } from 'react-oidc-context';
import { LegendMarketplacePage } from '../LegendMarketplacePage.js';
import { useLegendMarketplaceBaseStore } from '../../application/providers/LegendMarketplaceFrameworkProvider.js';

export const MarketplaceLakehouseSignedOut = observer(() => {
  const marketplaceBaseStore = useLegendMarketplaceBaseStore();

  return (
    <LegendMarketplacePage className="legend-marketplace-signed-out">
      <div className="legend-marketplace-signed-out__content">
        <h1 className="legend-marketplace-signed-out__title">
          You are signed out
        </h1>
        <Button
          className="legend-marketplace-signed-out__action"
          variant="contained"
          size="large"
          onClick={() => marketplaceBaseStore.setSignedOutLocally(false)}
        >
          Sign in
        </Button>
      </div>
    </LegendMarketplacePage>
  );
});

/**
 * Shows the signed-out page instead of a protected page while this tab is signed out, so the
 * protected page does not start a sign in on its own; any sign in clears the mark.
 */
export const withLocalSignOutGate = (ProtectedPage: React.FC): React.FC => {
  const LocalSignOutGate = observer(() => {
    const marketplaceBaseStore = useLegendMarketplaceBaseStore();
    const auth = useAuth();

    useEffect(() => {
      if (auth.isAuthenticated && marketplaceBaseStore.isSignedOutLocally) {
        marketplaceBaseStore.setSignedOutLocally(false);
      }
    }, [auth.isAuthenticated, marketplaceBaseStore]);

    return marketplaceBaseStore.isSignedOutLocally && !auth.isAuthenticated ? (
      <MarketplaceLakehouseSignedOut />
    ) : (
      <ProtectedPage />
    );
  });
  return LocalSignOutGate;
};
