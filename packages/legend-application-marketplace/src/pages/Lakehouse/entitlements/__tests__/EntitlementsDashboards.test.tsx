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

import { afterEach, describe, test, expect, jest } from '@jest/globals';
import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { type PlainObject, guaranteeNonNullable } from '@finos/legend-shared';
import {
  setPointer,
  setViewportWidth,
} from '@finos/legend-dev-utils/jest/mockMatchMedia';
import {
  TEST__provideMockLegendMarketplaceBaseStore,
  TEST__setUpMarketplaceLakehouse,
} from '../../../../components/__test-utils__/LegendMarketplaceStoreTestUtils.js';
import { createSpy } from '@finos/legend-shared/test';
import {
  PROD_DEPLOYMENT_ID,
  createMockRawContractForUserResponse,
  createMockRawDataContractResponse,
  createMockDataProductDetailsResponse,
  taskContractDescriptions,
  mockPendingTasksRawResponse,
  mockContractsForUserRawResponse,
} from './TEST_DATA_EntitlementsDashboards.js';
import { LEGEND_MARKETPLACE_APP_EVENT } from '../../../../__lib__/LegendMarketplaceAppEvent.js';
import { LegendMarketplaceApplicationPlugin } from '../../../../application/LegendMarketplaceApplicationPlugin.js';
import {
  type ContractConsumerTypeRendererConfig,
  DataAccessRequestType,
} from '@finos/legend-extension-dsl-data-product';

jest.mock('react-oidc-context', () => {
  const { MOCK__reactOIDCContext } = jest.requireActual<{
    MOCK__reactOIDCContext: unknown;
  }>('@finos/legend-shared/test');
  return MOCK__reactOIDCContext;
});

jest.mock('swiper/react', () => ({
  Swiper: () => <div></div>,
  SwiperSlide: () => <div></div>,
}));

jest.mock('swiper/modules', () => ({
  Navigation: () => <div></div>,
  Pagination: () => <div></div>,
  Autoplay: () => <div></div>,
}));

const TEST_SCOPE_DETAILS = 'Test scope details';

class TestScopeDetailsPlugin extends LegendMarketplaceApplicationPlugin {
  constructor() {
    super('TestScopeDetailsPlugin', '0.0.0');
  }

  override getContractConsumerTypeRendererConfigs(): ContractConsumerTypeRendererConfig[] {
    return [
      {
        type: 'test-scope',
        createContractRenderer: () => ({
          component: null,
          requestType: DataAccessRequestType.CONTRACT,
        }),
        organizationalScopeTypeDetailsRenderer: () => TEST_SCOPE_DETAILS,
      },
    ];
  }
}

const setupEntitlementsRenderTest = async (
  dataProductEnv: string,
  selectedTab: string,
  enableResponsiveLayout?: boolean,
  options?: {
    extraPlugins?: LegendMarketplaceApplicationPlugin[];
    contractsCreatedByUser?: PlainObject[];
  },
) => {
  const mockedStore = await TEST__provideMockLegendMarketplaceBaseStore({
    dataProductEnv,
    enableResponsiveLayout,
    extraPlugins: options?.extraPlugins ?? [],
  });

  createSpy(
    mockedStore.lakehouseContractServerClient,
    'getPendingTasks',
  ).mockResolvedValue(mockPendingTasksRawResponse);

  createSpy(
    mockedStore.lakehouseContractServerClient,
    'getDataContract',
  ).mockImplementation(async (contractId: string) => {
    const info = taskContractDescriptions[contractId];
    return createMockRawDataContractResponse(
      contractId,
      info?.description ?? 'Unknown',
      info?.deploymentId ?? PROD_DEPLOYMENT_ID,
    );
  });

  createSpy(
    mockedStore.lakehouseContractServerClient,
    'getContractsForUser',
  ).mockResolvedValue(mockContractsForUserRawResponse);

  createSpy(
    mockedStore.lakehouseContractServerClient,
    'getContractsCreatedByUser',
  ).mockResolvedValue(options?.contractsCreatedByUser ?? []);

  createSpy(
    mockedStore.lakehouseContractServerClient,
    'getDataProductsByIdsAndDIDs',
  ).mockImplementation(
    async (dataProductRefs: { id: string; deploymentId: number }[]) => ({
      dataProducts: dataProductRefs.flatMap(
        (ref) =>
          createMockDataProductDetailsResponse(ref.deploymentId).dataProducts,
      ),
    }),
  );

  await TEST__setUpMarketplaceLakehouse(
    mockedStore,
    `/lakehouse/entitlements?selectedTab=${selectedTab}`,
  );

  return mockedStore;
};

describe('LakehouseEntitlements - Environment Filtering', () => {
  describe('EntitlementsPendingTasksDashboard', () => {
    test('prod user sees only prod privilege manager and data owner tasks', async () => {
      await setupEntitlementsRenderTest('prod', 'pendingTasks');

      await screen.findByText('Privilege Manager Approvals');
      screen.getByText('Data Owner Approvals');

      await waitFor(() => {
        screen.getByText('Prod PM task 1');
        screen.getByText('Prod PM task 2');
        screen.getByText('Prod DO task 1');
        screen.getByText('Prod DO task 2');
      });

      expect(screen.queryByText('ProdPar PM task 1')).toBeNull();
      expect(screen.queryByText('ProdPar PM task 2')).toBeNull();
      expect(screen.queryByText('ProdPar DO task 1')).toBeNull();
      expect(screen.queryByText('ProdPar DO task 2')).toBeNull();
    });

    test('prod-par user sees only prod-par privilege manager and data owner tasks', async () => {
      await setupEntitlementsRenderTest('prod-par', 'pendingTasks');

      await screen.findByText('Privilege Manager Approvals');
      screen.getByText('Data Owner Approvals');

      await waitFor(() => {
        screen.getByText('ProdPar PM task 1');
        screen.getByText('ProdPar PM task 2');
        screen.getByText('ProdPar DO task 1');
        screen.getByText('ProdPar DO task 2');
      });

      expect(screen.queryByText('Prod PM task 1')).toBeNull();
      expect(screen.queryByText('Prod PM task 2')).toBeNull();
      expect(screen.queryByText('Prod DO task 1')).toBeNull();
      expect(screen.queryByText('Prod DO task 2')).toBeNull();
    });

    test('search box narrows visible tasks across all grids', async () => {
      await setupEntitlementsRenderTest('prod', 'pendingTasks');

      await waitFor(() => {
        screen.getByText('Prod PM task 1');
        screen.getByText('Prod PM task 2');
        screen.getByText('Prod DO task 1');
        screen.getByText('Prod DO task 2');
      });

      const searchInput = screen.getByPlaceholderText(
        'Search all approvals...',
      );
      fireEvent.change(searchInput, { target: { value: 'Prod PM task 1' } });

      await waitFor(() => {
        screen.getByText('Prod PM task 1');
        expect(screen.queryByText('Prod PM task 2')).toBeNull();
        expect(screen.queryByText('Prod DO task 1')).toBeNull();
        expect(screen.queryByText('Prod DO task 2')).toBeNull();
      });
    });

    test('select-all only selects tasks visible after filtering, not hidden ones', async () => {
      await setupEntitlementsRenderTest('prod', 'pendingTasks');

      await waitFor(() => {
        screen.getByText('Prod PM task 1');
        screen.getByText('Prod PM task 2');
      });

      const searchInput = screen.getByPlaceholderText(
        'Search all approvals...',
      );
      fireEvent.change(searchInput, { target: { value: 'Prod PM task 1' } });

      await waitFor(() => {
        screen.getByText('Prod PM task 1');
        expect(screen.queryByText('Prod PM task 2')).toBeNull();
      });

      const pmContainer = screen
        .getByText('Privilege Manager Approvals')
        .closest(
          '.marketplace-lakehouse-entitlements__pending-tasks__grid-container',
        );
      const headerCheckbox = within(pmContainer as HTMLElement).getAllByRole(
        'checkbox',
      )[0];

      fireEvent.click(headerCheckbox as HTMLElement);

      // Only the single visible (filtered-in) task should be selected, even
      // though a second Privilege Manager task exists but is hidden by the
      // active search filter.
      await screen.findByRole('button', { name: 'Approve 1 tasks' });
    });
  });

  describe('EntitlementsPendingTasksDashboard - request viewer', () => {
    test('opens the request viewer when a task row is clicked', async () => {
      const mockedStore = await setupEntitlementsRenderTest(
        'prod',
        'pendingTasks',
      );
      createSpy(
        mockedStore.lakehouseContractServerClient,
        'getContractTasks',
      ).mockResolvedValue({ tasks: [] });

      fireEvent.click(await screen.findByText('Prod PM task 1'));

      const viewer = await screen.findByRole('dialog');
      await within(viewer).findByText(/Data Access Request/);
    });
  });

  describe('EntitlementsPendingContractsDashboard', () => {
    test('prod user sees only prod pending contracts', async () => {
      await setupEntitlementsRenderTest('prod', 'pendingContracts');

      await waitFor(() => {
        screen.getByText('Prod pending contract 1');
        screen.getByText('Prod pending contract 2');
      });

      expect(screen.queryByText('ProdPar pending contract 1')).toBeNull();
      expect(screen.queryByText('ProdPar pending contract 2')).toBeNull();
    });

    test('prod-par user sees only prod-par pending contracts', async () => {
      await setupEntitlementsRenderTest('prod-par', 'pendingContracts');

      await waitFor(() => {
        screen.getByText('ProdPar pending contract 1');
        screen.getByText('ProdPar pending contract 2');
      });

      expect(screen.queryByText('Prod pending contract 1')).toBeNull();
      expect(screen.queryByText('Prod pending contract 2')).toBeNull();
    });
  });

  describe('EntitlementsClosedContractsDashboard', () => {
    test('prod user sees only prod closed contracts', async () => {
      await setupEntitlementsRenderTest('prod', 'closedContracts');

      await waitFor(() => {
        screen.getByText('Prod closed contract 1');
        screen.getByText('Prod closed contract 2');
      });

      expect(screen.queryByText('ProdPar closed contract 1')).toBeNull();
      expect(screen.queryByText('ProdPar closed contract 2')).toBeNull();
    });

    test('prod-par user sees only prod-par closed contracts', async () => {
      await setupEntitlementsRenderTest('prod-par', 'closedContracts');

      await waitFor(() => {
        screen.getByText('ProdPar closed contract 1');
        screen.getByText('ProdPar closed contract 2');
      });

      expect(screen.queryByText('Prod closed contract 1')).toBeNull();
      expect(screen.queryByText('Prod closed contract 2')).toBeNull();
    });
  });
});

describe('LakehouseEntitlements - Telemetry', () => {
  test('logs a tab click when switching to the My Pending Requests tab', async () => {
    const mockedStore = await setupEntitlementsRenderTest(
      'prod',
      'pendingTasks',
    );

    const logEventSpy = createSpy(
      mockedStore.applicationStore.telemetryService,
      'logEvent',
    ).mockReturnValue(undefined);

    const pendingRequestsTab = await screen.findByRole('tab', {
      name: 'MY PENDING REQUESTS',
    });
    fireEvent.click(pendingRequestsTab);

    await waitFor(() => {
      expect(logEventSpy).toHaveBeenCalledWith(
        LEGEND_MARKETPLACE_APP_EVENT.CLICK_ENTITLEMENTS_TAB,
        expect.objectContaining({ tabTitle: 'My Pending Requests' }),
      );
    });
  });

  test('logs toggling "show my requests for others" on the pending requests dashboard', async () => {
    const mockedStore = await setupEntitlementsRenderTest(
      'prod',
      'pendingContracts',
    );

    await waitFor(() => {
      screen.getByText('Prod pending contract 1');
    });

    const logEventSpy = createSpy(
      mockedStore.applicationStore.telemetryService,
      'logEvent',
    ).mockReturnValue(undefined);

    const toggle = await screen.findByRole('switch', {
      name: 'Show my requests for others',
    });
    fireEvent.click(toggle);

    await waitFor(() => {
      expect(logEventSpy).toHaveBeenCalledWith(
        LEGEND_MARKETPLACE_APP_EVENT.TOGGLE_SHOW_REQUESTS_FOR_OTHERS,
        expect.objectContaining({
          toggleAction: 'enabled',
          dashboard: 'Pending Requests',
        }),
      );
    });
  });

  test('logs toggling "show my requests for others" on the closed requests dashboard', async () => {
    const mockedStore = await setupEntitlementsRenderTest(
      'prod',
      'closedContracts',
    );

    await waitFor(() => {
      screen.getByText('Prod closed contract 1');
    });

    const logEventSpy = createSpy(
      mockedStore.applicationStore.telemetryService,
      'logEvent',
    ).mockReturnValue(undefined);

    const toggle = await screen.findByRole('switch', {
      name: 'Show my requests for others',
    });
    fireEvent.click(toggle);

    await waitFor(() => {
      expect(logEventSpy).toHaveBeenCalledWith(
        LEGEND_MARKETPLACE_APP_EVENT.TOGGLE_SHOW_REQUESTS_FOR_OTHERS,
        expect.objectContaining({
          toggleAction: 'enabled',
          dashboard: 'Closed Requests',
        }),
      );
    });
  });
});

describe('LakehouseEntitlements - phone layout', () => {
  const PHONE_WIDTH = 375;
  const DEFAULT_WIDTH = 1024;

  const setupPhoneRenderTest = (
    enableResponsiveLayout = true,
    selectedTab = 'pendingTasks',
  ) => {
    setViewportWidth(PHONE_WIDTH);
    return setupEntitlementsRenderTest(
      'prod',
      selectedTab,
      enableResponsiveLayout,
    );
  };

  const findCard = async (
    listName: string,
    text: string,
  ): Promise<HTMLElement> => {
    const list = await screen.findByRole('list', { name: listName });
    return guaranteeNonNullable(
      (await within(list).findByText(text)).closest('li'),
      `Card '${text}' not found in '${listName}'`,
    );
  };

  afterEach(() => {
    act(() => {
      setViewportWidth(DEFAULT_WIDTH);
      setPointer('fine');
    });
  });

  test('scrolls the tabs horizontally', async () => {
    await setupPhoneRenderTest();

    expect(
      (await screen.findByRole('tablist')).closest('.MuiTabs-scrollableX'),
    ).not.toBeNull();
  });

  test('keeps the tabs fixed while the responsive layout is off', async () => {
    await setupPhoneRenderTest(false);

    expect(
      (await screen.findByRole('tablist')).closest('.MuiTabs-scrollableX'),
    ).toBeNull();
  });
  test('renders approvals as cards instead of grids', async () => {
    await setupPhoneRenderTest();

    const privilegeManagerList = await screen.findByRole('list', {
      name: 'Privilege Manager Approvals',
    });
    await waitFor(() => {
      expect(
        within(privilegeManagerList).getAllByRole('listitem'),
      ).toHaveLength(2);
    });
    within(privilegeManagerList).getByText('Prod PM task 1');
    within(privilegeManagerList).getByText('Prod PM task 2');
    within(
      screen.getByRole('list', { name: 'Data Owner Approvals' }),
    ).getByText('Prod DO task 1');
    expect(screen.queryByText('ProdPar PM task 1')).toBeNull();
    expect(document.querySelector('.ag-root')).toBeNull();
  });

  test('lists the newest approvals first, as the grid sorts them', async () => {
    await setupPhoneRenderTest();
    await findCard('Privilege Manager Approvals', 'Prod PM task 1');

    const cards = within(
      screen.getByRole('list', { name: 'Privilege Manager Approvals' }),
    ).getAllByRole('listitem');
    expect(
      cards.map(
        (card) => within(card).queryByText(/Prod PM task/u)?.textContent,
      ),
    ).toEqual(['Prod PM task 2', 'Prod PM task 1']);
  });

  test('names each approval checkbox after its target user', async () => {
    await setupPhoneRenderTest();
    await findCard('Privilege Manager Approvals', 'Prod PM task 1');

    screen.getByRole('checkbox', {
      name: 'Select TestDataProduct, TestAPG, user1',
    });
    screen.getByRole('checkbox', {
      name: 'Select TestDataProduct, TestAPG, user2',
    });
  });

  test('explains each approval section behind a toggle on coarse pointers', async () => {
    setPointer('coarse');
    await setupPhoneRenderTest();

    const toggle = await screen.findByRole('button', {
      name: 'Privilege Manager approvals details',
    });
    const details = screen.getByText(
      'These are pending requests for which you are listed as a Privilege Manager.',
    );
    expect(details.hidden).toBe(true);
    fireEvent.click(toggle);

    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(details.hidden).toBe(false);
    screen.getByRole('button', { name: 'Data Owner approvals details' });
  });

  test('approves exactly the ticked card through the bulk action', async () => {
    const mockedStore = await setupPhoneRenderTest();
    const approveTasksSpy = createSpy(
      mockedStore.lakehouseContractServerClient,
      'approveTasks',
    ).mockResolvedValue({ 'pm-task-prod-1': { status: 'APPROVED' } });

    const card = await findCard(
      'Privilege Manager Approvals',
      'Prod PM task 1',
    );
    const checkbox = within(card).getByRole('checkbox');
    fireEvent.click(checkbox);
    expect(checkbox).toHaveProperty('checked', true);
    fireEvent.click(screen.getByRole('button', { name: 'Approve 1 tasks' }));
    const alert = await screen.findByRole('dialog');
    fireEvent.click(within(alert).getByRole('button', { name: 'Approve' }));

    await waitFor(() => {
      expect(approveTasksSpy).toHaveBeenCalledTimes(1);
    });
    expect(approveTasksSpy.mock.calls[0]?.[0]).toEqual(['pm-task-prod-1']);
  });

  test('opens the bulk action results full screen when a task fails', async () => {
    const mockedStore = await setupPhoneRenderTest();
    createSpy(
      mockedStore.lakehouseContractServerClient,
      'approveTasks',
    ).mockRejectedValue(new Error('Approval service unavailable'));

    const card = await findCard(
      'Privilege Manager Approvals',
      'Prod PM task 1',
    );
    fireEvent.click(within(card).getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: 'Approve 1 tasks' }));
    fireEvent.click(
      within(await screen.findByRole('dialog')).getByRole('button', {
        name: 'Approve',
      }),
    );

    const results = await screen.findByRole('dialog', {
      name: 'Approve Contract Requests',
    });
    expect(results.classList.contains('MuiDialog-paperFullScreen')).toBe(true);
  });

  test('puts the bulk actions after the cards, with short labels', async () => {
    await setupPhoneRenderTest();
    const card = await findCard('Data Owner Approvals', 'Prod DO task 1');

    const approveButton = screen.getByRole('button', {
      name: 'Approve 0 tasks',
    });
    expect(approveButton.textContent).toBe('Approve (0)');
    expect(
      screen.getByRole('button', { name: 'Deny 0 tasks' }).textContent,
    ).toBe('Deny (0)');
    expect(
      card.compareDocumentPosition(approveButton) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  test('requires a justification to deny the ticked card', async () => {
    const mockedStore = await setupPhoneRenderTest();
    const denyTasksSpy = createSpy(
      mockedStore.lakehouseContractServerClient,
      'denyTasks',
    ).mockResolvedValue({});
    const notifyErrorSpy = createSpy(
      mockedStore.applicationStore.notificationService,
      'notifyError',
    ).mockReturnValue(undefined);

    const card = await findCard('Data Owner Approvals', 'Prod DO task 1');
    fireEvent.click(within(card).getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: 'Deny 1 tasks' }));
    const alert = await screen.findByRole('dialog');
    fireEvent.click(within(alert).getByRole('button', { name: 'Deny' }));

    expect(notifyErrorSpy).toHaveBeenCalledWith(
      'Business justification is required',
    );
    expect(denyTasksSpy).not.toHaveBeenCalled();
  });

  test('ticks only the cards the search shows when selecting all', async () => {
    await setupPhoneRenderTest();
    await findCard('Privilege Manager Approvals', 'Prod PM task 2');

    fireEvent.change(screen.getByPlaceholderText('Search all approvals...'), {
      target: { value: 'Prod PM task 1' },
    });

    const privilegeManagerList = screen.getByRole('list', {
      name: 'Privilege Manager Approvals',
    });
    await waitFor(() => {
      expect(
        within(privilegeManagerList).queryByText('Prod PM task 2'),
      ).toBeNull();
    });
    screen.getByText('No approvals match your search');
    fireEvent.click(
      screen.getByRole('checkbox', {
        name: 'Select all Privilege Manager Approvals',
      }),
    );

    await screen.findByRole('button', { name: 'Approve 1 tasks' });
  });

  test('opens the request viewer from a card', async () => {
    const mockedStore = await setupPhoneRenderTest();
    createSpy(
      mockedStore.lakehouseContractServerClient,
      'getContractTasks',
    ).mockResolvedValue({ tasks: [] });

    const card = await findCard(
      'Privilege Manager Approvals',
      'Prod PM task 1',
    );
    fireEvent.click(
      within(card).getByRole('button', {
        name: 'Details for TestDataProduct, TestAPG, user1',
      }),
    );

    const viewer = await screen.findByRole('dialog');
    await within(viewer).findByText(/Data Access Request/);
  });

  test('keeps the grids while the responsive layout is off', async () => {
    await setupPhoneRenderTest(false);

    await screen.findByText('Prod PM task 1');

    expect(document.querySelector('.ag-root')).not.toBeNull();
    expect(
      screen.queryByRole('list', { name: 'Privilege Manager Approvals' }),
    ).toBeNull();
  });

  test('keeps the approval grids on a desktop while the responsive layout is on', async () => {
    await setupEntitlementsRenderTest('prod', 'pendingTasks', true);

    await screen.findByText('Prod PM task 1');

    expect(document.querySelector('.ag-root')).not.toBeNull();
    expect(
      screen.queryByRole('list', { name: 'Privilege Manager Approvals' }),
    ).toBeNull();
  });

  test('explains a consumer type behind a toggle on approval cards on coarse pointers', async () => {
    setPointer('coarse');
    setViewportWidth(PHONE_WIDTH);
    await setupEntitlementsRenderTest('prod', 'pendingTasks', true, {
      extraPlugins: [new TestScopeDetailsPlugin()],
    });

    const card = await findCard('Data Owner Approvals', 'Prod DO task 2');
    const toggle = within(card).getByRole('button', {
      name: 'Consumer type details',
    });
    fireEvent.click(toggle);

    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    within(card).getByText(TEST_SCOPE_DETAILS);
  });

  test('drops the consumer type details icon from the approval grid on coarse pointers', async () => {
    setPointer('coarse');
    await setupEntitlementsRenderTest('prod', 'pendingTasks', true, {
      extraPlugins: [new TestScopeDetailsPlugin()],
    });

    await screen.findByText('Prod DO task 2');

    expect(document.querySelector('.ag-root')).not.toBeNull();
    screen.getByRole('button', { name: 'Privilege Manager approvals details' });
    expect(
      screen.queryByRole('button', { name: 'Consumer type details' }),
    ).toBeNull();
    expect(screen.queryByText(TEST_SCOPE_DETAILS)).toBeNull();
  });

  test('renders my pending requests as read-only cards', async () => {
    await setupPhoneRenderTest(true, 'pendingContracts');

    const card = await findCard(
      'My Pending Requests',
      'Prod pending contract 1',
    );
    within(card).getByText('TestDataProduct');
    within(card).getByText('TestAPG');
    within(card).getByText('Privilege Manager Approval');
    within(card).getByText('Ad-hoc Team');
    within(card).getByText('Requester');
    await findCard('My Pending Requests', 'Prod pending contract 2');
    const cards = within(
      screen.getByRole('list', { name: 'My Pending Requests' }),
    ).getAllByRole('listitem');
    expect(
      cards.map(
        (pendingCard) =>
          within(pendingCard).queryByText(/Prod pending contract/u)
            ?.textContent,
      ),
    ).toEqual(['Prod pending contract 2', 'Prod pending contract 1']);
    expect(screen.queryByRole('checkbox')).toBeNull();
    expect(document.querySelector('.ag-root')).toBeNull();
  });

  test('opens the request viewer from a pending request card', async () => {
    const mockedStore = await setupPhoneRenderTest(true, 'pendingContracts');
    createSpy(
      mockedStore.lakehouseContractServerClient,
      'getContractTasks',
    ).mockResolvedValue({ tasks: [] });

    const card = await findCard(
      'My Pending Requests',
      'Prod pending contract 1',
    );
    fireEvent.click(
      within(card).getByRole('button', {
        name: 'Details for TestDataProduct, TestAPG, test-consumer-user-id',
      }),
    );

    const viewer = await screen.findByRole('dialog');
    await within(viewer).findByText(/Data Access Request/);
  });

  test('renders my closed requests as read-only cards', async () => {
    await setupPhoneRenderTest(true, 'closedContracts');

    const card = await findCard('My Closed Requests', 'Prod closed contract 1');
    within(card).getByText('APPROVED');
    await findCard('My Closed Requests', 'Prod closed contract 2');
    expect(screen.queryByText('ProdPar closed contract 1')).toBeNull();
    expect(screen.queryByRole('checkbox')).toBeNull();
  });

  test('keeps the request grids on a desktop while the responsive layout is on', async () => {
    await setupEntitlementsRenderTest('prod', 'pendingContracts', true);

    await screen.findByText('Prod pending contract 1');

    expect(document.querySelector('.ag-root')).not.toBeNull();
    expect(
      screen.queryByRole('list', { name: 'My Pending Requests' }),
    ).toBeNull();
  });

  test('names a pending request card for several users by their count', async () => {
    const bulkContractFor = (user: string) => ({
      ...createMockRawContractForUserResponse(
        'bulk-prod-1',
        'Prod bulk contract 1',
        'OPEN_FOR_PRIVILEGE_MANAGER_APPROVAL',
        'PENDING_CONSUMER_PRIVILEGE_MANAGER_APPROVAL',
        PROD_DEPLOYMENT_ID,
      ),
      user,
    });
    setViewportWidth(PHONE_WIDTH);
    await setupEntitlementsRenderTest('prod', 'pendingContracts', true, {
      contractsCreatedByUser: [
        bulkContractFor('user-a'),
        bulkContractFor('user-b'),
        bulkContractFor('user-c'),
      ],
    });

    fireEvent.click(
      await screen.findByRole('switch', {
        name: 'Show my requests for others',
      }),
    );

    const card = await findCard('My Pending Requests', 'Prod bulk contract 1');
    within(card).getByRole('button', {
      name: 'Details for TestDataProduct, TestAPG, 3 Users',
    });
  });

  test('keeps the request grids while the responsive layout is off', async () => {
    await setupPhoneRenderTest(false, 'pendingContracts');

    await screen.findByText('Prod pending contract 1');

    expect(document.querySelector('.ag-root')).not.toBeNull();
    expect(
      screen.queryByRole('list', { name: 'My Pending Requests' }),
    ).toBeNull();
  });
});
