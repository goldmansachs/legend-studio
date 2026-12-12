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

import { Button, Checkbox, FormControlLabel } from '@mui/material';
import { isNonNullable } from '@finos/legend-shared';
import { observer } from 'mobx-react-lite';
import type {
  EntitlementsCard,
  EntitlementsCardSelection,
} from '../../../utils/EntitlementsUtils.js';

const getCardName = (card: EntitlementsCard): string =>
  [card.title, card.subtitle, card.accessibleDetail]
    .filter(isNonNullable)
    .join(', ');

/**
 * Renders the rows of an entitlements grid as cards on phones, each with a
 * Details button and, when `selection` is set, a checkbox.
 */
export const EntitlementsCardList = observer(
  (props: {
    label: string;
    cards: EntitlementsCard[];
    loading: boolean;
    loadingMessage: string;
    emptyMessage: string;
    onOpen: (id: string) => void;
    selection?: EntitlementsCardSelection | undefined;
  }): React.ReactNode => {
    const {
      label,
      cards,
      loading,
      loadingMessage,
      emptyMessage,
      onOpen,
      selection,
    } = props;

    const statusMessage = loading
      ? loadingMessage
      : cards.length === 0
        ? emptyMessage
        : undefined;
    const resultCount = `${cards.length} ${cards.length === 1 ? 'result' : 'results'}`;

    const selectedCount = selection
      ? cards.filter((card) => selection.selectedIds.has(card.id)).length
      : 0;

    const setCardsSelected = (
      cardSelection: EntitlementsCardSelection,
      ids: string[],
      selected: boolean,
    ): void => {
      const selectedIds = new Set(cardSelection.selectedIds);
      ids.forEach((id) => {
        if (selected) {
          selectedIds.add(id);
        } else {
          selectedIds.delete(id);
        }
      });
      cardSelection.setSelectedIds(selectedIds);
    };

    return (
      <div className="marketplace-lakehouse-entitlements-cards">
        <div
          className="marketplace-lakehouse-entitlements-cards__announcement"
          role="status"
        >
          {`${label}: ${statusMessage ?? resultCount}`}
        </div>
        {statusMessage !== undefined ? (
          <div className="marketplace-lakehouse-entitlements-cards__status">
            {statusMessage}
          </div>
        ) : (
          <>
            {selection && (
              <FormControlLabel
                className="marketplace-lakehouse-entitlements-cards__select-all"
                label="Select all"
                control={
                  <Checkbox
                    className="marketplace-lakehouse-entitlements-cards__checkbox"
                    checked={selectedCount === cards.length}
                    indeterminate={
                      selectedCount > 0 && selectedCount < cards.length
                    }
                    onChange={(_, checked) =>
                      setCardsSelected(
                        selection,
                        cards.map((card) => card.id),
                        checked,
                      )
                    }
                    slotProps={{
                      input: { 'aria-label': `Select all ${label}` },
                    }}
                  />
                }
              />
            )}
            <ul
              className="marketplace-lakehouse-entitlements-cards__list"
              role="list"
              aria-label={label}
            >
              {cards.map((card) => (
                <li
                  key={card.id}
                  className="marketplace-lakehouse-entitlements-cards__card"
                >
                  <div className="marketplace-lakehouse-entitlements-cards__card__header">
                    {selection && (
                      <Checkbox
                        className="marketplace-lakehouse-entitlements-cards__checkbox"
                        checked={selection.selectedIds.has(card.id)}
                        onChange={(_, checked) =>
                          setCardsSelected(selection, [card.id], checked)
                        }
                        slotProps={{
                          input: {
                            'aria-label': `Select ${getCardName(card)}`,
                          },
                        }}
                      />
                    )}
                    <div className="marketplace-lakehouse-entitlements-cards__card__heading">
                      <div className="marketplace-lakehouse-entitlements-cards__card__title">
                        {card.title}
                      </div>
                      <div className="marketplace-lakehouse-entitlements-cards__card__subtitle">
                        {card.subtitle}
                      </div>
                    </div>
                  </div>
                  <dl className="marketplace-lakehouse-entitlements-cards__card__fields">
                    {card.fields.map((field) => (
                      <div
                        key={field.label}
                        className="marketplace-lakehouse-entitlements-cards__card__field"
                      >
                        <dt className="marketplace-lakehouse-entitlements-cards__card__field__label">
                          {field.label}
                        </dt>
                        <dd className="marketplace-lakehouse-entitlements-cards__card__field__value">
                          {field.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                  <Button
                    className="marketplace-lakehouse-entitlements-cards__card__details-btn"
                    variant="outlined"
                    aria-label={`Details for ${getCardName(card)}`}
                    onClick={() => onOpen(card.id)}
                  >
                    Details
                  </Button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    );
  },
);
