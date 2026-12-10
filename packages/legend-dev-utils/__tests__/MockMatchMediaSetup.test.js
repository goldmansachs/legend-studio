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
 *
 * @jest-environment jsdom
 */

import { beforeEach, describe, test, expect, jest } from '@jest/globals';
import { unitTest } from '../jest/testUtils.js';
import {
  resetViewport,
  setPointer,
  setViewportWidth,
} from '../jest/mockMatchMedia.js';

const matchesAt = (width, query) => {
  setViewportWidth(width);
  return window.matchMedia(query).matches;
};

describe('mockMatchMedia', () => {
  beforeEach(resetViewport);

  test(unitTest('Evaluates each width condition at the boundaries'), () => {
    expect(
      [599, 600, 899, 900].map((width) =>
        matchesAt(width, '(min-width: 600px)'),
      ),
    ).toEqual([false, true, true, true]);
    expect(
      [599, 600, 899, 900].map((width) =>
        matchesAt(width, '(max-width: 899.95px)'),
      ),
    ).toEqual([true, true, true, false]);
    expect(
      [599, 600, 899, 900].map((width) => matchesAt(width, '(width < 900px)')),
    ).toEqual([true, true, true, false]);
    expect(
      [599, 600, 899, 900].map((width) => matchesAt(width, '(width >= 600px)')),
    ).toEqual([false, true, true, true]);
    expect(
      [599, 600, 899, 900].map((width) => matchesAt(width, '(width <= 600px)')),
    ).toEqual([true, true, false, false]);
    expect(
      [599, 600, 899, 900].map((width) => matchesAt(width, '(width > 899px)')),
    ).toEqual([false, false, false, true]);
  });

  test(unitTest('Evaluates the pointer condition'), () => {
    expect(window.matchMedia('(pointer: fine)').matches).toBe(true);
    expect(window.matchMedia('(pointer: coarse)').matches).toBe(false);
    setPointer('coarse');
    expect(window.matchMedia('(pointer: fine)').matches).toBe(false);
    expect(window.matchMedia('(pointer: coarse)').matches).toBe(true);
  });

  test(unitTest('Requires every condition joined with and'), () => {
    setPointer('coarse');
    expect(matchesAt(599, '(width < 900px) and (pointer: coarse)')).toBe(true);
    expect(matchesAt(900, '(width < 900px) and (pointer: coarse)')).toBe(false);
  });

  test(unitTest('Never matches an unsupported condition'), () => {
    expect(window.matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(
      false,
    );
    expect(window.matchMedia('(min-width: 40em)').matches).toBe(false);
  });

  test(unitTest('Restores the default viewport'), () => {
    const mediaQueryList = window.matchMedia(
      '(width >= 1024px) and (pointer: fine)',
    );
    const onEvent = jest.fn();
    mediaQueryList.addEventListener('change', onEvent);
    setViewportWidth(375);
    setPointer('coarse');
    expect(mediaQueryList.matches).toBe(false);

    resetViewport();
    expect(mediaQueryList.matches).toBe(true);
    expect(onEvent).toHaveBeenCalledTimes(2);
  });

  test(unitTest('Keeps the query and a live result on the list'), () => {
    const mediaQueryList = window.matchMedia('(width < 900px)');
    expect(mediaQueryList.media).toBe('(width < 900px)');
    expect(mediaQueryList.matches).toBe(false);
    setViewportWidth(899);
    expect(mediaQueryList.matches).toBe(true);
  });

  test(unitTest('Fires change listeners only when the result changes'), () => {
    const mediaQueryList = window.matchMedia('(width < 900px)');
    const onEvent = jest.fn();
    const onLegacyEvent = jest.fn();
    const onChangeProperty = jest.fn();
    mediaQueryList.addEventListener('change', onEvent);
    mediaQueryList.addListener(onLegacyEvent);
    mediaQueryList.onchange = onChangeProperty;

    setViewportWidth(950);
    expect(onEvent).not.toHaveBeenCalled();

    setViewportWidth(899);
    expect(onEvent).toHaveBeenCalledTimes(1);
    expect(onLegacyEvent).toHaveBeenCalledTimes(1);
    expect(onChangeProperty).toHaveBeenCalledTimes(1);
    const event = onEvent.mock.calls[0][0];
    expect(event.type).toBe('change');
    expect(event.matches).toBe(true);
    expect(event.media).toBe('(width < 900px)');

    setViewportWidth(600);
    expect(onEvent).toHaveBeenCalledTimes(1);
  });

  test(unitTest('Stops calling removed change listeners'), () => {
    const mediaQueryList = window.matchMedia('(pointer: coarse)');
    const onEvent = jest.fn();
    const onLegacyEvent = jest.fn();
    mediaQueryList.addEventListener('change', onEvent);
    mediaQueryList.addListener(onLegacyEvent);
    mediaQueryList.removeEventListener('change', onEvent);
    mediaQueryList.removeListener(onLegacyEvent);

    setPointer('coarse');
    expect(onEvent).not.toHaveBeenCalled();
    expect(onLegacyEvent).not.toHaveBeenCalled();
  });
});
