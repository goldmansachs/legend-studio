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

import {
  getOrganizationalScopeTypeName,
  getOrganizationalScopeTypeDetails,
  UserRenderer,
  MultiUserRenderer,
  stringifyOrganizationalScope,
  renderOrganizationalScopeConsumer,
  renderPluginOrganizationalScope,
  DataContractViewerState,
  PermitDataAccessRequestState,
  type DataProductDataAccess_LegendApplicationPlugin_Extension,
} from '@finos/legend-extension-dsl-data-product';
import {
  GraphManagerState,
  V1_LiteDataContract,
  V1_LiteDataContractWithUserStatus,
  V1_ResourceType,
  V1_AccessPointGroupReference,
  V1_ContractState,
  V1_RequestState,
  V1_WorkflowTaskStatus,
  type V1_DataRequestWithWorkflow,
  type V1_LiteAccessRequest,
  type V1_OrganizationalScope,
  type V1_PendingTaskRecord,
  V1_deserializeDataRequestsWithWorkflowResponse,
} from '@finos/legend-graph';
import type {
  DataGridCellRendererParams,
  DataGridColumnDefinition,
} from '@finos/legend-lego/data-grid';
import type {
  ContractCreatedByUserDetails,
  EntitlementsDashboardState,
} from '../stores/lakehouse/entitlements/EntitlementsDashboardState.js';
import { formatOrderDate } from '../stores/orders/OrderHelpers.js';
import { InfoHint, InfoHintTouchDisplay } from '@finos/legend-art';
import { observer } from 'mobx-react-lite';
import type { LakehouseEntitlementsStore } from '../stores/lakehouse/entitlements/LakehouseEntitlementsStore.js';
import { useMemo } from 'react';
import { useLegendMarketplaceBaseStore } from '../application/providers/LegendMarketplaceFrameworkProvider.js';
import {
  generateContractPagePath,
  generateLakehouseDataProductPath,
  generatePermitDataAccessRequestPagePath,
} from '../__lib__/LegendMarketplaceNavigation.js';

export const UNKNOWN = 'Unknown';
export const ROW_KIND_CONTRACT = 'contract';
export const ROW_KIND_REQUEST = 'request';

export enum EntitlementsColumnHeader {
  TYPE = 'Type',
  DATE_CREATED = 'Date Created',
  CONSUMER_TYPE = 'Consumer Type',
  TARGET_USERS = 'Target User(s)',
  REQUESTER = 'Requester',
  TARGET_DATA_PRODUCT = 'Target Data Product',
  TARGET_ACCESS_POINT_GROUP = 'Target Access Point Group',
  BUSINESS_JUSTIFICATION = 'Business Justification',
  STATE = 'State',
  ASSIGNEES = 'Assignees',
}

export const CONTRACT_STATE_DISPLAY_LABELS: Record<string, string> = {
  [V1_ContractState.DRAFT]: 'Draft',
  [V1_ContractState.PENDING_DATA_OWNER_APPROVAL]: 'Data Owner Approval',
  [V1_ContractState.OPEN_FOR_PRIVILEGE_MANAGER_APPROVAL]:
    'Privilege Manager Approval',
  [V1_ContractState.COMPLETED]: 'Completed',
  [V1_ContractState.REJECTED]: 'Rejected',
  [V1_ContractState.CLOSED]: 'Closed',
};

export const TERMINAL_DATA_REQUEST_STATES = new Set<string>([
  V1_RequestState.COMPLETED,
  V1_RequestState.REJECTED,
  V1_RequestState.INVALIDATED,
  V1_RequestState.OBSOLETE,
]);

export const ENTITLEMENTS_DEFAULT_COL_DEF: DataGridColumnDefinition<EntitlementsRow> =
  {
    minWidth: 50,
    sortable: true,
    resizable: true,
    flex: 1,
  };

export interface EntitlementsCardField {
  label: string;
  value: React.ReactNode;
}

/**
 * A grid row shown as a phone card; `accessibleDetail` tells cards with the
 * same title and subtitle apart in the names of their controls.
 */
export interface EntitlementsCard {
  id: string;
  title: string;
  subtitle: string;
  accessibleDetail?: string | undefined;
  fields: EntitlementsCardField[];
}

/**
 * The set of selected card ids a list edits; a list without one is read-only.
 */
export interface EntitlementsCardSelection {
  selectedIds: Set<string>;
  setSelectedIds: (ids: Set<string>) => void;
}

export type EntitlementsRow =
  | {
      kind: 'contract';
      data: V1_LiteDataContractWithUserStatus | ContractCreatedByUserDetails;
    }
  | { kind: 'request'; data: V1_DataRequestWithWorkflow };

export const getContractData = (
  row: EntitlementsRow,
): V1_LiteDataContract | undefined => {
  if (row.kind === ROW_KIND_CONTRACT) {
    const lite = row.data.contractResultLite;
    return lite instanceof V1_LiteDataContract ? lite : undefined;
  }
  return undefined;
};

export const getRequestData = (row: EntitlementsRow) =>
  row.kind === ROW_KIND_REQUEST ? row.data.dataRequest : undefined;

export const getEntitlementsRowId = (row: EntitlementsRow): string =>
  row.kind === ROW_KIND_CONTRACT
    ? row.data.contractResultLite.guid
    : row.data.dataRequest.guid;

export const getSelectedRowId = (
  row: EntitlementsRow | undefined,
): string | undefined => (row ? getEntitlementsRowId(row) : undefined);

export const getSelectedContractGuid = (
  row: EntitlementsRow | undefined,
): string | undefined => (row ? getContractData(row)?.guid : undefined);

export const getOpenTaskAssignees = (
  data: V1_DataRequestWithWorkflow,
): string[] => {
  const openTask = data.workflows
    .flatMap((w) => w.tasks)
    .find((t) => t.status === V1_WorkflowTaskStatus.OPEN);
  return openTask?.assignees.toSorted() ?? [];
};

export const getConsumer = (row: EntitlementsRow) =>
  getContractData(row)?.consumer ?? getRequestData(row)?.consumer;

const TargetUserCellRenderer = observer(
  (props: {
    row: EntitlementsRow | undefined;
    entitlementsStore: LakehouseEntitlementsStore;
  }): React.ReactNode => {
    const { row, entitlementsStore } = props;
    if (!row) {
      return <>{UNKNOWN}</>;
    }
    if (row.kind === ROW_KIND_CONTRACT) {
      const dataContract = row.data;
      const userIds =
        dataContract instanceof V1_LiteDataContractWithUserStatus
          ? [dataContract.user]
          : dataContract.sortedMemberIds;
      return (
        <MultiUserRenderer
          userIds={userIds}
          applicationStore={entitlementsStore.applicationStore}
          userSearchService={
            entitlementsStore.marketplaceBaseStore.userSearchService
          }
          disableOnClick={true}
          singleUserClassName="marketplace-lakehouse-entitlements__grid__user-display"
        />
      );
    }
    const consumer = row.data.dataRequest.consumer;
    return (
      <>
        {renderOrganizationalScopeConsumer(
          consumer,
          entitlementsStore.applicationStore.pluginManager.getApplicationPlugins(),
        )}
      </>
    );
  },
);

/**
 * When an access request was created, in milliseconds since the epoch, or 0
 * when unknown, so the oldest sorts first.
 */
export const getAccessRequestCreatedTime = (
  contract: V1_LiteAccessRequest | undefined,
): number => (contract?.createdAt ? new Date(contract.createdAt).getTime() : 0);

export const getAccessRequestDateCreated = (
  contract: V1_LiteAccessRequest | undefined,
): string => formatOrderDate(contract?.createdAt) ?? UNKNOWN;

export const getAccessRequestConsumerType = (
  contract: V1_LiteAccessRequest | undefined,
  plugins: DataProductDataAccess_LegendApplicationPlugin_Extension[],
): string =>
  contract
    ? getOrganizationalScopeTypeName(contract.consumer, plugins)
    : UNKNOWN;

export const getAccessRequestRequester = (
  contract: V1_LiteAccessRequest | undefined,
): string => contract?.createdBy ?? UNKNOWN;

export const getAccessRequestDataProduct = (
  contract: V1_LiteAccessRequest | undefined,
): string => contract?.resourceId ?? UNKNOWN;

/**
 * The access point group an access request targets, followed by the resource
 * type when the request targets another kind of resource.
 */
export const getAccessRequestAccessPointGroup = (
  contract: V1_LiteAccessRequest | undefined,
): string => {
  const accessPointGroup =
    contract?.resourceType === V1_ResourceType.ACCESS_POINT_GROUP
      ? contract.accessPointGroup
      : `${contract?.accessPointGroup ?? 'Unknown'} (${contract?.resourceType ?? 'Unknown Type'})`;
  return accessPointGroup ?? 'Unknown';
};

export const getAccessRequestBusinessJustification = (
  contract: V1_LiteAccessRequest | undefined,
): string => contract?.description ?? UNKNOWN;

/**
 * A pending task's own target user, else its contract's stringified consumer
 * scope: each task of a bulk contract pertains to a single candidate.
 */
const getPendingTaskTargetUserId = (
  task: V1_PendingTaskRecord | undefined,
  contract: V1_LiteAccessRequest | undefined,
  plugins: DataProductDataAccess_LegendApplicationPlugin_Extension[],
): string | undefined => {
  if (task?.consumer) {
    return task.consumer;
  }
  return contract
    ? stringifyOrganizationalScope(contract.consumer, plugins)
    : undefined;
};

export const getPendingTaskTargetUser = (
  task: V1_PendingTaskRecord | undefined,
  contract: V1_LiteAccessRequest | undefined,
  plugins: DataProductDataAccess_LegendApplicationPlugin_Extension[],
): string => getPendingTaskTargetUserId(task, contract, plugins) ?? UNKNOWN;

/**
 * A pending task's target user, shared by the approvals grid and its cards; a
 * consumer scope that a plugin renders, such as an org node, is not a user id.
 */
export const PendingTaskTargetUserRenderer = (props: {
  task: V1_PendingTaskRecord | undefined;
  contract: V1_LiteAccessRequest | undefined;
  dashboardState: EntitlementsDashboardState;
}): React.ReactNode => {
  const { task, contract, dashboardState } = props;
  const { applicationStore, marketplaceBaseStore } =
    dashboardState.lakehouseEntitlementsStore;
  const plugins = applicationStore.pluginManager.getApplicationPlugins();
  const pluginRenderedScope = contract
    ? renderPluginOrganizationalScope(contract.consumer, plugins)
    : undefined;
  if (pluginRenderedScope !== undefined) {
    return <>{pluginRenderedScope}</>;
  }
  const userId = getPendingTaskTargetUserId(task, contract, plugins);
  return userId ? (
    <UserRenderer
      userId={userId}
      applicationStore={applicationStore}
      userSearchService={marketplaceBaseStore.userSearchService}
      options={{
        disableOnClick: true,
        className: 'marketplace-lakehouse-entitlements__grid__user-display',
      }}
    />
  ) : (
    <>{UNKNOWN}</>
  );
};

/**
 * A consumer's scope type, with its details behind an info hint whose coarse
 * pointer display `touchDisplay` sets; shared by the grids and their cards.
 */
export const ConsumerTypeRenderer = (props: {
  consumer: V1_OrganizationalScope | undefined;
  plugins: DataProductDataAccess_LegendApplicationPlugin_Extension[];
  touchDisplay: InfoHintTouchDisplay;
}): React.ReactNode => {
  const { consumer, plugins, touchDisplay } = props;
  const typeDetails = consumer
    ? getOrganizationalScopeTypeDetails(consumer, plugins)
    : undefined;
  return (
    <>
      {consumer ? getOrganizationalScopeTypeName(consumer, plugins) : UNKNOWN}
      {typeDetails !== undefined && (
        <InfoHint
          className="marketplace-lakehouse-entitlements__grid__consumer-type__tooltip__icon"
          details={typeDetails}
          label="Consumer type details"
          touchDisplay={touchDisplay}
        />
      )}
    </>
  );
};

const getEntitlementsRowType = (row: EntitlementsRow | undefined): string =>
  row?.kind === ROW_KIND_CONTRACT ? 'Data Contract' : 'Data Request';

/**
 * When a row was created: its contract's creation time, or its data request's
 * first task creation time as an ISO string.
 */
const getEntitlementsRowCreatedOn = (
  row: EntitlementsRow | undefined,
): string | undefined => {
  if (!row) {
    return undefined;
  }
  const contract = getContractData(row);
  if (contract) {
    return contract.createdAt;
  }
  if (row.kind !== ROW_KIND_REQUEST) {
    return undefined;
  }
  const createdOn = row.data.workflows[0]?.tasks[0]?.createdOn;
  if (!createdOn) {
    return undefined;
  }
  return createdOn instanceof Date
    ? createdOn.toISOString()
    : String(createdOn);
};

const getEntitlementsRowDateCreated = (
  row: EntitlementsRow | undefined,
): string => formatOrderDate(getEntitlementsRowCreatedOn(row)) ?? UNKNOWN;

const getEntitlementsRowDataProduct = (
  row: EntitlementsRow | undefined,
): string => {
  if (!row) {
    return UNKNOWN;
  }
  const contract = getContractData(row);
  if (contract) {
    return getAccessRequestDataProduct(contract);
  }
  const resource = getRequestData(row)?.resource;
  return resource instanceof V1_AccessPointGroupReference
    ? resource.dataProduct.name
    : UNKNOWN;
};

const getEntitlementsRowAccessPointGroup = (
  row: EntitlementsRow | undefined,
): string => {
  if (!row) {
    return UNKNOWN;
  }
  const contract = getContractData(row);
  if (contract) {
    return getAccessRequestAccessPointGroup(contract);
  }
  const resource = getRequestData(row)?.resource;
  return resource instanceof V1_AccessPointGroupReference
    ? resource.accessPointGroup
    : UNKNOWN;
};

const getEntitlementsRowBusinessJustification = (
  row: EntitlementsRow | undefined,
): string => {
  if (!row) {
    return UNKNOWN;
  }
  return (
    getContractData(row)?.description ??
    getRequestData(row)?.businessJustification ??
    UNKNOWN
  );
};

const getEntitlementsRowCreatedTime = (
  row: EntitlementsRow | undefined,
): number => {
  const createdOn = getEntitlementsRowCreatedOn(row);
  return createdOn ? new Date(createdOn).getTime() : 0;
};

const getEntitlementsRowConsumerType = (
  row: EntitlementsRow | undefined,
  plugins: DataProductDataAccess_LegendApplicationPlugin_Extension[],
): string => {
  const consumer = row ? getConsumer(row) : undefined;
  return consumer ? getOrganizationalScopeTypeName(consumer, plugins) : UNKNOWN;
};

const getContractRowUserIds = (
  data: V1_LiteDataContractWithUserStatus | ContractCreatedByUserDetails,
): string[] =>
  data instanceof V1_LiteDataContractWithUserStatus
    ? [data.user]
    : data.sortedMemberIds;

const getEntitlementsRowTargetUsers = (
  row: EntitlementsRow | undefined,
  plugins: DataProductDataAccess_LegendApplicationPlugin_Extension[],
): string => {
  if (!row) {
    return UNKNOWN;
  }
  if (row.kind === ROW_KIND_CONTRACT) {
    const userIds = getContractRowUserIds(row.data);
    return userIds.length > 0 ? userIds.join(', ') : UNKNOWN;
  }
  return stringifyOrganizationalScope(row.data.dataRequest.consumer, plugins);
};

/**
 * A row's target users as its card names them: a contract for several users
 * reads as the user count its multi-user link shows, not every user id.
 */
const getEntitlementsRowTargetUsersSummary = (
  row: EntitlementsRow,
  plugins: DataProductDataAccess_LegendApplicationPlugin_Extension[],
): string => {
  const userCount =
    row.kind === ROW_KIND_CONTRACT ? getContractRowUserIds(row.data).length : 0;
  return userCount > 1
    ? `${userCount} Users`
    : getEntitlementsRowTargetUsers(row, plugins);
};

const getEntitlementsRowRequester = (
  row: EntitlementsRow | undefined,
): string | undefined =>
  row
    ? (getContractData(row)?.createdBy ?? getRequestData(row)?.createdBy)
    : undefined;

export const RequesterRenderer = (props: {
  userId: string | undefined;
  dashboardState: EntitlementsDashboardState;
}): React.ReactNode => {
  const { userId, dashboardState } = props;
  return userId ? (
    <UserRenderer
      userId={userId}
      applicationStore={
        dashboardState.lakehouseEntitlementsStore.applicationStore
      }
      userSearchService={
        dashboardState.lakehouseEntitlementsStore.marketplaceBaseStore
          .userSearchService
      }
      options={{
        disableOnClick: true,
        className: 'marketplace-lakehouse-entitlements__grid__user-display',
      }}
    />
  ) : (
    <>{UNKNOWN}</>
  );
};

/**
 * The phone cards of contract and data request rows, newest first as the grid
 * sorts them, with each dashboard's fields before the business justification.
 */
export const getEntitlementsRowCards = (
  rows: EntitlementsRow[],
  dashboardState: EntitlementsDashboardState,
  getFields: (row: EntitlementsRow) => EntitlementsCardField[],
): EntitlementsCard[] => {
  const plugins =
    dashboardState.lakehouseEntitlementsStore.applicationStore.pluginManager.getApplicationPlugins();
  return rows
    .toSorted(
      (rowA, rowB) =>
        getEntitlementsRowCreatedTime(rowB) -
        getEntitlementsRowCreatedTime(rowA),
    )
    .map((row) => ({
      id: getEntitlementsRowId(row),
      title: getEntitlementsRowDataProduct(row),
      subtitle: getEntitlementsRowAccessPointGroup(row),
      accessibleDetail: getEntitlementsRowTargetUsersSummary(row, plugins),
      fields: [
        {
          label: EntitlementsColumnHeader.TYPE,
          value: getEntitlementsRowType(row),
        },
        {
          label: EntitlementsColumnHeader.DATE_CREATED,
          value: getEntitlementsRowDateCreated(row),
        },
        {
          label: EntitlementsColumnHeader.CONSUMER_TYPE,
          value: (
            <ConsumerTypeRenderer
              consumer={getConsumer(row)}
              plugins={plugins}
              touchDisplay={InfoHintTouchDisplay.TOGGLE}
            />
          ),
        },
        {
          label: EntitlementsColumnHeader.TARGET_USERS,
          value: (
            <TargetUserCellRenderer
              row={row}
              entitlementsStore={dashboardState.lakehouseEntitlementsStore}
            />
          ),
        },
        {
          label: EntitlementsColumnHeader.REQUESTER,
          value: (
            <RequesterRenderer
              userId={getEntitlementsRowRequester(row)}
              dashboardState={dashboardState}
            />
          ),
        },
        ...getFields(row),
        {
          label: EntitlementsColumnHeader.BUSINESS_JUSTIFICATION,
          value: getEntitlementsRowBusinessJustification(row),
        },
      ],
    }));
};

export const getCommonEntitlementsColDefs = (
  dashboardState: EntitlementsDashboardState,
): DataGridColumnDefinition<EntitlementsRow>[] => [
  {
    headerName: EntitlementsColumnHeader.TYPE,
    colId: 'type',
    valueGetter: (params) => getEntitlementsRowType(params.data),
  },
  {
    headerName: EntitlementsColumnHeader.DATE_CREATED,
    colId: 'dateCreated',
    sort: 'desc',
    comparator: (_, __, val1, val2) =>
      getEntitlementsRowCreatedTime(val1.data) -
      getEntitlementsRowCreatedTime(val2.data),
    valueGetter: (params) => getEntitlementsRowDateCreated(params.data),
  },
  {
    colId: 'consumerType',
    headerName: EntitlementsColumnHeader.CONSUMER_TYPE,
    valueGetter: (params) =>
      getEntitlementsRowConsumerType(
        params.data,
        dashboardState.lakehouseEntitlementsStore.applicationStore.pluginManager.getApplicationPlugins(),
      ),
    cellRenderer: (params: DataGridCellRendererParams<EntitlementsRow>) => (
      <ConsumerTypeRenderer
        consumer={params.data ? getConsumer(params.data) : undefined}
        plugins={dashboardState.lakehouseEntitlementsStore.applicationStore.pluginManager.getApplicationPlugins()}
        touchDisplay={InfoHintTouchDisplay.NONE}
      />
    ),
  },
  {
    headerName: EntitlementsColumnHeader.TARGET_USERS,
    colId: 'targetUser',
    valueGetter: (params) =>
      getEntitlementsRowTargetUsers(
        params.data,
        dashboardState.lakehouseEntitlementsStore.applicationStore.pluginManager.getApplicationPlugins(),
      ),
    cellRenderer: (params: DataGridCellRendererParams<EntitlementsRow>) => (
      <TargetUserCellRenderer
        row={params.data}
        entitlementsStore={dashboardState.lakehouseEntitlementsStore}
      />
    ),
  },
  {
    headerName: EntitlementsColumnHeader.REQUESTER,
    colId: 'requester',
    valueGetter: (params) =>
      getEntitlementsRowRequester(params.data) ?? UNKNOWN,
    cellRenderer: (params: DataGridCellRendererParams<EntitlementsRow>) => (
      <RequesterRenderer
        userId={getEntitlementsRowRequester(params.data)}
        dashboardState={dashboardState}
      />
    ),
  },
  {
    headerName: EntitlementsColumnHeader.TARGET_DATA_PRODUCT,
    valueGetter: (params) => getEntitlementsRowDataProduct(params.data),
  },
  {
    headerName: EntitlementsColumnHeader.TARGET_ACCESS_POINT_GROUP,
    valueGetter: (params) => getEntitlementsRowAccessPointGroup(params.data),
  },
  {
    headerName: EntitlementsColumnHeader.BUSINESS_JUSTIFICATION,
    valueGetter: (params) =>
      getEntitlementsRowBusinessJustification(params.data),
  },
];

export const useSelectedViewerState = (
  selectedRow: EntitlementsRow | undefined,
  selectedRowId: string | undefined,
) => {
  const marketplaceBaseStore = useLegendMarketplaceBaseStore();
  return useMemo(() => {
    if (!selectedRow) {
      return undefined;
    }
    if (selectedRow.kind === ROW_KIND_CONTRACT) {
      const contract = selectedRow.data.contractResultLite;
      if (!(contract instanceof V1_LiteDataContract)) {
        return undefined;
      }
      return new DataContractViewerState(
        contract,
        (contractId: string, taskId: string) =>
          marketplaceBaseStore.applicationStore.navigationService.navigator.generateAddress(
            generateContractPagePath(contractId, taskId),
          ),
        undefined,
        marketplaceBaseStore.applicationStore,
        marketplaceBaseStore.lakehouseContractServerClient,
        new GraphManagerState(
          marketplaceBaseStore.applicationStore.pluginManager,
          marketplaceBaseStore.applicationStore.logService,
        ),
        marketplaceBaseStore.userSearchService,
      );
    }
    const guid = selectedRow.data.dataRequest.guid;
    const authClient = marketplaceBaseStore.lakehouseContractServerClient;
    const pluginManager = marketplaceBaseStore.applicationStore.pluginManager;
    return new PermitDataAccessRequestState(
      guid,
      marketplaceBaseStore.applicationStore,
      marketplaceBaseStore.permitWorkflowServerClient,
      marketplaceBaseStore.userSearchService,
      {
        authServerClient: authClient,
        initialData: selectedRow.data,
        fetchFresh: async (token) => {
          const raw = await authClient.getDataAccessRequestWithWorkflow(
            guid,
            token,
          );
          return V1_deserializeDataRequestsWithWorkflowResponse(
            raw,
            pluginManager.getPureProtocolProcessorPlugins(),
          )[0];
        },
        getTaskPageUrl: (id) =>
          marketplaceBaseStore.applicationStore.navigationService.navigator.generateAddress(
            generatePermitDataAccessRequestPagePath(id),
          ),
      },
    );
    // Re-create only when the selected row changes (different guid)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedRowId]);
};

export const useGetDataProductUrl = (): ((
  dataProductId: string,
  deploymentId: number,
) => string) => {
  const marketplaceBaseStore = useLegendMarketplaceBaseStore();
  return (dataProductId: string, deploymentId: number) =>
    marketplaceBaseStore.applicationStore.navigationService.navigator.generateAddress(
      generateLakehouseDataProductPath(dataProductId, deploymentId),
    );
};
