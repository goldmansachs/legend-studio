# @finos/legend-application-marketplace-e2e

End-to-end tests for the Legend Marketplace web application, built with [Playwright](https://playwright.dev/). They check the app shell on desktop, phone and tablet viewports, with the opt-in responsive layout (`TEMPORARY__enableResponsiveLayout`) both off and on.

## Architecture

The tests drive the Marketplace webapp served by the `@finos/legend-application-marketplace-deployment` dev server (`http://localhost:9008/marketplace/`), which Playwright's [`webServer`](https://playwright.dev/docs/test-webserver) config starts. Outside CI, an already-running dev server (e.g. your own `yarn dev:marketplace` session) is reused.

There is no backend. `setupMarketplace()` (see [`src/support/MarketplaceSetup.ts`](./src/support/MarketplaceSetup.ts)) prepares each test before it navigates:

- **Configuration**: the app's `config.json` is intercepted to point sign-in at a test identity provider and to set `TEMPORARY__enableResponsiveLayout` as the test asks.
- **Sign-in**: [`AuthSeed.ts`](./src/support/AuthSeed.ts) stores an unexpired user where `oidc-client-ts` looks for it on the tab's first page load, so protected pages render without a sign-in redirect and a sign out survives reloads.
- **Backends**: every request outside the app's origin is answered in the browser. The calls the home page, the header and the Data APIs page make get empty answers, and a DataSpaces search finds a page of example DataSpaces ([`SearchAnswers.ts`](./src/support/SearchAnswers.ts)); any other call gets a `501` naming it and is recorded in `unmockedCalls`. The identity provider is not answered either, so sign-in and sign-out redirects fail; its discovery calls are recorded apart in `identityProviderDiscoveryCalls`. Nothing reaches a real server, even one running locally on a configured port.

Layout checks live in [`LayoutAssertions.ts`](./src/support/LayoutAssertions.ts): `expectNoHorizontalOverflow`, `expectTouchTarget` (44 CSS pixels by default) and `expectNotObscured`. They measure the DOM; the suite has no screenshot baselines, since fonts differ between machines.

## Device projects

| Project               | Device                            | Browser  | Layout with the flag on |
| --------------------- | --------------------------------- | -------- | ----------------------- |
| `desktop-chrome`      | Desktop Chrome, 1280 px           | Chromium | wide                    |
| `pixel-7`             | Pixel 7, 412 px                   | Chromium | compact                 |
| `galaxy-s8`           | Galaxy S8, 360 px                 | Chromium | compact                 |
| `iphone-se`           | iPhone SE, 320 px                 | WebKit   | compact                 |
| `iphone-13`           | iPhone 13, 390 px                 | WebKit   | compact                 |
| `iphone-13-landscape` | iPhone 13 landscape, 750 x 342 px | WebKit   | compact                 |
| `ipad-portrait`       | iPad (gen 7), 810 px              | WebKit   | compact                 |
| `ipad-landscape`      | iPad (gen 7), 1080 px             | WebKit   | wide                    |

The layout is compact below 900 px and phone below 600 px: `COMPACT_LAYOUT_BREAKPOINT` and `PHONE_LAYOUT_BREAKPOINT` mirror the `md` and `sm` entries of `LEGEND_BREAKPOINTS` in `@finos/legend-art` (`src/utils/ResponsiveLayout.tsx`) and of `$legend-breakpoints` in `scss/_breakpoints.scss`, so change them together. Tests that only apply to one layout skip themselves on the other. WebKit on Linux is not Safari or Edge on iOS: real devices are still needed before a release.

## Running the tests

```sh
# one-time: build the workspace and download the browser binaries
yarn setup # or `yarn build` if the workspace is already set up
yarn workspace @finos/legend-application-marketplace-e2e test:e2e:setup

# run every project (starts the app dev server automatically)
yarn workspace @finos/legend-application-marketplace-e2e test:e2e

# or one browser engine, as CI does
yarn workspace @finos/legend-application-marketplace-e2e test:e2e:chromium
yarn workspace @finos/legend-application-marketplace-e2e test:e2e:webkit

# or a single project
yarn workspace @finos/legend-application-marketplace-e2e test:e2e --project=iphone-se
```

> The workspace must be built before running, since the app dev server bundles the built workspace libraries. If a test fails against code you just changed, rebuild (or keep `yarn dev:ts` running).

On Linux, WebKit needs system libraries: `yarn workspace @finos/legend-application-marketplace-e2e exec playwright install --with-deps webkit` installs them.

### Debugging failures

| Command                                                                | What it does                                                                             |
| ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `yarn workspace @finos/legend-application-marketplace-e2e test:e2e:ui` | Opens Playwright UI mode: watch mode, time-travel through each step, live locator picker |
| `... test:e2e:headed`                                                  | Runs tests in a visible browser window                                                   |
| `... test:e2e:report`                                                  | Opens the HTML report of the last run                                                    |
| `... test:e2e --debug`                                                 | Steps through a test with the Playwright inspector                                       |
| `... test:e2e --trace on`                                              | Records a full trace (DOM snapshots, network, console) for every test                    |

On failure, screenshots land in `build/test-results/`; in CI, traces are recorded on retry and the HTML report is uploaded as a workflow artifact.

## Adding new tests

1. Create a spec in [`src/tests/`](./src/tests/) named `<Feature>.spec.ts`.
2. Call `setupMarketplace(page, { enableResponsiveLayout })` in a `beforeEach`, before navigating, keep the returned handle and assert `unmockedCalls` is empty in an `afterEach`.
3. When a flow needs backend data, add a `GET` answer to `BACKEND_ANSWERS` in [`MarketplaceSetup.ts`](./src/support/MarketplaceSetup.ts). The `501` message and the `unmockedCalls` list name the endpoint to add.
4. Prefer user-facing locators (`getByRole`, `getByText`) over CSS class selectors, per our [component testing guidelines](../../docs/technical/test-strategy.md#frontend-component-testing-guidelines), and rely on Playwright's web-first assertions rather than `waitForTimeout()`.
5. Use `test.skip(({ viewport }) => ...)` with `isCompactViewport()` for tests that only apply to one layout.

## CI

The `run-marketplace-e2e-tests` job in [`.github/workflows/test.yml`](../../.github/workflows/test.yml) runs this suite on every PR and on pushes to `master`, as one job per browser engine: one runs the Chromium projects, the other the WebKit projects, installing WebKit's system libraries with `--with-deps`. Failed runs retry twice and upload the HTML report as an artifact.
