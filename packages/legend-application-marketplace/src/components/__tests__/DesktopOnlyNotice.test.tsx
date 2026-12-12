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

import { afterEach, beforeEach, describe, expect, test } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { LegendStyleProvider } from '@finos/legend-art';
import { unitTest } from '@finos/legend-shared/test';
import { setViewportWidth } from '@finos/legend-dev-utils/jest/mockMatchMedia';
import type { LegendMarketplaceBaseStore } from '../../stores/LegendMarketplaceBaseStore.js';
import { TEST__provideMockLegendMarketplaceBaseStore } from '../__test-utils__/LegendMarketplaceStoreTestUtils.js';
import {
  DesktopOnlyNotice,
  LEGEND_MARKETPLACE_SETTING_KEY_DESKTOP_ONLY_NOTICE_DISMISSED,
} from '../DesktopOnlyNotice/DesktopOnlyNotice.js';

const PHONE_WIDTH = 375;
const TABLET_WIDTH = 768;
const DEFAULT_WIDTH = 1024;
const NOTICE_TEXT = /designed for larger screens/;

let MOCK__baseStore: LegendMarketplaceBaseStore;

const renderNotice = (enableResponsiveLayout: boolean) =>
  render(
    <LegendStyleProvider enableResponsiveLayout={enableResponsiveLayout}>
      <DesktopOnlyNotice />
    </LegendStyleProvider>,
  );

beforeEach(async () => {
  localStorage.clear();
  MOCK__baseStore = await TEST__provideMockLegendMarketplaceBaseStore();
});

afterEach(() => {
  setViewportWidth(DEFAULT_WIDTH);
});

describe(unitTest('DesktopOnlyNotice'), () => {
  test('shows the notice on a phone', () => {
    setViewportWidth(PHONE_WIDTH);
    renderNotice(true);

    expect(screen.getByRole('note').textContent).toMatch(NOTICE_TEXT);
  });

  test('hides the notice once the viewport grows past the phone layout', () => {
    setViewportWidth(PHONE_WIDTH);
    renderNotice(true);
    expect(screen.getByText(NOTICE_TEXT)).toBeDefined();

    act(() => setViewportWidth(TABLET_WIDTH));
    expect(screen.queryByText(NOTICE_TEXT)).toBeNull();
  });

  test('hides the notice on a phone while the responsive layout is off', () => {
    setViewportWidth(PHONE_WIDTH);
    renderNotice(false);

    expect(screen.queryByText(NOTICE_TEXT)).toBeNull();
  });

  test('remembers the dismissal across pages', () => {
    setViewportWidth(PHONE_WIDTH);
    const { unmount } = renderNotice(true);

    fireEvent.click(screen.getByRole('button', { name: 'Dismiss notice' }));

    expect(screen.queryByText(NOTICE_TEXT)).toBeNull();
    expect(
      MOCK__baseStore.applicationStore.settingService.getBooleanValue(
        LEGEND_MARKETPLACE_SETTING_KEY_DESKTOP_ONLY_NOTICE_DISMISSED,
      ),
    ).toBe(true);

    unmount();
    renderNotice(true);
    expect(screen.queryByText(NOTICE_TEXT)).toBeNull();
  });
});
