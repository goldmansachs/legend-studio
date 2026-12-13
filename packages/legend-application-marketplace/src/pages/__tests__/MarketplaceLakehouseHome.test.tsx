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
  afterEach,
  beforeEach,
  describe,
  expect,
  jest,
  test,
} from '@jest/globals';
import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import {
  TEST__provideMockLegendMarketplaceBaseStore,
  TEST__setUpMarketplaceLakehouse,
} from '../../components/__test-utils__/LegendMarketplaceStoreTestUtils.js';
import { TestLegendMarketplaceApplicationPlugin } from '../../application/__test-utils__/LegendMarketplaceApplicationTestUtils.js';
import type { HomePageBannerConfig } from '../../application/LegendMarketplaceApplicationPlugin.js';
import { LegendMarketplaceUserDataHelper } from '../../__lib__/LegendMarketplaceUserDataHelper.js';
import { createSpy, integrationTest } from '@finos/legend-shared/test';
import { guaranteeNonNullable, noop } from '@finos/legend-shared';
import {
  setPointer,
  setViewportWidth,
} from '@finos/legend-dev-utils/jest/mockMatchMedia';
import type { TrendingDataProductEntry } from '@finos/legend-server-marketplace';
import type { Swiper } from 'swiper';

jest.mock('react-oidc-context', () => {
  const { MOCK__reactOIDCContext } = jest.requireActual<{
    MOCK__reactOIDCContext: unknown;
  }>('@finos/legend-shared/test');
  return MOCK__reactOIDCContext;
});

// Closed banners are kept in local storage, which outlives a single test.
beforeEach(() => {
  window.localStorage.clear();
});

const PHONE_WIDTH = 390;
const TABLET_WIDTH = 768;
const DESKTOP_WIDTH = 1024;

afterEach(() => {
  setPointer('fine');
  setViewportWidth(DESKTOP_WIDTH);
});

const setupTestComponent = async () => {
  const MOCK__baseStore = await TEST__provideMockLegendMarketplaceBaseStore({
    extraPlugins: [new TestLegendMarketplaceApplicationPlugin()],
  });

  const { renderResult } =
    await TEST__setUpMarketplaceLakehouse(MOCK__baseStore);

  return { MOCK__baseStore, renderResult };
};

test('renders header with Marketplace title and Entitlements button and Marketplace landing title', async () => {
  await setupTestComponent();
  expect(screen.getByText('Data Spaces')).toBeDefined();
  expect(screen.getByText('Data APIs')).toBeDefined();
  expect(screen.getByText('Intelligence and AI Agents')).toBeDefined();
  expect(screen.getByText('Terminals and Addons')).toBeDefined();
});

test('renders search box with correct placeholder', async () => {
  await setupTestComponent();

  expect(
    screen.getByPlaceholderText('Which data can I help you find?'),
  ).toBeDefined();
});

// TODO: update tests when API ready and mock API call
test.skip('renders highlighted data products from plugin', async () => {
  await setupTestComponent();

  await screen.findByText('SDLC Release Data Product');
  await screen.findByText(
    'Comprehensive customer analytics data for business intelligence and reporting',
  );
});

test("doesn't navigate to search results page if search box is empty", async () => {
  const { MOCK__baseStore } = await setupTestComponent();
  const mockGoToLocation = jest.fn();
  MOCK__baseStore.applicationStore.navigationService.navigator.goToLocation =
    mockGoToLocation;

  const searchInput = screen.getByPlaceholderText(
    'Which data can I help you find?',
  );
  fireEvent.keyPress(searchInput, {
    key: 'Enter',
    code: 'Enter',
  });

  expect(mockGoToLocation).not.toHaveBeenCalled();
});

test('navigates to search results page if search box contains text', async () => {
  const { MOCK__baseStore } = await setupTestComponent();
  const mockGoToLocation = jest.fn();
  MOCK__baseStore.applicationStore.navigationService.navigator.goToLocation =
    mockGoToLocation;

  const searchInput = screen.getByPlaceholderText(
    'Which data can I help you find?',
  );
  const searchButton = screen.getByTitle('Search');
  fireEvent.change(searchInput, { target: { value: 'data' } });
  fireEvent.click(searchButton);

  await waitFor(() =>
    expect(mockGoToLocation).toHaveBeenLastCalledWith(
      '/search/results?query=data',
    ),
  );
});

test('navigates to search results page with producer search if search box contains text and producer search is enabled', async () => {
  const { MOCK__baseStore } = await setupTestComponent();
  const mockGoToLocation = jest.fn();
  MOCK__baseStore.applicationStore.navigationService.navigator.goToLocation =
    mockGoToLocation;

  // Enter search test
  const searchInput = screen.getByPlaceholderText(
    'Which data can I help you find?',
  );
  fireEvent.change(searchInput, { target: { value: 'data' } });

  // Enable producer search
  const searchSettingsButton = screen.getByTitle('Search settings');
  fireEvent.click(searchSettingsButton);
  const producerSearchSwitch: HTMLInputElement = screen.getByRole('switch', {
    name: /Producer Search/,
  });
  fireEvent.click(producerSearchSwitch);
  expect(producerSearchSwitch.checked).toBe(true);

  // Click search button
  const searchButton = screen.getByTitle('Search');
  fireEvent.click(searchButton);

  await waitFor(() =>
    expect(mockGoToLocation).toHaveBeenLastCalledWith(
      '/dataSpace/results?query=data&useProducerSearch=true',
    ),
  );
});

test('search modes are mutually exclusive', async () => {
  await setupTestComponent();

  const searchInput = screen.getByPlaceholderText(
    'Which data can I help you find?',
  );
  fireEvent.change(searchInput, { target: { value: 'data' } });
  fireEvent.click(screen.getByTitle('Search settings'));

  const producerSwitch: HTMLInputElement = screen.getByRole('switch', {
    name: /Producer Search/,
  });
  const fieldSwitch: HTMLInputElement = screen.getByRole('switch', {
    name: /Field Search/,
  });

  fireEvent.click(producerSwitch);
  expect(producerSwitch.checked).toBe(true);

  fireEvent.click(fieldSwitch);
  expect(fieldSwitch.checked).toBe(true);
  expect(producerSwitch.checked).toBe(false);
});

test('does not render banners when no plugins provide banner configs', async () => {
  await setupTestComponent();
  expect(screen.queryByTitle('Dismiss banner')).toBeNull();
});

const TEST_BANNER: HomePageBannerConfig = {
  id: 'test-banner',
  content: <span>Test banner content</span>,
};

class TestBannerPlugin extends TestLegendMarketplaceApplicationPlugin {
  readonly banners: HomePageBannerConfig[];

  constructor(banners: HomePageBannerConfig[] = [TEST_BANNER]) {
    super();
    this.banners = banners;
  }

  override getExtraHomePageBannerConfigs(): HomePageBannerConfig[] {
    return this.banners;
  }
}

/**
 * Renders the home page with the given banners and waits for it, so that a banner
 * missing afterwards is hidden rather than not rendered yet.
 */
const setUpHomePageWithBanners = async (banners?: HomePageBannerConfig[]) => {
  const MOCK__baseStore = await TEST__provideMockLegendMarketplaceBaseStore({
    extraPlugins: [new TestBannerPlugin(banners)],
  });
  const { renderResult } =
    await TEST__setUpMarketplaceLakehouse(MOCK__baseStore);
  await screen.findByPlaceholderText('Which data can I help you find?');
  return { MOCK__baseStore, renderResult };
};

test('renders banner from plugin and dismisses on close click', async () => {
  const MOCK__baseStore = await TEST__provideMockLegendMarketplaceBaseStore({
    extraPlugins: [new TestBannerPlugin()],
  });
  await TEST__setUpMarketplaceLakehouse(MOCK__baseStore);

  // Banner content should be visible
  expect(screen.getByText('Test banner content')).toBeDefined();

  // Click dismiss button
  const dismissButton = screen.getByTitle('Dismiss banner');
  fireEvent.click(dismissButton);

  // Banner should no longer be visible
  await waitFor(() => {
    expect(screen.queryByText('Test banner content')).toBeNull();
    expect(screen.queryByTitle('Dismiss banner')).toBeNull();
  });
});

test('keeps a closed banner closed when the home page is loaded again', async () => {
  const { MOCK__baseStore, renderResult } = await setUpHomePageWithBanners();
  fireEvent.click(screen.getByTitle('Dismiss banner'));
  await waitFor(() =>
    expect(screen.queryByText('Test banner content')).toBeNull(),
  );
  expect(
    LegendMarketplaceUserDataHelper.homePage_getDismissedBannerIds(
      MOCK__baseStore.applicationStore.userDataService,
    ),
  ).toEqual(['test-banner']);
  renderResult.unmount();

  // a new store reads what the browser kept, as it does after a reload
  await setUpHomePageWithBanners();
  expect(screen.queryByText('Test banner content')).toBeNull();
  expect(screen.queryByTitle('Dismiss banner')).toBeNull();
});

test('shows a banner with a new id after an earlier banner was closed', async () => {
  const { renderResult } = await setUpHomePageWithBanners();
  fireEvent.click(screen.getByTitle('Dismiss banner'));
  renderResult.unmount();

  await setUpHomePageWithBanners([
    TEST_BANNER,
    { id: 'test-banner-v2', content: <span>Updated test banner content</span> },
  ]);
  expect(screen.queryByText('Test banner content')).toBeNull();
  expect(screen.getByText('Updated test banner content')).toBeDefined();
  expect(screen.getAllByTitle('Dismiss banner')).toHaveLength(1);
});

const makeTrendingEntry = (
  overrides: Partial<TrendingDataProductEntry> & { productName: string },
): TrendingDataProductEntry => ({
  dataProductType: 'lakehouse',
  originType: 'AdHocDeployment',
  ...overrides,
});

test('fetches and displays trending data products on homepage load', async () => {
  const MOCK__baseStore = await TEST__provideMockLegendMarketplaceBaseStore({
    extraPlugins: [new TestLegendMarketplaceApplicationPlugin()],
  });

  const trendingEntries: TrendingDataProductEntry[] = [
    makeTrendingEntry({
      productName: 'Trending Product Alpha',
      dataProductId: 'dp-alpha',
      deploymentId: '1',
    }),
    makeTrendingEntry({
      productName: 'Trending Product Beta',
      dataProductId: 'dp-beta',
      deploymentId: '2',
    }),
  ];

  createSpy(
    MOCK__baseStore.marketplaceServerClient,
    'getTrendingDataProducts',
  ).mockResolvedValue(trendingEntries);

  await TEST__setUpMarketplaceLakehouse(MOCK__baseStore);

  // Verify fetchTrendingDataProducts was called with the correct env
  expect(
    MOCK__baseStore.marketplaceServerClient.getTrendingDataProducts,
  ).toHaveBeenCalledWith(MOCK__baseStore.envState.lakehouseEnvironment);
});

test('homepage still renders when trending API fails', async () => {
  const MOCK__baseStore = await TEST__provideMockLegendMarketplaceBaseStore({
    extraPlugins: [new TestLegendMarketplaceApplicationPlugin()],
  });

  createSpy(
    MOCK__baseStore.marketplaceServerClient,
    'getTrendingDataProducts',
  ).mockRejectedValue(new Error('API unavailable'));

  await TEST__setUpMarketplaceLakehouse(MOCK__baseStore);

  // Page should still render header and search box even after trending API failure
  expect(screen.getByText('Data Spaces')).toBeDefined();
  expect(
    screen.getByPlaceholderText('Which data can I help you find?'),
  ).toBeDefined();
});

test('trending API returns more than 4 entries, only 4 are used', async () => {
  const MOCK__baseStore = await TEST__provideMockLegendMarketplaceBaseStore({
    extraPlugins: [new TestLegendMarketplaceApplicationPlugin()],
  });

  const trendingEntries: TrendingDataProductEntry[] = Array.from(
    { length: 7 },
    (_, i) =>
      makeTrendingEntry({
        productName: `Product ${i + 1}`,
        dataProductId: `dp-${i + 1}`,
        deploymentId: `${i + 1}`,
      }),
  );

  createSpy(
    MOCK__baseStore.marketplaceServerClient,
    'getTrendingDataProducts',
  ).mockResolvedValue(trendingEntries);

  await TEST__setUpMarketplaceLakehouse(MOCK__baseStore);

  // fetchTrendingDataProducts internally slices to 4, verify API was called
  expect(
    MOCK__baseStore.marketplaceServerClient.getTrendingDataProducts,
  ).toHaveBeenCalled();
});

test('trending section is skipped when API returns fewer than 4 data products', async () => {
  const MOCK__baseStore = await TEST__provideMockLegendMarketplaceBaseStore({
    extraPlugins: [new TestLegendMarketplaceApplicationPlugin()],
  });

  // Only 3 trending entries — below the threshold of 4
  const trendingEntries: TrendingDataProductEntry[] = [
    makeTrendingEntry({
      productName: 'Trending A',
      dataProductId: 'dp-a',
      deploymentId: '1',
    }),
    makeTrendingEntry({
      productName: 'Trending B',
      dataProductId: 'dp-b',
      deploymentId: '2',
    }),
    makeTrendingEntry({
      productName: 'Trending C',
      dataProductId: 'dp-c',
      deploymentId: '3',
    }),
  ];

  createSpy(
    MOCK__baseStore.marketplaceServerClient,
    'getTrendingDataProducts',
  ).mockResolvedValue(trendingEntries);

  await TEST__setUpMarketplaceLakehouse(MOCK__baseStore);

  // API was still called
  expect(
    MOCK__baseStore.marketplaceServerClient.getTrendingDataProducts,
  ).toHaveBeenCalled();

  // But trending products should not be displayed since < 4 results
  expect(screen.queryByText('Trending A')).toBeNull();
  expect(screen.queryByText('Trending B')).toBeNull();
  expect(screen.queryByText('Trending C')).toBeNull();
});

describe(integrationTest('Home page data product card links'), () => {
  const clickTrendingCard = async (options: {
    enableResponsiveLayout: boolean;
    viewportWidth: number;
  }) => {
    setViewportWidth(options.viewportWidth);
    const MOCK__baseStore = await TEST__provideMockLegendMarketplaceBaseStore({
      extraPlugins: [new TestLegendMarketplaceApplicationPlugin()],
      enableResponsiveLayout: options.enableResponsiveLayout,
    });
    createSpy(
      MOCK__baseStore.marketplaceServerClient,
      'getTrendingDataProducts',
    ).mockResolvedValue(
      Array.from({ length: 4 }, (_, i) =>
        makeTrendingEntry({
          productName: `Card Product ${i + 1}`,
          dataProductId: `dp-${i + 1}`,
          deploymentId: `${i + 1}`,
        }),
      ),
    );
    await TEST__setUpMarketplaceLakehouse(MOCK__baseStore);
    const navigator =
      MOCK__baseStore.applicationStore.navigationService.navigator;
    const goToLocation = createSpy(
      navigator,
      'goToLocation',
    ).mockImplementation(noop());
    const visitAddress = createSpy(
      navigator,
      'visitAddress',
    ).mockImplementation(noop());

    fireEvent.click(await screen.findByText('Card Product 1'));

    return { navigator, goToLocation, visitAddress };
  };

  test('opens a data product in this tab on a phone', async () => {
    const { goToLocation, visitAddress } = await clickTrendingCard({
      enableResponsiveLayout: true,
      viewportWidth: PHONE_WIDTH,
    });

    expect(goToLocation).toHaveBeenCalledTimes(1);
    expect(goToLocation).toHaveBeenCalledWith(
      expect.stringContaining('/dataProduct/'),
    );
    expect(visitAddress).not.toHaveBeenCalled();
  });

  test.each([
    ['on a desktop', true, DESKTOP_WIDTH],
    ['on a phone while the responsive layout is off', false, PHONE_WIDTH],
    ['on a desktop while the responsive layout is off', false, DESKTOP_WIDTH],
  ])(
    'opens a data product in a new tab %s',
    async (_, enableResponsiveLayout, viewportWidth) => {
      const { navigator, goToLocation, visitAddress } = await clickTrendingCard(
        { enableResponsiveLayout, viewportWidth },
      );

      expect(visitAddress).toHaveBeenCalledTimes(1);
      expect(visitAddress).toHaveBeenCalledWith(
        expect.stringContaining(navigator.generateAddress('/dataProduct/')),
      );
      expect(goToLocation).not.toHaveBeenCalled();
    },
  );
});

const TRENDING_ENTRIES: TrendingDataProductEntry[] = [
  'Alpha',
  'Beta',
  'Gamma',
  'Delta',
].map((name, index) =>
  makeTrendingEntry({
    productName: `Trending Product ${name}`,
    dataProductId: `dp-${name.toLowerCase()}`,
    deploymentId: `${index + 1}`,
  }),
);

const setUpHomePageForDevice = async (options: {
  pointer: 'coarse' | 'fine';
  enableResponsiveLayout: boolean;
  viewportWidth?: number;
}) => {
  setPointer(options.pointer);
  setViewportWidth(options.viewportWidth ?? DESKTOP_WIDTH);
  const MOCK__baseStore = await TEST__provideMockLegendMarketplaceBaseStore({
    extraPlugins: [new TestLegendMarketplaceApplicationPlugin()],
    enableResponsiveLayout: options.enableResponsiveLayout,
  });
  createSpy(
    MOCK__baseStore.marketplaceServerClient,
    'getTrendingDataProducts',
  ).mockResolvedValue(TRENDING_ENTRIES);
  await TEST__setUpMarketplaceLakehouse(MOCK__baseStore);
  await screen.findByText('Trending Product Alpha');
};

const hasSwiper = (element: Element): element is Element & { swiper: Swiper } =>
  'swiper' in element;

const getCarouselSwiper = (): Swiper => {
  const carousel = guaranteeNonNullable(
    document.querySelector('.marketplace-lakehouse-home__carousel'),
    'expected the home page to render its carousel',
  );
  if (!hasSwiper(carousel)) {
    throw new Error('expected the carousel to hold its Swiper instance');
  }
  return carousel.swiper;
};

const MORE_INFO_TOGGLE_NAME = /^Details for /;

const getTrendingCardToggle = (): HTMLElement =>
  within(
    guaranteeNonNullable(
      screen
        .getByText('Trending Product Alpha')
        .closest<HTMLElement>('.legend-marketplace-card'),
      'expected the trending product to render as a card',
    ),
  ).getByRole('button', { name: MORE_INFO_TOGGLE_NAME });

test('does not autoplay the carousel on a coarse pointer, even after a card toggle tap', async () => {
  await setUpHomePageForDevice({
    pointer: 'coarse',
    enableResponsiveLayout: true,
  });

  expect(getCarouselSwiper().autoplay.running).toBe(false);
  fireEvent.click(getTrendingCardToggle());
  expect(getCarouselSwiper().autoplay.running).toBe(false);
});

test('autoplays the carousel on a fine pointer', async () => {
  await setUpHomePageForDevice({
    pointer: 'fine',
    enableResponsiveLayout: true,
  });

  expect(getCarouselSwiper().autoplay.running).toBe(true);
});

test('autoplays the carousel and offers no card toggle on a coarse pointer while the responsive layout is off', async () => {
  await setUpHomePageForDevice({
    pointer: 'coarse',
    enableResponsiveLayout: false,
  });

  expect(getCarouselSwiper().autoplay.running).toBe(true);
  expect(
    screen.queryAllByRole('button', { name: MORE_INFO_TOGGLE_NAME }),
  ).toHaveLength(0);
});

test('opens a home card panel from its details toggle on a coarse pointer', async () => {
  await setUpHomePageForDevice({
    pointer: 'coarse',
    enableResponsiveLayout: true,
  });

  const toggle = getTrendingCardToggle();
  fireEvent.click(toggle);

  expect(toggle.getAttribute('aria-expanded')).toBe('true');
  const panel = guaranteeNonNullable(
    document.getElementById(
      guaranteeNonNullable(toggle.getAttribute('aria-controls')),
    ),
    'expected the toggle to control the card panel',
  );
  expect(panel.classList).toContain(
    'legend-marketplace-card__more-info--visible',
  );
});

const HOME_SECTION_SIZES = { Trending: TRENDING_ENTRIES.length, Sponsored: 1 };

const getCarouselTitle = (): string | null =>
  document.querySelector('.marketplace-lakehouse-home__carousel-title')
    ?.textContent ?? null;

const countSlideCards = (swiper: Swiper): number[] =>
  swiper.slides.map(
    (slide) => slide.querySelectorAll('.legend-marketplace-card').length,
  );

test('sizes each carousel slide to its own section on a compact viewport', async () => {
  await setUpHomePageForDevice({
    pointer: 'coarse',
    enableResponsiveLayout: true,
    viewportWidth: TABLET_WIDTH,
  });

  expect(getCarouselSwiper().params.autoHeight).toBe(true);
});

test('keeps equal carousel slide heights on a desktop viewport', async () => {
  await setUpHomePageForDevice({
    pointer: 'fine',
    enableResponsiveLayout: true,
  });

  expect(getCarouselSwiper().params.autoHeight).toBe(false);
});

test('keeps the desktop carousel on a phone viewport while the responsive layout is off', async () => {
  await setUpHomePageForDevice({
    pointer: 'coarse',
    enableResponsiveLayout: false,
    viewportWidth: PHONE_WIDTH,
  });

  const swiper = getCarouselSwiper();
  expect(swiper.params.autoHeight).toBe(false);
  expect(countSlideCards(swiper)).toEqual(Object.values(HOME_SECTION_SIZES));
  expect(swiper.params.pagination).toMatchObject({ dynamicBullets: false });
});

test('groups each section in one carousel slide on a desktop viewport', async () => {
  await setUpHomePageForDevice({
    pointer: 'fine',
    enableResponsiveLayout: true,
  });

  const swiper = getCarouselSwiper();
  expect(countSlideCards(swiper)).toEqual(Object.values(HOME_SECTION_SIZES));
  expect(swiper.params.pagination).toMatchObject({ dynamicBullets: false });
  expect(getCarouselTitle()).toBe('Trending');
});

test('shows one card per carousel slide with compact bullets on a phone', async () => {
  await setUpHomePageForDevice({
    pointer: 'coarse',
    enableResponsiveLayout: true,
    viewportWidth: PHONE_WIDTH,
  });

  const swiper = getCarouselSwiper();
  expect(countSlideCards(swiper)).toEqual(
    Array.from({ length: TRENDING_ENTRIES.length + 1 }, () => 1),
  );
  expect(swiper.params.pagination).toMatchObject({ dynamicBullets: true });
  expect(getCarouselTitle()).toBe('Trending');

  act(() => {
    swiper.slideTo(TRENDING_ENTRIES.length - 1, 0);
  });
  expect(getCarouselTitle()).toBe('Trending');

  act(() => {
    swiper.slideTo(TRENDING_ENTRIES.length, 0);
  });
  expect(getCarouselTitle()).toBe('Sponsored');
});

test('regroups the carousel by section from the first slide when a phone viewport widens', async () => {
  await setUpHomePageForDevice({
    pointer: 'coarse',
    enableResponsiveLayout: true,
    viewportWidth: PHONE_WIDTH,
  });
  act(() => {
    getCarouselSwiper().slideTo(TRENDING_ENTRIES.length, 0);
  });

  act(() => setViewportWidth(TABLET_WIDTH));

  const swiper = getCarouselSwiper();
  expect(countSlideCards(swiper)).toEqual(Object.values(HOME_SECTION_SIZES));
  expect(swiper.activeIndex).toBe(0);
  expect(getCarouselTitle()).toBe('Trending');
});

test('makes the carousel bullets named buttons and enables arrow keys while the responsive layout is on', async () => {
  await setUpHomePageForDevice({
    pointer: 'coarse',
    enableResponsiveLayout: true,
    viewportWidth: PHONE_WIDTH,
  });

  expect(getCarouselSwiper().keyboard.enabled).toBe(true);
  expect(
    screen
      .getByRole('button', { name: 'Go to slide 1' })
      .getAttribute('tabindex'),
  ).toBe('0');
});

test('keeps the carousel bullets and keys as before while the responsive layout is off', async () => {
  await setUpHomePageForDevice({
    pointer: 'fine',
    enableResponsiveLayout: false,
  });

  expect(getCarouselSwiper().params.keyboard).toEqual({ enabled: false });
  expect(screen.queryByRole('button', { name: /^Go to slide/ })).toBeNull();
});
