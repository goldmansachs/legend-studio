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

const RESPONSIVE_VIEWPORT_CONTENT =
  'width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content';

/**
 * Points the viewport meta tag at the device width, adding the tag when the
 * page has none, without locking pinch zoom.
 */
export const applyResponsiveViewport = (): void => {
  const viewport =
    document.head.querySelector<HTMLMetaElement>('meta[name="viewport"]') ??
    document.head.appendChild(document.createElement('meta'));
  viewport.name = 'viewport';
  viewport.content = RESPONSIVE_VIEWPORT_CONTENT;
};
