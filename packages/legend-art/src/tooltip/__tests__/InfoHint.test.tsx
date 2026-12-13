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
import { fireEvent, render, screen } from '@testing-library/react';
import { guaranteeNonNullable } from '@finos/legend-shared';
import { unitTest } from '@finos/legend-shared/test';
import { setPointer } from '@finos/legend-dev-utils/jest/mockMatchMedia';
import { LegendStyleProvider } from '../../utils/LegendStyleProvider.js';
import { InfoHint, InfoHintTouchDisplay } from '../InfoHint.js';

const ICON_CLASS_NAME = 'test-hint__icon';
const LABEL = 'Scope details';
const DETAILS = 'Deployment: 12345';

const renderHint = (options: {
  enableResponsiveLayout: boolean;
  pointer: 'coarse' | 'fine';
  touchDisplay?: InfoHintTouchDisplay;
}) => {
  setPointer(options.pointer);
  return render(
    <LegendStyleProvider
      enableResponsiveLayout={options.enableResponsiveLayout}
    >
      <InfoHint
        className={ICON_CLASS_NAME}
        label={LABEL}
        details={<span>{DETAILS}</span>}
        touchDisplay={options.touchDisplay}
      />
    </LegendStyleProvider>,
  );
};

const getDetailsPanel = (toggle: HTMLElement): HTMLElement =>
  guaranteeNonNullable(
    document.getElementById(
      guaranteeNonNullable(toggle.getAttribute('aria-controls')),
    ),
    'Expected the details panel the toggle controls',
  );

afterEach(() => {
  setPointer('fine');
});

describe(unitTest('InfoHint'), () => {
  test('keeps the tooltip icon on a fine pointer', () => {
    const { container } = renderHint({
      enableResponsiveLayout: true,
      pointer: 'fine',
    });

    expect(screen.queryByRole('button', { name: LABEL })).toBeNull();
    expect(screen.queryByText(DETAILS)).toBeNull();
    expect(container.querySelector(`svg.${ICON_CLASS_NAME}`)).not.toBeNull();
  });

  test('keeps the tooltip icon on a coarse pointer while the responsive layout is off', () => {
    const { container } = renderHint({
      enableResponsiveLayout: false,
      pointer: 'coarse',
      touchDisplay: InfoHintTouchDisplay.NONE,
    });

    expect(screen.queryByRole('button', { name: LABEL })).toBeNull();
    expect(container.querySelector(`svg.${ICON_CLASS_NAME}`)).not.toBeNull();
  });

  test('expands and collapses the details on tap on a coarse pointer', () => {
    renderHint({ enableResponsiveLayout: true, pointer: 'coarse' });

    const toggle = screen.getByRole('button', { name: LABEL });
    const details = getDetailsPanel(toggle);
    expect(toggle.classList.contains(ICON_CLASS_NAME)).toBe(true);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(details.tagName).toBe('SPAN');
    expect(details.hidden).toBe(true);

    fireEvent.click(toggle);

    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(details.hidden).toBe(false);
    expect(details.textContent).toBe(DETAILS);

    fireEvent.click(toggle);

    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(details.hidden).toBe(true);
  });

  test('shows the details as plain text, with no button, inline on a coarse pointer', () => {
    const { container } = renderHint({
      enableResponsiveLayout: true,
      pointer: 'coarse',
      touchDisplay: InfoHintTouchDisplay.INLINE,
    });

    expect(container.querySelector('button')).toBeNull();
    expect(container.querySelector('svg')).toBeNull();
    expect(screen.getByText(DETAILS).closest('.info-hint__details')).not.toBe(
      null,
    );
  });

  test('renders nothing when hidden on a coarse pointer', () => {
    const { container } = renderHint({
      enableResponsiveLayout: true,
      pointer: 'coarse',
      touchDisplay: InfoHintTouchDisplay.NONE,
    });

    expect(container.querySelector('button')).toBeNull();
    expect(container.querySelector('svg')).toBeNull();
    expect(screen.queryByText(DETAILS)).toBeNull();
  });
});
