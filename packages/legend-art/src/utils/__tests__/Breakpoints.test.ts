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
 * @jest-environment-options {"customExportConditions": ["node"]}
 */

import { describe, expect, test } from '@jest/globals';
import { resolve } from 'path';
import { compileString } from 'sass';
import { guaranteeNonNullable } from '@finos/legend-shared';
import { unitTest } from '@finos/legend-shared/test';
import { LEGEND_BREAKPOINTS } from '../ResponsiveLayout.js';

const SCSS_DIR = resolve(__dirname, '../../../scss');

const compileWithBreakpoints = (source: string): string =>
  compileString(`@use 'breakpoints' as *;\n${source}`, {
    loadPaths: [SCSS_DIR],
  }).css.replace(/\s+/gu, ' ');

describe('Breakpoints SCSS', () => {
  test(unitTest('Mirrors LEGEND_BREAKPOINTS'), () => {
    const css = compileWithBreakpoints(
      `:root { @each $name, $width in $legend-breakpoints { --#{$name}: #{$width}; } }`,
    );
    const scssBreakpoints = Object.fromEntries(
      Array.from(
        css.matchAll(/--(?<name>\w+): (?<width>\d+)(?:px)?;/gu),
        (match): [string, number] => [
          guaranteeNonNullable(match.groups?.name, 'breakpoint name'),
          Number(guaranteeNonNullable(match.groups?.width, 'breakpoint width')),
        ],
      ),
    );
    expect(scssBreakpoints).toEqual(LEGEND_BREAKPOINTS);
  });

  test(unitTest('Scopes responsive rules to the enabled layout'), () => {
    const css = compileWithBreakpoints(`
      .panel {
        @include responsiveLayout { margin: 0; }
        @include responsiveDown(md) { width: 100%; }
        @include touch { padding: 0; }
      }
      @include responsiveRootDown(md) { --header-height: 56px; }
    `);
    expect(css).toContain('.legend-responsive .panel { margin: 0; }');
    expect(css).toContain(
      '@media (width < 900px) { .legend-responsive .panel { width: 100%; } }',
    );
    expect(css).toContain(
      '@media (pointer: coarse) { .legend-responsive .panel { padding: 0; } }',
    );
    expect(css).toContain(
      '@media (width < 900px) { body.legend-responsive { --header-height: 56px; } }',
    );
  });

  test(unitTest('Scopes nested responsive rules once'), () => {
    const css = compileWithBreakpoints(`
      .panel {
        @include responsiveDown(sm) { @include touchTarget(48px); }
      }
    `);
    expect(css).toContain(
      '@media (width < 600px) and (pointer: coarse) { .legend-responsive .panel { min-width: 48px; min-height: 48px; } }',
    );
    expect(css).not.toContain('.legend-responsive .legend-responsive');
  });

  test(unitTest('Rejects an unknown breakpoint'), () => {
    expect(() =>
      compileWithBreakpoints(
        `.panel { @include responsiveDown(tablet) { width: 100%; } }`,
      ),
    ).toThrow('Unknown breakpoint `tablet`');
  });
});
