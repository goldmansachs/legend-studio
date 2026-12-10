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

import { useContext } from 'react';
import { type Breakpoint, useMediaQuery } from '@mui/material';
import { ResponsiveLayoutContext } from './ResponsiveLayoutContext.js';

export const LEGEND_BREAKPOINTS: Record<Breakpoint, number> = {
  xs: 0,
  sm: 600,
  md: 900,
  lg: 1200,
  xl: 1536,
  xxl: 1800,
  xxxl: 2300,
  xxxxl: 2800,
};

export const useIsResponsiveLayoutEnabled = (): boolean =>
  useContext(ResponsiveLayoutContext);

/**
 * Evaluates the media query on every render, whether or not the layout is
 * enabled, so the hook order never changes when the layout is toggled.
 */
const useResponsiveMediaQuery = (query: string): boolean => {
  const enabled = useIsResponsiveLayoutEnabled();
  const matches = useMediaQuery(query, { noSsr: true });
  return enabled && matches;
};

const useBreakpointDown = (breakpoint: Breakpoint): boolean =>
  useResponsiveMediaQuery(`(width < ${LEGEND_BREAKPOINTS[breakpoint]}px)`);

export const useIsCompactLayout = (): boolean => useBreakpointDown('md');

export const useIsPhoneLayout = (): boolean => useBreakpointDown('sm');

export const useIsCoarsePointer = (): boolean =>
  useResponsiveMediaQuery('(pointer: coarse)');

export const useResponsiveDialogProps = (): { fullScreen: boolean } => ({
  fullScreen: useIsPhoneLayout(),
});
