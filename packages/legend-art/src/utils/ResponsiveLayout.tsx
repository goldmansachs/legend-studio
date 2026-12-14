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

const useDeviceMediaQuery = (query: string): boolean =>
  useMediaQuery(query, { noSsr: true });

const useViewportBelow = (breakpoint: Breakpoint): boolean =>
  useDeviceMediaQuery(`(width < ${LEGEND_BREAKPOINTS[breakpoint]}px)`);

/**
 * Device checks that ignore `enableResponsiveLayout`, for code that must know the
 * device whether or not the responsive layout renders, such as telemetry.
 */
export const useIsPhoneViewport = (): boolean => useViewportBelow('sm');

export const useIsCompactViewport = (): boolean => useViewportBelow('md');

export const useIsCoarsePointerDevice = (): boolean =>
  useDeviceMediaQuery('(pointer: coarse)');

/**
 * Runs the device check on every render, whether or not the layout is enabled,
 * so the hook order never changes when the layout is toggled.
 */
const useWhenResponsiveLayoutEnabled = (
  useDeviceCheck: () => boolean,
): boolean => {
  const enabled = useIsResponsiveLayoutEnabled();
  const matches = useDeviceCheck();
  return enabled && matches;
};

export const useIsCompactLayout = (): boolean =>
  useWhenResponsiveLayoutEnabled(useIsCompactViewport);

export const useIsPhoneLayout = (): boolean =>
  useWhenResponsiveLayoutEnabled(useIsPhoneViewport);

export const useIsCoarsePointer = (): boolean =>
  useWhenResponsiveLayoutEnabled(useIsCoarsePointerDevice);

/**
 * Whether app routes open in this tab: on compact layouts and touch devices, a new tab
 * would start without the sign-in that this tab keeps in its session storage.
 */
export const useOpensAppRoutesInSameTab = (): boolean => {
  const isCompactLayout = useIsCompactLayout();
  const isCoarsePointer = useIsCoarsePointer();
  return isCompactLayout || isCoarsePointer;
};

export const useResponsiveDialogProps = (): { fullScreen: boolean } => ({
  fullScreen: useIsPhoneLayout(),
});
