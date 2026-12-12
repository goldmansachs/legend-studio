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
import { fireEvent, render, screen, within } from '@testing-library/react';
import { guaranteeNonNullable } from '@finos/legend-shared';
import { unitTest } from '@finos/legend-shared/test';
import type {
  EntitlementsCard,
  EntitlementsCardSelection,
} from '../../../../utils/EntitlementsUtils.js';
import { EntitlementsCardList } from '../EntitlementsCardList.js';

const CARDS: EntitlementsCard[] = [
  {
    id: 'task-1',
    title: 'Product A',
    subtitle: 'Group A',
    fields: [{ label: 'Requester', value: 'requester-a' }],
  },
  {
    id: 'task-2',
    title: 'Product B',
    subtitle: 'Group B',
    fields: [{ label: 'Requester', value: 'requester-b' }],
  },
];

const renderCardList = (options?: {
  cards?: EntitlementsCard[];
  loading?: boolean;
  selection?: EntitlementsCardSelection;
}) => {
  const onOpen = jest.fn<(id: string) => void>();
  const renderList = (cards: EntitlementsCard[]) => (
    <EntitlementsCardList
      label="Approvals"
      cards={cards}
      loading={options?.loading ?? false}
      loadingMessage="Loading approvals"
      emptyMessage="No approvals"
      onOpen={onOpen}
      selection={options?.selection}
    />
  );
  const result = render(renderList(options?.cards ?? CARDS));
  return {
    onOpen,
    unmount: result.unmount,
    rerender: (cards: EntitlementsCard[]) => result.rerender(renderList(cards)),
  };
};

const createSelection = (selectedIds: string[]) => {
  const setSelectedIds = jest.fn<(ids: Set<string>) => void>();
  return {
    selection: { selectedIds: new Set(selectedIds), setSelectedIds },
    setSelectedIds,
  };
};

describe(unitTest('EntitlementsCardList'), () => {
  test('renders one read-only card per row with its fields', () => {
    renderCardList();

    const list = screen.getByRole('list', { name: 'Approvals' });
    expect(list.getAttribute('role')).toBe('list');
    const cards = within(list).getAllByRole('listitem');
    expect(cards).toHaveLength(2);
    const firstCard = guaranteeNonNullable(cards[0], 'First card not found');
    within(firstCard).getByText('Product A');
    within(firstCard).getByText('Group A');
    within(firstCard).getByText('requester-a');
    expect(screen.queryByRole('checkbox')).toBeNull();
  });

  test('opens the card whose Details button is pressed', () => {
    const { onOpen } = renderCardList();

    fireEvent.click(
      screen.getByRole('button', { name: 'Details for Product B, Group B' }),
    );

    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(onOpen).toHaveBeenCalledWith('task-2');
  });

  test('shows and announces the loading and empty messages instead of cards', () => {
    const { unmount } = renderCardList({ loading: true });
    screen.getByText('Loading approvals');
    expect(screen.getByRole('status').textContent).toBe(
      'Approvals: Loading approvals',
    );
    expect(screen.queryByRole('list')).toBeNull();
    unmount();

    renderCardList({ cards: [] });
    screen.getByText('No approvals');
    expect(screen.getByRole('status').textContent).toBe(
      'Approvals: No approvals',
    );
  });

  test('announces the card count in the same live region as the cards change', () => {
    const { rerender } = renderCardList();
    const status = screen.getByRole('status');
    expect(status.textContent).toBe('Approvals: 2 results');

    rerender(CARDS.slice(0, 1));
    expect(screen.getByRole('status')).toBe(status);
    expect(status.textContent).toBe('Approvals: 1 result');

    rerender([]);
    expect(screen.getByRole('status')).toBe(status);
    expect(status.textContent).toBe('Approvals: No approvals');
  });

  test('tells cards with the same title and subtitle apart by their detail', () => {
    const { selection } = createSelection([]);
    renderCardList({
      cards: [
        {
          id: 'task-1',
          title: 'Product A',
          subtitle: 'Group A',
          accessibleDetail: 'user-a',
          fields: [],
        },
        {
          id: 'task-3',
          title: 'Product A',
          subtitle: 'Group A',
          accessibleDetail: 'user-b',
          fields: [],
        },
      ],
      selection,
    });

    screen.getByRole('checkbox', { name: 'Select Product A, Group A, user-a' });
    screen.getByRole('checkbox', { name: 'Select Product A, Group A, user-b' });
    screen.getByRole('button', {
      name: 'Details for Product A, Group A, user-b',
    });
  });

  test('adds a ticked card to the selection and keeps the other ids', () => {
    const { selection, setSelectedIds } = createSelection(['other-task']);
    renderCardList({ selection });

    fireEvent.click(
      screen.getByRole('checkbox', { name: 'Select Product A, Group A' }),
    );

    expect(setSelectedIds).toHaveBeenCalledWith(
      new Set(['other-task', 'task-1']),
    );
  });

  test('removes an unticked card from the selection', () => {
    const { selection, setSelectedIds } = createSelection(['task-1']);
    renderCardList({ selection });

    fireEvent.click(
      screen.getByRole('checkbox', { name: 'Select Product A, Group A' }),
    );

    expect(setSelectedIds).toHaveBeenCalledWith(new Set());
  });

  test('selects every card from a partial selection', () => {
    const partial = createSelection(['task-1', 'other-task']);
    renderCardList({ selection: partial.selection });
    const selectAll = screen.getByRole('checkbox', {
      name: 'Select all Approvals',
    });
    expect(selectAll.getAttribute('data-indeterminate')).toBe('true');

    fireEvent.click(selectAll);

    expect(partial.setSelectedIds).toHaveBeenCalledWith(
      new Set(['task-1', 'other-task', 'task-2']),
    );
  });

  test('clears every card when all are selected', () => {
    const full = createSelection(['task-1', 'task-2', 'other-task']);
    renderCardList({ selection: full.selection });

    fireEvent.click(
      screen.getByRole('checkbox', {
        name: 'Select all Approvals',
      }),
    );

    expect(full.setSelectedIds).toHaveBeenCalledWith(new Set(['other-task']));
  });
});
