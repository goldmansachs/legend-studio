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

import { expect, type Locator, type ViewportSize } from '@playwright/test';

/**
 * The width `useIsCompactLayout` turns compact below: keep in sync with the `md` entry of
 * `LEGEND_BREAKPOINTS` (`@finos/legend-art` ResponsiveLayout.tsx) and `$legend-breakpoints`.
 */
export const COMPACT_LAYOUT_BREAKPOINT = 900;

/** The width `useIsPhoneLayout` turns phone below: the `sm` entry, kept in sync the same way. */
export const PHONE_LAYOUT_BREAKPOINT = 600;

/** The smallest size, in CSS pixels, of a control people tap. */
export const MIN_TOUCH_TARGET_SIZE = 44;

export const isCompactViewport = (viewport: ViewportSize | null): boolean =>
  viewport !== null && viewport.width < COMPACT_LAYOUT_BREAKPOINT;

export const isPhoneViewport = (viewport: ViewportSize | null): boolean =>
  viewport !== null && viewport.width < PHONE_LAYOUT_BREAKPOINT;

/** Fails when the element's content is wider than the element or the element spills past the viewport. */
export const expectNoHorizontalOverflow = async (
  locator: Locator,
): Promise<void> => {
  await expect
    .poll(
      () =>
        locator.evaluate((element) =>
          Math.max(
            element.scrollWidth - element.clientWidth,
            Math.round(element.getBoundingClientRect().right) -
              document.documentElement.clientWidth,
          ),
        ),
      { message: 'the element overflows horizontally' },
    )
    .toBeLessThanOrEqual(0);
};

/** Fails when the control is smaller than a fingertip in either direction. */
export const expectTouchTarget = async (
  locator: Locator,
  size: number = MIN_TOUCH_TARGET_SIZE,
): Promise<void> => {
  await expect(locator).toBeVisible();
  const box = await locator.boundingBox();
  expect(box, 'the control has no bounding box').not.toBeNull();
  expect(box?.width ?? 0).toBeGreaterThanOrEqual(size);
  expect(box?.height ?? 0).toBeGreaterThanOrEqual(size);
};

/** Fails when another element, such as a sticky bar, covers the centre of the control. */
export const expectNotObscured = async (locator: Locator): Promise<void> => {
  await expect
    .poll(
      () =>
        locator.evaluate((element) => {
          const { left, top, width, height } = element.getBoundingClientRect();
          const hit = document.elementFromPoint(
            left + width / 2,
            top + height / 2,
          );
          return hit !== null && element.contains(hit);
        }),
      { message: 'another element covers the control' },
    )
    .toBe(true);
};
