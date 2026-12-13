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

import {
  type GenericLegendApplicationStore,
  LEGEND_APPLICATION_COLOR_THEME,
} from '@finos/legend-application';
import { LegendMarketplaceTelemetryHelper } from './LegendMarketplaceTelemetryHelper.js';

/**
 * Switches between the high contrast light and dark themes, persists the
 * choice and logs it.
 */
export const toggleMarketplaceColorTheme = (
  applicationStore: GenericLegendApplicationStore,
): void => {
  const isDarkMode =
    !applicationStore.layoutService.TEMPORARY__isLightColorThemeEnabled;
  const newTheme = isDarkMode
    ? LEGEND_APPLICATION_COLOR_THEME.HIGH_CONTRAST_LIGHT
    : LEGEND_APPLICATION_COLOR_THEME.HIGH_CONTRAST_DARK;

  applicationStore.layoutService.setColorTheme(newTheme, { persist: true });
  LegendMarketplaceTelemetryHelper.logEvent_ToggleThemeMode(
    applicationStore.telemetryService,
    newTheme === LEGEND_APPLICATION_COLOR_THEME.HIGH_CONTRAST_DARK,
  );
};
