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

/**
 * Installs a jsdom `window.matchMedia` that evaluates `min-width`, `max-width`,
 * `width` range and `pointer` conditions joined with `and`; others never match.
 */

const DEFAULT_VIEWPORT_WIDTH = 1024;
const DEFAULT_POINTER = 'fine';

const viewport = {
  width: DEFAULT_VIEWPORT_WIDTH,
  pointer: DEFAULT_POINTER,
};

const mediaQueryLists = new Set();

const RANGE_CONDITION_PATTERN =
  /^\(\s*width\s*(<=|>=|<|>)\s*(\d+(?:\.\d+)?)px\s*\)$/u;
const WIDTH_CONDITION_PATTERN =
  /^\(\s*(min-width|max-width)\s*:\s*(\d+(?:\.\d+)?)px\s*\)$/u;
const POINTER_CONDITION_PATTERN =
  /^\(\s*pointer\s*:\s*(coarse|fine|none)\s*\)$/u;

const WIDTH_COMPARATORS = {
  '<': (width, limit) => width < limit,
  '<=': (width, limit) => width <= limit,
  '>': (width, limit) => width > limit,
  '>=': (width, limit) => width >= limit,
  'max-width': (width, limit) => width <= limit,
  'min-width': (width, limit) => width >= limit,
};

const evaluateCondition = (condition) => {
  const widthCondition =
    condition.match(RANGE_CONDITION_PATTERN) ??
    condition.match(WIDTH_CONDITION_PATTERN);
  if (widthCondition) {
    return WIDTH_COMPARATORS[widthCondition[1]](
      viewport.width,
      Number(widthCondition[2]),
    );
  }
  const pointerCondition = condition.match(POINTER_CONDITION_PATTERN);
  return pointerCondition?.[1] === viewport.pointer;
};

const evaluateMediaQuery = (media) =>
  media
    .trim()
    .split(/\s+and\s+/u)
    .every(evaluateCondition);

class MockMediaQueryList extends EventTarget {
  media;
  onchange = null;
  #lastMatches;

  constructor(media) {
    super();
    this.media = media;
    this.#lastMatches = this.matches;
  }

  get matches() {
    return evaluateMediaQuery(this.media);
  }

  addListener(listener) {
    this.addEventListener('change', listener);
  }

  removeListener(listener) {
    this.removeEventListener('change', listener);
  }

  notifyIfChanged() {
    const matches = this.matches;
    if (matches === this.#lastMatches) {
      return;
    }
    this.#lastMatches = matches;
    const event = new Event('change');
    Object.defineProperties(event, {
      matches: { value: matches },
      media: { value: this.media },
    });
    this.onchange?.(event);
    this.dispatchEvent(event);
  }
}

const updateViewport = (changes) => {
  Object.assign(viewport, changes);
  mediaQueryLists.forEach((mediaQueryList) => mediaQueryList.notifyIfChanged());
};

/**
 * Sets the viewport width in CSS pixels and fires `change` on every media
 * query list whose result changes.
 */
export const setViewportWidth = (width) => updateViewport({ width });

/**
 * Sets the primary pointer (`coarse`, `fine` or `none`) and fires `change` on
 * every media query list whose result changes.
 */
export const setPointer = (pointer) => updateViewport({ pointer });

/**
 * Restores the default viewport (1024 px wide, fine pointer) and fires
 * `change` on every media query list whose result changes.
 */
export const resetViewport = () =>
  updateViewport({ width: DEFAULT_VIEWPORT_WIDTH, pointer: DEFAULT_POINTER });

window.matchMedia = (media) => {
  const mediaQueryList = new MockMediaQueryList(media);
  mediaQueryLists.add(mediaQueryList);
  return mediaQueryList;
};
