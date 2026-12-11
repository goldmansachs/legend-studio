/**
 * Copyright (c) 2020-present, Goldman Sachs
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

import { useId, useRef, useState, type JSX } from 'react';
import {
  Card,
  CardActionArea,
  CardActions,
  CardContent,
  ClickAwayListener,
  IconButton,
} from '@mui/material';
import {
  ChevronDownIcon,
  ChevronUpIcon,
  clsx,
  CubesLoadingIndicator,
  CubesLoadingIndicatorIcon,
  deserializeIcon,
  useIsCoarsePointer,
} from '@finos/legend-art';
import {
  type V1_DataProductIcon,
  V1_DataProductEmbeddedImageIcon,
  V1_DataProductLibraryIcon,
} from '@finos/legend-graph';

export const LegendMarketplaceCard = (props: {
  content: JSX.Element;
  size: 'small' | 'large';
  actions?: JSX.Element;
  onClick?: () => void;
  moreInfo?: JSX.Element | undefined;
  moreInfoPreview?: 'small' | 'large' | undefined;
  className?: string;
  cardMedia?: V1_DataProductIcon | string | undefined;
  loadingMedia?: boolean;
}): JSX.Element => {
  const {
    content,
    size,
    actions,
    onClick,
    moreInfo,
    moreInfoPreview,
    className,
    cardMedia,
    loadingMedia,
  } = props;

  const cardImage =
    cardMedia instanceof V1_DataProductEmbeddedImageIcon
      ? cardMedia.imageUrl
      : typeof cardMedia === 'string'
        ? cardMedia
        : undefined;
  const cardIcon =
    cardMedia instanceof V1_DataProductLibraryIcon ? cardMedia : undefined;

  const [isMoreInfoVisible, setIsMoreInfoVisible] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const moreInfoToggleRef = useRef<HTMLButtonElement>(null);
  const moreInfoId = useId();
  const isCoarsePointer = useIsCoarsePointer();

  const showMoreInfo = isCoarsePointer
    ? undefined
    : () => setIsMoreInfoVisible(true);
  const hideMoreInfo = isCoarsePointer
    ? undefined
    : () => setIsMoreInfoVisible(false);

  /** Leaves closing to the toggle when the toggle itself is clicked. */
  const hideMoreInfoOnClickAway = (event: MouseEvent | TouchEvent): void => {
    if (
      !(
        event.target instanceof Node &&
        moreInfoToggleRef.current?.contains(event.target)
      )
    ) {
      setIsMoreInfoVisible(false);
    }
  };

  const CardContentComponent = (
    <>
      <CardContent
        className={clsx('legend-marketplace-card__content', {
          'legend-marketplace-card__content--with-actions':
            actions !== undefined,
        })}
      >
        {content}
      </CardContent>
      {actions && (
        <CardActions className="legend-marketplace-card__actions">
          {actions}
        </CardActions>
      )}
      {moreInfo && (
        <ClickAwayListener onClickAway={hideMoreInfoOnClickAway}>
          <CardContent
            id={moreInfoId}
            className={clsx('legend-marketplace-card__more-info', {
              'legend-marketplace-card__more-info--preview--small':
                moreInfoPreview === 'small',
              'legend-marketplace-card__more-info--preview--large':
                moreInfoPreview === 'large',
              'legend-marketplace-card__more-info--visible': isMoreInfoVisible,
            })}
            onMouseEnter={
              moreInfoPreview !== undefined ? showMoreInfo : undefined
            }
            onMouseLeave={
              moreInfoPreview !== undefined ? hideMoreInfo : undefined
            }
            onFocus={
              isCoarsePointer ? () => setIsMoreInfoVisible(true) : undefined
            }
          >
            <div className="legend-marketplace-card__more-info__content">
              {moreInfo}
            </div>
          </CardContent>
        </ClickAwayListener>
      )}
    </>
  );

  return (
    <Card
      variant="outlined"
      className={clsx(
        'legend-marketplace-card',
        {
          'legend-marketplace-card--small': size === 'small',
          'legend-marketplace-card--large': size === 'large',
          'legend-marketplace-card--with-icon': cardIcon !== undefined,
          'legend-marketplace-card--with-preview--small':
            moreInfoPreview === 'small',
          'legend-marketplace-card--with-preview--large':
            moreInfoPreview === 'large',
        },
        className,
      )}
      ref={containerRef}
    >
      {loadingMedia && (
        <CubesLoadingIndicator isLoading={true}>
          <CubesLoadingIndicatorIcon />
        </CubesLoadingIndicator>
      )}
      {cardImage !== undefined && (
        <div
          className="legend-marketplace-card__image"
          style={{ backgroundImage: `url(${cardImage})` }}
        ></div>
      )}
      {cardIcon !== undefined && (
        <div className="legend-marketplace-card__icon">
          {deserializeIcon(cardIcon.libraryId, cardIcon.iconId)}
        </div>
      )}
      {onClick ? (
        <CardActionArea
          onClick={onClick}
          onMouseEnter={
            moreInfoPreview === undefined ? showMoreInfo : undefined
          }
          onMouseLeave={
            moreInfoPreview === undefined ? hideMoreInfo : undefined
          }
          className="legend-marketplace-card__content-container"
          component="div"
        >
          {CardContentComponent}
        </CardActionArea>
      ) : (
        <div
          onMouseEnter={
            moreInfoPreview === undefined ? showMoreInfo : undefined
          }
          onMouseLeave={
            moreInfoPreview === undefined ? hideMoreInfo : undefined
          }
          className="legend-marketplace-card__content-container"
        >
          {CardContentComponent}
        </div>
      )}
      {moreInfo && isCoarsePointer && (
        <IconButton
          ref={moreInfoToggleRef}
          className="legend-marketplace-card__more-info-toggle"
          aria-label={isMoreInfoVisible ? 'Hide details' : 'Show details'}
          aria-expanded={isMoreInfoVisible}
          aria-controls={moreInfoId}
          onClick={() => setIsMoreInfoVisible(!isMoreInfoVisible)}
        >
          {isMoreInfoVisible ? <ChevronDownIcon /> : <ChevronUpIcon />}
        </IconButton>
      )}
    </Card>
  );
};
