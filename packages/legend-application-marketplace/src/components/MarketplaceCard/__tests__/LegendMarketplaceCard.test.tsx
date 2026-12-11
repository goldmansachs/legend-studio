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

import { afterEach, describe, expect, jest, test } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { LegendStyleProvider } from '@finos/legend-art';
import { guaranteeNonNullable } from '@finos/legend-shared';
import { unitTest } from '@finos/legend-shared/test';
import { setPointer } from '@finos/legend-dev-utils/jest/mockMatchMedia';
import { LegendMarketplaceCard } from '../LegendMarketplaceCard.js';

const MORE_INFO_TEXT = 'Card details';
const VISIBLE_PANEL_CLASS = 'legend-marketplace-card__more-info--visible';

afterEach(() => {
  setPointer('fine');
});

const renderCard = (options: {
  pointer: 'coarse' | 'fine';
  enableResponsiveLayout: boolean;
  moreInfoPreview?: 'small' | 'large';
}) => {
  setPointer(options.pointer);
  const onClick = jest.fn();
  render(
    <LegendStyleProvider
      enableResponsiveLayout={options.enableResponsiveLayout}
    >
      <LegendMarketplaceCard
        size="large"
        content={<span>Card content</span>}
        moreInfo={
          <>
            <span>{MORE_INFO_TEXT}</span>
            <button>Panel action</button>
          </>
        }
        moreInfoPreview={options.moreInfoPreview}
        onClick={onClick}
      />
      <button>Outside</button>
    </LegendStyleProvider>,
  );
  return { onClick };
};

const getMoreInfoPanel = (): HTMLElement =>
  guaranteeNonNullable(
    screen
      .getByText(MORE_INFO_TEXT)
      .closest<HTMLElement>('.legend-marketplace-card__more-info'),
    'expected the card to render its more info panel',
  );

const MORE_INFO_TOGGLE_NAME = /^(?:Show|Hide) details$/;

const queryMoreInfoToggle = (): HTMLElement | null =>
  screen.queryByRole('button', { name: MORE_INFO_TOGGLE_NAME });

const getMoreInfoToggle = (): HTMLElement =>
  screen.getByRole('button', { name: MORE_INFO_TOGGLE_NAME });

/** MUI's click-away listener ignores clicks until a tick after it mounts. */
const activateClickAwayListener = (): Promise<void> =>
  act(() => new Promise<void>((resolve) => setTimeout(resolve, 0)));

describe(unitTest('LegendMarketplaceCard more info'), () => {
  test('opens on hover without a toggle on a fine pointer', () => {
    renderCard({
      pointer: 'fine',
      enableResponsiveLayout: true,
      moreInfoPreview: 'large',
    });

    expect(queryMoreInfoToggle()).toBeNull();
    fireEvent.mouseEnter(getMoreInfoPanel());
    expect(getMoreInfoPanel().classList).toContain(VISIBLE_PANEL_CLASS);
    fireEvent.mouseLeave(getMoreInfoPanel());
    expect(getMoreInfoPanel().classList).not.toContain(VISIBLE_PANEL_CLASS);
  });

  test('keeps hover and no toggle on a coarse pointer while the responsive layout is off', () => {
    renderCard({
      pointer: 'coarse',
      enableResponsiveLayout: false,
      moreInfoPreview: 'large',
    });

    expect(queryMoreInfoToggle()).toBeNull();
    fireEvent.mouseEnter(getMoreInfoPanel());
    expect(getMoreInfoPanel().classList).toContain(VISIBLE_PANEL_CLASS);
  });

  test('opens and closes from a toggle on a coarse pointer without opening the card', async () => {
    const { onClick } = renderCard({
      pointer: 'coarse',
      enableResponsiveLayout: true,
      moreInfoPreview: 'large',
    });
    await activateClickAwayListener();

    const toggle = getMoreInfoToggle();
    expect(toggle.getAttribute('aria-label')).toBe('Show details');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(toggle.getAttribute('aria-controls')).toBe(getMoreInfoPanel().id);

    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-label')).toBe('Hide details');
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(getMoreInfoPanel().classList).toContain(VISIBLE_PANEL_CLASS);

    fireEvent.touchEnd(toggle);
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-label')).toBe('Show details');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(getMoreInfoPanel().classList).not.toContain(VISIBLE_PANEL_CLASS);
    expect(onClick).not.toHaveBeenCalled();
  });

  test('ignores hover on a coarse pointer so taps only go through the toggle', () => {
    renderCard({
      pointer: 'coarse',
      enableResponsiveLayout: true,
      moreInfoPreview: 'large',
    });

    fireEvent.mouseEnter(getMoreInfoPanel());
    expect(getMoreInfoPanel().classList).not.toContain(VISIBLE_PANEL_CLASS);
    expect(getMoreInfoToggle().getAttribute('aria-expanded')).toBe('false');
  });

  test('closes when the user taps outside the card', async () => {
    renderCard({
      pointer: 'coarse',
      enableResponsiveLayout: true,
      moreInfoPreview: 'small',
    });
    await activateClickAwayListener();

    fireEvent.click(getMoreInfoToggle());
    expect(getMoreInfoPanel().classList).toContain(VISIBLE_PANEL_CLASS);

    fireEvent.click(screen.getByRole('button', { name: 'Outside' }));
    expect(getMoreInfoPanel().classList).not.toContain(VISIBLE_PANEL_CLASS);
    expect(getMoreInfoToggle().getAttribute('aria-expanded')).toBe('false');
  });

  test('opens on a coarse pointer when focus moves into the collapsed panel', () => {
    renderCard({
      pointer: 'coarse',
      enableResponsiveLayout: true,
      moreInfoPreview: 'large',
    });

    act(() => screen.getByRole('button', { name: 'Panel action' }).focus());
    expect(getMoreInfoPanel().classList).toContain(VISIBLE_PANEL_CLASS);
    expect(getMoreInfoToggle().getAttribute('aria-expanded')).toBe('true');
  });

  test('leaves the panel closed on focus on a fine pointer', () => {
    renderCard({
      pointer: 'fine',
      enableResponsiveLayout: true,
      moreInfoPreview: 'large',
    });

    act(() => screen.getByRole('button', { name: 'Panel action' }).focus());
    expect(getMoreInfoPanel().classList).not.toContain(VISIBLE_PANEL_CLASS);
  });

  test('offers the toggle when the panel has no preview', () => {
    renderCard({ pointer: 'coarse', enableResponsiveLayout: true });

    fireEvent.click(getMoreInfoToggle());
    expect(getMoreInfoPanel().classList).toContain(VISIBLE_PANEL_CLASS);
  });
});
