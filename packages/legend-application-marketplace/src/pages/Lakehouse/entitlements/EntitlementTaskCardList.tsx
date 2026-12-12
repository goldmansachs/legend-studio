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

import type {
  V1_LiteAccessRequest,
  V1_PendingTaskRecord,
} from '@finos/legend-graph';
import { InfoHint } from '@finos/legend-art';
import {
  UserRenderer,
  getOrganizationalScopeTypeDetails,
} from '@finos/legend-extension-dsl-data-product';
import { observer } from 'mobx-react-lite';
import type { EntitlementsDashboardState } from '../../../stores/lakehouse/entitlements/EntitlementsDashboardState.js';
import {
  type EntitlementsCard,
  EntitlementsColumnHeader,
  PendingTaskTargetUserRenderer,
  UNKNOWN,
  getAccessRequestAccessPointGroup,
  getAccessRequestBusinessJustification,
  getAccessRequestConsumerType,
  getAccessRequestCreatedTime,
  getAccessRequestDataProduct,
  getAccessRequestDateCreated,
  getAccessRequestRequester,
  getPendingTaskTargetUser,
} from '../../../utils/EntitlementsUtils.js';
import { EntitlementsCardList } from './EntitlementsCardList.js';

/**
 * Whether every word of the search text is in one of the values, as the grid
 * quick filter matches a row.
 */
const matchesSearchText = (values: string[], searchText: string): boolean => {
  const text = values.join('\n').toLowerCase();
  return searchText
    .toLowerCase()
    .split(/\s+/u)
    .every((word) => text.includes(word));
};

/**
 * Renders pending approval tasks as selectable cards on phones, newest first and
 * filtered by the dashboard search; the selection is the one the bulk actions use.
 */
export const EntitlementTaskCardList = observer(
  (props: {
    label: string;
    tasks: V1_PendingTaskRecord[];
    dashboardState: EntitlementsDashboardState;
    searchText: string;
    loading: boolean;
    emptyMessage: string;
    onOpen: (task: V1_PendingTaskRecord) => void;
  }): React.ReactNode => {
    const {
      label,
      tasks,
      dashboardState,
      searchText,
      loading,
      emptyMessage,
      onOpen,
    } = props;
    const { applicationStore, marketplaceBaseStore } =
      dashboardState.lakehouseEntitlementsStore;
    const plugins = applicationStore.pluginManager.getApplicationPlugins();
    const getContract = (
      task: V1_PendingTaskRecord,
    ): V1_LiteAccessRequest | undefined =>
      dashboardState.pendingTaskContractMap.get(task.accessRequestId);

    const cards = tasks
      .toSorted(
        (taskA, taskB) =>
          getAccessRequestCreatedTime(getContract(taskB)) -
          getAccessRequestCreatedTime(getContract(taskA)),
      )
      .flatMap((task): EntitlementsCard[] => {
        const contract = getContract(task);
        const dataProduct = getAccessRequestDataProduct(contract);
        const accessPointGroup = getAccessRequestAccessPointGroup(contract);
        const targetUser = getPendingTaskTargetUser(task, contract, plugins);
        const requester = contract?.createdBy;
        const dateCreated = getAccessRequestDateCreated(contract);
        const businessJustification =
          getAccessRequestBusinessJustification(contract);
        const consumerType = getAccessRequestConsumerType(contract, plugins);
        const consumerTypeDetails = contract
          ? getOrganizationalScopeTypeDetails(contract.consumer, plugins)
          : undefined;
        if (
          !matchesSearchText(
            [
              dateCreated,
              consumerType,
              targetUser,
              getAccessRequestRequester(contract),
              dataProduct,
              accessPointGroup,
              businessJustification,
            ],
            searchText,
          )
        ) {
          return [];
        }
        return [
          {
            id: task.taskId,
            title: dataProduct,
            subtitle: accessPointGroup,
            accessibleDetail: targetUser,
            fields: [
              {
                label: 'Target User',
                value: (
                  <PendingTaskTargetUserRenderer
                    task={task}
                    contract={contract}
                    dashboardState={dashboardState}
                  />
                ),
              },
              {
                label: EntitlementsColumnHeader.REQUESTER,
                value: requester ? (
                  <UserRenderer
                    userId={requester}
                    applicationStore={applicationStore}
                    userSearchService={marketplaceBaseStore.userSearchService}
                    options={{ disableOnClick: true }}
                  />
                ) : (
                  UNKNOWN
                ),
              },
              {
                label: EntitlementsColumnHeader.CONSUMER_TYPE,
                value: (
                  <>
                    {consumerType}
                    {consumerTypeDetails !== undefined && (
                      <InfoHint
                        className="marketplace-lakehouse-entitlements__grid__consumer-type__tooltip__icon"
                        details={consumerTypeDetails}
                        label="Consumer type details"
                      />
                    )}
                  </>
                ),
              },
              {
                label: EntitlementsColumnHeader.DATE_CREATED,
                value: dateCreated,
              },
              {
                label: EntitlementsColumnHeader.BUSINESS_JUSTIFICATION,
                value: businessJustification,
              },
            ],
          },
        ];
      });

    const onOpenCard = (id: string): void => {
      const task = tasks.find((candidate) => candidate.taskId === id);
      if (task) {
        onOpen(task);
      }
    };

    return (
      <EntitlementsCardList
        label={label}
        cards={cards}
        loading={loading}
        loadingMessage="Loading contracts"
        emptyMessage={
          tasks.length > 0 ? 'No approvals match your search' : emptyMessage
        }
        onOpen={onOpenCard}
        selection={{
          selectedIds: dashboardState.selectedTaskIds,
          setSelectedIds: (ids) => dashboardState.setSelectedTaskIds(ids),
        }}
      />
    );
  },
);
