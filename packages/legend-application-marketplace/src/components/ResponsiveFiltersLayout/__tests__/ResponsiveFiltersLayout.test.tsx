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

import { afterEach, describe, expect, test } from '@jest/globals';
import { useState } from 'react';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { LegendStyleProvider } from '@finos/legend-art';
import { unitTest } from '@finos/legend-shared/test';
import { setViewportWidth } from '@finos/legend-dev-utils/jest/mockMatchMedia';
import { ResponsiveFiltersLayout } from '../ResponsiveFiltersLayout.js';

const PHONE_WIDTH = 375;
const DESKTOP_WIDTH = 1280;
const DEFAULT_WIDTH = 1024;
const SIDEBAR_SELECTOR = '.marketplace-lakehouse-search-results__sidebar';

afterEach(() => {
  act(() => setViewportWidth(DEFAULT_WIDTH));
});

const ExpandableFilter: React.FC = () => {
  const [expanded, setExpanded] = useState(false);
  return (
    <>
      <button aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
        Region
      </button>
      {expanded && <div>Filter options</div>}
    </>
  );
};

const renderLayout = (options: {
  viewportWidth: number;
  enableResponsiveLayout: boolean;
  withFilters?: boolean;
  hasActiveFilters?: boolean;
  filters?: React.ReactElement;
}) => {
  setViewportWidth(options.viewportWidth);
  return render(
    <LegendStyleProvider
      enableResponsiveLayout={options.enableResponsiveLayout}
    >
      <ResponsiveFiltersLayout
        filters={
          options.withFilters === false
            ? undefined
            : (options.filters ?? <div>Filter options</div>)
        }
        hasActiveFilters={options.hasActiveFilters}
      >
        <div>Search results</div>
      </ResponsiveFiltersLayout>
    </LegendStyleProvider>,
  );
};

const queryFiltersButton = (): HTMLElement | null =>
  screen.queryByRole('button', { name: /^Filters/u });

const getFiltersButton = (): HTMLElement =>
  screen.getByRole('button', { name: /^Filters/u });

describe(unitTest('ResponsiveFiltersLayout'), () => {
  test('shows the filters in a sidebar beside the results on desktop', () => {
    const { container } = renderLayout({
      viewportWidth: DESKTOP_WIDTH,
      enableResponsiveLayout: true,
    });

    const sidebar = container.querySelector(SIDEBAR_SELECTOR);
    expect(sidebar).not.toBeNull();
    expect(sidebar?.textContent).toBe('Filter options');
    expect(screen.getByText('Search results')).toBeDefined();
    expect(queryFiltersButton()).toBeNull();
  });

  test('keeps the sidebar on a phone while the responsive layout is off', () => {
    const { container } = renderLayout({
      viewportWidth: PHONE_WIDTH,
      enableResponsiveLayout: false,
    });

    expect(container.querySelector(SIDEBAR_SELECTOR)).not.toBeNull();
    expect(queryFiltersButton()).toBeNull();
  });

  test('replaces the sidebar with a filters button on compact screens', () => {
    const { container } = renderLayout({
      viewportWidth: PHONE_WIDTH,
      enableResponsiveLayout: true,
    });

    expect(container.querySelector(SIDEBAR_SELECTOR)).toBeNull();
    expect(screen.queryByRole('dialog', { name: 'Filters' })).toBeNull();
    expect(screen.getByText('Search results')).toBeDefined();
    const button = getFiltersButton();
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(button.getAttribute('aria-label')).toBeNull();
  });

  test('names the filters button as applied when filters are active', () => {
    renderLayout({
      viewportWidth: PHONE_WIDTH,
      enableResponsiveLayout: true,
      hasActiveFilters: true,
    });

    expect(
      screen.getByRole('button', { name: 'Filters (applied)' }),
    ).toBeDefined();
  });

  test('opens the filters in a bottom sheet and closes it on show results', async () => {
    renderLayout({
      viewportWidth: PHONE_WIDTH,
      enableResponsiveLayout: true,
    });

    const button = getFiltersButton();
    fireEvent.click(button);

    const sheet = await screen.findByRole('dialog', { name: 'Filters' });
    expect(within(sheet).getByText('Filter options')).toBeDefined();
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(button.getAttribute('aria-controls')).toBe(sheet.id);

    fireEvent.click(
      within(sheet).getByRole('button', { name: 'Show results' }),
    );

    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Filters' })).toBeNull(),
    );
    expect(button.getAttribute('aria-expanded')).toBe('false');
  });

  test('keeps the filters state when the sheet is closed and reopened', async () => {
    renderLayout({
      viewportWidth: PHONE_WIDTH,
      enableResponsiveLayout: true,
      filters: <ExpandableFilter />,
    });

    fireEvent.click(getFiltersButton());
    const sheet = await screen.findByRole('dialog', { name: 'Filters' });
    fireEvent.click(within(sheet).getByRole('button', { name: 'Region' }));
    fireEvent.click(
      within(sheet).getByRole('button', { name: 'Show results' }),
    );
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Filters' })).toBeNull(),
    );

    fireEvent.click(getFiltersButton());
    const reopenedSheet = await screen.findByRole('dialog', {
      name: 'Filters',
    });
    expect(
      within(reopenedSheet)
        .getByRole('button', { name: 'Region' })
        .getAttribute('aria-expanded'),
    ).toBe('true');
    expect(within(reopenedSheet).getByText('Filter options')).toBeDefined();
  });

  test('closes the sheet on Escape', async () => {
    renderLayout({
      viewportWidth: PHONE_WIDTH,
      enableResponsiveLayout: true,
    });

    fireEvent.click(getFiltersButton());
    const sheet = await screen.findByRole('dialog', { name: 'Filters' });
    fireEvent.keyDown(sheet, { key: 'Escape' });

    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Filters' })).toBeNull(),
    );
  });

  test('does not reopen the sheet after the screen widens and narrows again', async () => {
    const { container } = renderLayout({
      viewportWidth: PHONE_WIDTH,
      enableResponsiveLayout: true,
    });

    fireEvent.click(getFiltersButton());
    await screen.findByRole('dialog', { name: 'Filters' });

    act(() => setViewportWidth(DESKTOP_WIDTH));
    expect(container.querySelector(SIDEBAR_SELECTOR)).not.toBeNull();
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Filters' })).toBeNull(),
    );

    act(() => setViewportWidth(PHONE_WIDTH));
    expect(getFiltersButton().getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByRole('dialog', { name: 'Filters' })).toBeNull();
  });

  test.each([
    ['desktop', DESKTOP_WIDTH],
    ['compact', PHONE_WIDTH],
  ])(
    'renders neither a sidebar nor a filters button without filters on %s',
    (_layout, viewportWidth) => {
      const { container } = renderLayout({
        viewportWidth,
        enableResponsiveLayout: true,
        withFilters: false,
      });

      expect(container.querySelector(SIDEBAR_SELECTOR)).toBeNull();
      expect(queryFiltersButton()).toBeNull();
      expect(screen.getByText('Search results')).toBeDefined();
    },
  );
});
