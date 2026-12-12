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

import { useState } from 'react';
import { Alert } from '@mui/material';
import { useIsPhoneLayout } from '@finos/legend-art';
import { useLegendMarketplaceBaseStore } from '../../application/providers/LegendMarketplaceFrameworkProvider.js';

export const LEGEND_MARKETPLACE_SETTING_KEY_DESKTOP_ONLY_NOTICE_DISMISSED =
  'marketplace.desktop-only-notice.dismissed';

/**
 * Tells phone users that the page is built for larger screens. Dismissing it
 * hides the notice on every desktop-only page.
 */
export const DesktopOnlyNotice: React.FC = () => {
  const settingService =
    useLegendMarketplaceBaseStore().applicationStore.settingService;
  const isPhoneLayout = useIsPhoneLayout();
  const [dismissed, setDismissed] = useState(
    settingService.getBooleanValue(
      LEGEND_MARKETPLACE_SETTING_KEY_DESKTOP_ONLY_NOTICE_DISMISSED,
    ) ?? false,
  );

  const dismiss = (): void => {
    setDismissed(true);
    settingService.persistValue(
      LEGEND_MARKETPLACE_SETTING_KEY_DESKTOP_ONLY_NOTICE_DISMISSED,
      true,
    );
  };

  if (!isPhoneLayout || dismissed) {
    return null;
  }
  return (
    <Alert
      severity="info"
      role="note"
      className="legend-marketplace-desktop-only-notice"
      onClose={dismiss}
      closeText="Dismiss notice"
    >
      This page is designed for larger screens. Some tables and actions may be
      hard to use on a phone.
    </Alert>
  );
};
