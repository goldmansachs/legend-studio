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
import { unitTest } from '@finos/legend-shared/test';
import { applyResponsiveViewport } from '../LegendMarketplaceResponsiveLayout.js';

const RESPONSIVE_VIEWPORT_CONTENT =
  'width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content';

const getViewportTags = (): HTMLMetaElement[] =>
  Array.from(
    document.head.querySelectorAll<HTMLMetaElement>('meta[name="viewport"]'),
  );

afterEach(() => {
  getViewportTags().forEach((tag) => tag.remove());
});

describe(unitTest('applyResponsiveViewport'), () => {
  test('adds a viewport tag when the page has none', () => {
    applyResponsiveViewport();

    expect(getViewportTags().map((tag) => tag.content)).toEqual([
      RESPONSIVE_VIEWPORT_CONTENT,
    ]);
  });

  test('replaces the content of an existing viewport tag', () => {
    const existingTag = document.createElement('meta');
    existingTag.name = 'viewport';
    existingTag.content =
      'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no';
    document.head.appendChild(existingTag);

    applyResponsiveViewport();

    expect(getViewportTags()).toEqual([existingTag]);
    expect(existingTag.content).toBe(RESPONSIVE_VIEWPORT_CONTENT);
  });

  test('is idempotent', () => {
    applyResponsiveViewport();
    applyResponsiveViewport();

    expect(getViewportTags()).toHaveLength(1);
  });
});
