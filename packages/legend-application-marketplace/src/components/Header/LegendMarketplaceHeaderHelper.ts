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

import type { GenericLegendApplicationStore } from '@finos/legend-application';
import { matchPath } from '@finos/legend-application/browser';
import { LegendMarketplaceTelemetryHelper } from '../../__lib__/LegendMarketplaceTelemetryHelper.js';

export interface LegendMarketplaceHeaderPage {
  title: string;
  urlRoute: string;
  /**
   * Optional short label rendered as a pill next to the tab title, e.g. `NEW`.
   */
  badge?: string;
}

export const isSelectedPage = (
  applicationStore: GenericLegendApplicationStore,
  page: LegendMarketplaceHeaderPage,
): boolean =>
  matchPath(
    page.urlRoute,
    applicationStore.navigationService.navigator.getCurrentLocation(),
  ) !== null;

export const selectPage = (
  applicationStore: GenericLegendApplicationStore,
  page: LegendMarketplaceHeaderPage,
): void => {
  applicationStore.navigationService.navigator.goToLocation(page.urlRoute);
  LegendMarketplaceTelemetryHelper.logEvent_ClickHeadertab(
    applicationStore.telemetryService,
    page.title,
  );
};
