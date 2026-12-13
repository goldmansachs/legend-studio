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

import { observer } from 'mobx-react-lite';
import { useId } from 'react';
import {
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemText,
} from '@mui/material';
import { type AuthContextProps, useAuth } from 'react-oidc-context';
import { CloseIcon } from '@finos/legend-art';
import { matchPath } from '@finos/legend-application/browser';
import { assertErrorThrown, LogEvent } from '@finos/legend-shared';
import type { LegendMarketplaceApplicationStore } from '../../stores/LegendMarketplaceBaseStore.js';
import { useLegendMarketplaceBaseStore } from '../../application/providers/LegendMarketplaceFrameworkProvider.js';
import { LEGEND_MARKETPLACE_APP_EVENT } from '../../__lib__/LegendMarketplaceAppEvent.js';
import { LEGEND_MARKETPLACE_ROUTE_PATTERN } from '../../__lib__/LegendMarketplaceNavigation.js';
import { LEGEND_MARKETPLACE_TEST_ID } from '../../__lib__/LegendMarketplaceTesting.js';
import { toggleMarketplaceColorTheme } from '../../__lib__/LegendMarketplaceColorTheme.js';
import {
  type LegendMarketplaceHeaderPage,
  isSelectedPage,
  selectPage,
} from './LegendMarketplaceHeaderHelper.js';

const FEEDBACK_HIDDEN_ROUTES = [
  LEGEND_MARKETPLACE_ROUTE_PATTERN.DATA_PRODUCT,
  LEGEND_MARKETPLACE_ROUTE_PATTERN.SDLC_DATA_PRODUCT,
  LEGEND_MARKETPLACE_ROUTE_PATTERN.LEGACY_DATA_PRODUCT,
];

/**
 * Ends the identity provider session. A successful `signoutRedirect` never settles,
 * and react-oidc-context resolves it on failure, so returning means sign out locally.
 */
const signOut = async (
  auth: AuthContextProps,
  applicationStore: LegendMarketplaceApplicationStore,
): Promise<void> => {
  applicationStore.setAccessToken(undefined);
  try {
    await auth.signoutRedirect();
  } catch (error) {
    assertErrorThrown(error);
  }
  applicationStore.logService.warn(
    LogEvent.create(LEGEND_MARKETPLACE_APP_EVENT.SIGN_OUT_REDIRECT_FAILURE),
    'Identity provider sign out is unavailable, signing out locally',
  );
  await auth.removeUser();
  applicationStore.navigationService.navigator.goToLocation(
    LEGEND_MARKETPLACE_ROUTE_PATTERN.HOME_PAGE,
  );
};

export const LegendMarketplaceMobileNavDrawer = observer(
  (props: {
    id: string;
    open: boolean;
    onClose: () => void;
    pages: LegendMarketplaceHeaderPage[];
  }) => {
    const { id, open, onClose, pages } = props;

    const marketplaceBaseStore = useLegendMarketplaceBaseStore();
    const applicationStore = marketplaceBaseStore.applicationStore;
    const auth = useAuth();
    const titleId = useId();

    const isDarkMode =
      !applicationStore.layoutService.TEMPORARY__isLightColorThemeEnabled;
    const currentLocation =
      applicationStore.navigationService.navigator.getCurrentLocation();
    const showFeedback = FEEDBACK_HIDDEN_ROUTES.every(
      (route) => matchPath(route, currentLocation) === null,
    );

    return (
      <Drawer
        anchor="left"
        open={open}
        onClose={onClose}
        slotProps={{
          paper: {
            id,
            className: 'legend-marketplace-mobile-nav-drawer',
            role: 'dialog',
            'aria-modal': true,
            'aria-labelledby': titleId,
          },
        }}
        data-testid={LEGEND_MARKETPLACE_TEST_ID.MOBILE_NAV_DRAWER}
      >
        <div className="legend-marketplace-mobile-nav-drawer__header">
          <h2
            id={titleId}
            className="legend-marketplace-mobile-nav-drawer__title"
          >
            Menu
          </h2>
          <IconButton
            className="legend-marketplace-mobile-nav-drawer__close-btn"
            aria-label="Close navigation menu"
            onClick={onClose}
          >
            <CloseIcon />
          </IconButton>
        </div>
        <Divider className="legend-marketplace-mobile-nav-drawer__divider" />
        <nav aria-label="Main navigation">
          <List className="legend-marketplace-mobile-nav-drawer__list">
            {pages.map((page) => {
              const isSelected = isSelectedPage(applicationStore, page);

              return (
                <ListItemButton
                  key={page.title}
                  className="legend-marketplace-mobile-nav-drawer__item"
                  selected={isSelected}
                  aria-current={isSelected ? 'page' : undefined}
                  onClick={() => {
                    onClose();
                    selectPage(applicationStore, page);
                  }}
                >
                  <ListItemText primary={page.title} />
                  {page.badge !== undefined && (
                    <span className="legend-marketplace-mobile-nav-drawer__badge">
                      {page.badge}
                    </span>
                  )}
                </ListItemButton>
              );
            })}
          </List>
        </nav>
        <Divider className="legend-marketplace-mobile-nav-drawer__divider" />
        <List className="legend-marketplace-mobile-nav-drawer__list">
          <ListItemButton
            className="legend-marketplace-mobile-nav-drawer__item"
            onClick={() => toggleMarketplaceColorTheme(applicationStore)}
          >
            <ListItemText
              primary={
                isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'
              }
            />
          </ListItemButton>
          {showFeedback && (
            <ListItemButton
              className="legend-marketplace-mobile-nav-drawer__item"
              onClick={() => {
                onClose();
                marketplaceBaseStore.setFeedbackWidgetOpen(true);
              }}
            >
              <ListItemText primary="Send feedback" />
            </ListItemButton>
          )}
          {auth.isAuthenticated && (
            <ListItemButton
              className="legend-marketplace-mobile-nav-drawer__item"
              onClick={() => {
                onClose();
                signOut(auth, applicationStore).catch(
                  applicationStore.alertUnhandledError,
                );
              }}
              data-testid={LEGEND_MARKETPLACE_TEST_ID.SIGN_OUT_BUTTON}
            >
              <ListItemText primary="Sign out" />
            </ListItemButton>
          )}
        </List>
      </Drawer>
    );
  },
);
