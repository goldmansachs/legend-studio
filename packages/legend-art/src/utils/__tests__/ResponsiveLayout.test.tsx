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
import { useEffect } from 'react';
import { act, render, renderHook } from '@testing-library/react';
import { useTheme } from '@mui/material';
import { unitTest } from '@finos/legend-shared/test';
import {
  resetViewport,
  setPointer,
  setViewportWidth,
} from '@finos/legend-dev-utils/jest/mockMatchMedia';
import { LegendStyleProvider } from '../LegendStyleProvider.js';
import {
  LEGEND_BREAKPOINTS,
  useIsCoarsePointer,
  useIsCoarsePointerDevice,
  useIsCompactLayout,
  useIsCompactViewport,
  useIsPhoneLayout,
  useIsPhoneViewport,
  useIsResponsiveLayoutEnabled,
  useOpensAppRoutesInSameTab,
  useResponsiveDialogProps,
} from '../ResponsiveLayout.js';

const RESPONSIVE_LAYOUT_CLASS_NAME = 'legend-responsive';
const KEYBOARD_INSET_PROPERTY = '--legend-keyboard-inset';

class MockVisualViewport extends EventTarget {
  height = window.innerHeight;
  offsetTop = 0;
  scale = 1;
}

const useResponsiveLayout = () => ({
  enabled: useIsResponsiveLayoutEnabled(),
  compact: useIsCompactLayout(),
  phone: useIsPhoneLayout(),
  coarsePointer: useIsCoarsePointer(),
  dialogProps: useResponsiveDialogProps(),
});

const useDevice = () => ({
  phoneViewport: useIsPhoneViewport(),
  compactViewport: useIsCompactViewport(),
  coarsePointer: useIsCoarsePointerDevice(),
});

function renderWithLayout<T>(hook: () => T, enableResponsiveLayout?: boolean) {
  return renderHook(hook, {
    wrapper: ({ children }) => (
      <LegendStyleProvider enableResponsiveLayout={enableResponsiveLayout}>
        {children}
      </LegendStyleProvider>
    ),
  });
}

const renderResponsiveLayout = (enableResponsiveLayout?: boolean) =>
  renderWithLayout(useResponsiveLayout, enableResponsiveLayout);

const renderStyleProvider = (
  enableResponsiveLayout: boolean,
  children?: React.ReactNode,
) =>
  render(
    <LegendStyleProvider enableResponsiveLayout={enableResponsiveLayout}>
      {children}
    </LegendStyleProvider>,
  );

const setVisualViewport = (viewport: MockVisualViewport | undefined): void => {
  Object.defineProperty(window, 'visualViewport', {
    configurable: true,
    value: viewport,
  });
};

const getKeyboardInset = (): string =>
  document.body.style.getPropertyValue(KEYBOARD_INSET_PROPERTY);

describe('LegendStyleProvider', () => {
  test(unitTest('Uses the shared breakpoints in the theme'), () => {
    const { result } = renderHook(useTheme, {
      wrapper: ({ children }) => (
        <LegendStyleProvider>{children}</LegendStyleProvider>
      ),
    });
    expect(result.current.breakpoints.values).toEqual(LEGEND_BREAKPOINTS);
  });

  test(
    unitTest('Leaves the body unmarked unless the layout is enabled'),
    () => {
      renderResponsiveLayout();
      expect(
        document.body.classList.contains(RESPONSIVE_LAYOUT_CLASS_NAME),
      ).toBe(false);
    },
  );

  test(unitTest('Marks the body while the layout is enabled'), () => {
    const { rerender, unmount } = renderResponsiveLayout(true);
    expect(document.body.classList.contains(RESPONSIVE_LAYOUT_CLASS_NAME)).toBe(
      true,
    );

    rerender();
    expect(document.body.classList.contains(RESPONSIVE_LAYOUT_CLASS_NAME)).toBe(
      true,
    );

    unmount();
    expect(document.body.classList.contains(RESPONSIVE_LAYOUT_CLASS_NAME)).toBe(
      false,
    );
  });

  test(
    unitTest('Marks the body before the effects of its children run'),
    () => {
      const bodyClassesSeenByChild: boolean[] = [];
      const Child: React.FC = () => {
        useEffect(() => {
          bodyClassesSeenByChild.push(
            document.body.classList.contains(RESPONSIVE_LAYOUT_CLASS_NAME),
          );
        }, []);
        return null;
      };
      renderStyleProvider(true, <Child />);
      expect(bodyClassesSeenByChild).toEqual([true]);
    },
  );
});

describe('Responsive layout hooks', () => {
  beforeEach(resetViewport);

  test(unitTest('Report nothing while the layout is disabled'), () => {
    setViewportWidth(320);
    setPointer('coarse');
    const { result } = renderResponsiveLayout();
    expect(result.current).toEqual({
      enabled: false,
      compact: false,
      phone: false,
      coarsePointer: false,
      dialogProps: { fullScreen: false },
    });
  });

  test(unitTest('Report the desktop layout on a wide viewport'), () => {
    setViewportWidth(1200);
    const { result } = renderResponsiveLayout(true);
    expect(result.current).toEqual({
      enabled: true,
      compact: false,
      phone: false,
      coarsePointer: false,
      dialogProps: { fullScreen: false },
    });
  });

  test(unitTest('Switch to the compact layout below 900px'), () => {
    setViewportWidth(900);
    const { result } = renderResponsiveLayout(true);
    expect(result.current.compact).toBe(false);

    act(() => setViewportWidth(899));
    expect(result.current.compact).toBe(true);
    expect(result.current.phone).toBe(false);
  });

  test(
    unitTest('Switch to the phone layout and full-screen dialogs below 600px'),
    () => {
      setViewportWidth(600);
      const { result } = renderResponsiveLayout(true);
      expect(result.current.phone).toBe(false);
      expect(result.current.dialogProps).toEqual({ fullScreen: false });

      act(() => setViewportWidth(599));
      expect(result.current.phone).toBe(true);
      expect(result.current.compact).toBe(true);
      expect(result.current.dialogProps).toEqual({ fullScreen: true });
    },
  );

  test(unitTest('Detect a coarse pointer'), () => {
    const { result } = renderResponsiveLayout(true);
    expect(result.current.coarsePointer).toBe(false);

    act(() => setPointer('coarse'));
    expect(result.current.coarsePointer).toBe(true);
  });

  test(
    unitTest('Report the device whether or not the layout is enabled'),
    () => {
      setViewportWidth(320);
      setPointer('coarse');
      expect(renderWithLayout(useDevice).result.current).toEqual({
        phoneViewport: true,
        compactViewport: true,
        coarsePointer: true,
      });

      resetViewport();
      setViewportWidth(700);
      expect(renderWithLayout(useDevice, true).result.current).toEqual({
        phoneViewport: false,
        compactViewport: true,
        coarsePointer: false,
      });
    },
  );

  test(
    unitTest('Open app routes in the same tab on compact layouts and touch'),
    () => {
      setViewportWidth(320);
      setPointer('coarse');
      expect(renderWithLayout(useOpensAppRoutesInSameTab).result.current).toBe(
        false,
      );

      resetViewport();
      setViewportWidth(1200);
      const { result } = renderWithLayout(useOpensAppRoutesInSameTab, true);
      expect(result.current).toBe(false);

      act(() => setViewportWidth(899));
      expect(result.current).toBe(true);

      act(() => {
        setViewportWidth(1200);
        setPointer('coarse');
      });
      expect(result.current).toBe(true);
    },
  );

  test(unitTest('Keep the hook order when the layout is toggled'), () => {
    setViewportWidth(599);
    let enableResponsiveLayout = false;
    const { result, rerender } = renderHook(useResponsiveLayout, {
      wrapper: ({ children }) => (
        <LegendStyleProvider enableResponsiveLayout={enableResponsiveLayout}>
          {children}
        </LegendStyleProvider>
      ),
    });
    expect(result.current.phone).toBe(false);

    enableResponsiveLayout = true;
    rerender();
    expect(result.current.phone).toBe(true);
    expect(document.body.classList.contains(RESPONSIVE_LAYOUT_CLASS_NAME)).toBe(
      true,
    );

    enableResponsiveLayout = false;
    rerender();
    expect(result.current.phone).toBe(false);
    expect(document.body.classList.contains(RESPONSIVE_LAYOUT_CLASS_NAME)).toBe(
      false,
    );
  });
});

describe('Keyboard inset', () => {
  afterEach(() => {
    setVisualViewport(undefined);
  });

  test(unitTest('Tracks the height the on-screen keyboard covers'), () => {
    const viewport = new MockVisualViewport();
    setVisualViewport(viewport);
    const { unmount } = renderStyleProvider(true);
    expect(getKeyboardInset()).toBe('0px');

    act(() => {
      viewport.height = window.innerHeight - 300;
      viewport.dispatchEvent(new Event('resize'));
    });
    expect(getKeyboardInset()).toBe('300px');

    act(() => {
      viewport.offsetTop = 100;
      viewport.dispatchEvent(new Event('scroll'));
    });
    expect(getKeyboardInset()).toBe('200px');

    unmount();
    expect(getKeyboardInset()).toBe('');
  });

  test(unitTest('Ignores the viewport a pinch zoom shrinks'), () => {
    const viewport = new MockVisualViewport();
    setVisualViewport(viewport);
    renderStyleProvider(true);

    act(() => {
      viewport.scale = 2;
      viewport.height = window.innerHeight / 2;
      viewport.offsetTop = 150;
      viewport.dispatchEvent(new Event('resize'));
    });
    expect(getKeyboardInset()).toBe('0px');

    act(() => {
      viewport.offsetTop = 300;
      viewport.dispatchEvent(new Event('scroll'));
    });
    expect(getKeyboardInset()).toBe('0px');

    act(() => {
      viewport.scale = 1;
      viewport.height = window.innerHeight - 300;
      viewport.offsetTop = 0;
      viewport.dispatchEvent(new Event('resize'));
    });
    expect(getKeyboardInset()).toBe('300px');
  });

  test(unitTest('Does nothing while the layout is disabled'), () => {
    const viewport = new MockVisualViewport();
    viewport.height = window.innerHeight - 300;
    setVisualViewport(viewport);
    renderStyleProvider(false);
    expect(getKeyboardInset()).toBe('');
  });

  test(unitTest('Does nothing when the browser has no visual viewport'), () => {
    renderStyleProvider(true);
    expect(getKeyboardInset()).toBe('');
  });
});
