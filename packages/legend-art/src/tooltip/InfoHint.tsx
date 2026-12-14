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

import { useId, useState } from 'react';
import { clsx } from 'clsx';
import { IconButton } from '@mui/material';
import { Tooltip } from './Tooltip.js';
import { InfoCircleIcon } from '../icon/Icon.js';
import { useIsCoarsePointer } from '../utils/ResponsiveLayout.js';

/**
 * How coarse pointers get the details: behind a toggle, as plain text where a
 * button cannot go (selects, menu items), or not at all.
 */
export enum InfoHintTouchDisplay {
  TOGGLE = 'toggle',
  INLINE = 'inline',
  NONE = 'none',
}

/**
 * An info icon with a tooltip on fine pointers; on coarse pointers, while the
 * responsive layout is enabled, the details show as `touchDisplay` says.
 */
export const InfoHint: React.FC<{
  /** What the hint explains. */
  details: React.ReactNode;
  /** The accessible name of the icon or the toggle, e.g. "Scope details". */
  label: string;
  /** Set on the icon, or on the toggle on coarse pointers. */
  className?: string | undefined;
  /** How coarse pointers get the details; behind a toggle by default. */
  touchDisplay?: InfoHintTouchDisplay | undefined;
}> = (props) => {
  const {
    details,
    label,
    className,
    touchDisplay = InfoHintTouchDisplay.TOGGLE,
  } = props;
  const isCoarsePointer = useIsCoarsePointer();
  const [isExpanded, setIsExpanded] = useState(false);
  const detailsId = useId();

  if (!isCoarsePointer) {
    return (
      <Tooltip
        className={clsx('info-hint__icon', className)}
        title={details}
        describeChild={true}
      >
        <span tabIndex={0} role="img" aria-label={label}>
          <InfoCircleIcon />
        </span>
      </Tooltip>
    );
  }

  if (touchDisplay === InfoHintTouchDisplay.NONE) {
    return null;
  }

  if (touchDisplay === InfoHintTouchDisplay.INLINE) {
    return <span className="info-hint__details">{details}</span>;
  }

  return (
    <>
      <IconButton
        className={clsx('info-hint__toggle', className)}
        aria-label={label}
        aria-expanded={isExpanded}
        aria-controls={detailsId}
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <InfoCircleIcon />
      </IconButton>
      <span id={detailsId} className="info-hint__details" hidden={!isExpanded}>
        {details}
      </span>
    </>
  );
};
