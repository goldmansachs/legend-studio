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

import { describe, expect, jest, test } from '@jest/globals';
import { BaseLayoutState } from '../BaseLayoutState.js';

const SECTION_ANCHOR = 'section';

class TEST__LayoutState extends BaseLayoutState {
  protected getValidAnchors(): string[] {
    return [SECTION_ANCHOR];
  }

  protected get expectedGridCount(): number {
    return 0;
  }
}

const rectAt = (top: number, height = 0): DOMRect => ({
  x: 0,
  y: top,
  top,
  left: 0,
  right: 0,
  bottom: top + height,
  width: 0,
  height,
  toJSON: () => ({}),
});

const createElementAt = (top: number, height = 0): HTMLElement => {
  const element = document.createElement('div');
  jest
    .spyOn(element, 'getBoundingClientRect')
    .mockReturnValue(rectAt(top, height));
  return element;
};

const navigateToSection = (headerPosition: 'absolute' | 'static'): number => {
  const layoutState = new TEST__LayoutState();
  const frame = createElementAt(50);
  frame.scrollTop = 100;
  const header = createElementAt(50, 140);
  header.style.position = headerPosition;
  layoutState.setFrame(frame);
  layoutState.header = header;
  layoutState.setWikiPageAnchor(SECTION_ANCHOR, createElementAt(650));
  layoutState.setWikiPageAnchorToNavigate({ anchor: SECTION_ANCHOR });

  layoutState.navigateWikiPageAnchor();

  return frame.scrollTop;
};

describe('BaseLayoutState wiki page navigation', () => {
  test('scrolls the section below the header while the header floats over the frame', () => {
    expect(navigateToSection('absolute')).toBe(560);
  });

  test('scrolls the section to the top of the frame while the header scrolls with the page', () => {
    expect(navigateToSection('static')).toBe(700);
  });
});
