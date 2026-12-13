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
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { createSpy, integrationTest } from '@finos/legend-shared/test';
import { ApplicationStore } from '../../stores/ApplicationStore.js';
import { LegendApplicationConfig } from '../../application/LegendApplicationConfig.js';
import { LegendApplicationPluginManager } from '../../application/LegendApplicationPluginManager.js';
import type { LegendApplicationPlugin } from '../../stores/LegendApplicationPlugin.js';
import { TEST__getApplicationVersionData } from '../../stores/__test-utils__/ApplicationStoreTestUtils.js';
import { APPLICATION_EVENT } from '../../__lib__/LegendApplicationEvent.js';
import { ApplicationStoreProvider } from '../ApplicationStoreProvider.js';
import { LegendTokenSync } from '../LegendTokenSync.js';
import {
  SIGN_IN_CALLBACK_RECOVERY_STATUS,
  useSignInCallbackRecovery,
} from '../SessionRecovery.js';

const TEST_TOKEN = 'test-secret-token';
const TEST_ROUTE = '/dataProduct/example?tab=access#scopes';
const RESUME_RENEWAL_TIMEOUT_MS = 20_000;
const GUARD_WINDOW_MS = 60_000;
const GUARD_STORAGE_KEY = 'legend-application.session-recovery.redirected-at';
const TEST_CALLBACK_ROUTE = '/callback?code=test-code&state=test-state';
const TEST_RESTART_ROUTE = '/home';
const STATE_NOT_FOUND_ERROR = {
  source: 'signinCallback',
  name: 'Error',
  message: 'No matching state found in storage',
};
const REDIRECT_ERROR = {
  source: 'signinRedirect',
  name: 'Error',
  message: 'redirect failed',
};

class TEST__LegendApplicationConfig extends LegendApplicationConfig {
  getDefaultApplicationStorageKey(): string {
    return 'test';
  }
}

type TEST__AuthError = {
  source: string;
  name: string;
  message: string;
};

type TEST__AuthEvents = {
  addUserLoaded: (callback: () => void) => () => void;
  addSilentRenewError: (callback: (error: Error) => void) => () => void;
};

const createMockAuth = (
  expired: boolean,
): {
  auth: {
    user: { access_token: string; expired: boolean };
    error?: TEST__AuthError;
    events: TEST__AuthEvents;
    signinRedirect: jest.Mock<
      (args: { state: unknown }) => Promise<null | undefined>
    >;
    signinSilent: jest.Mock<() => Promise<void>>;
  };
  fireUserLoaded: () => void;
  fireSilentRenewError: (error: Error) => void;
} => {
  const userLoadedCallbacks = new Set<() => void>();
  const silentRenewErrorCallbacks = new Set<(error: Error) => void>();
  return {
    auth: {
      user: { access_token: TEST_TOKEN, expired },
      events: {
        addUserLoaded: (callback) => {
          userLoadedCallbacks.add(callback);
          return () => userLoadedCallbacks.delete(callback);
        },
        addSilentRenewError: (callback) => {
          silentRenewErrorCallbacks.add(callback);
          return () => silentRenewErrorCallbacks.delete(callback);
        },
      },
      signinRedirect: jest.fn(() => Promise.resolve(undefined)),
      signinSilent: jest.fn(() => Promise.resolve()),
    },
    fireUserLoaded: () => userLoadedCallbacks.forEach((callback) => callback()),
    fireSilentRenewError: (error) =>
      silentRenewErrorCallbacks.forEach((callback) => callback(error)),
  };
};

const MOCK__useAuth =
  jest.fn<() => ReturnType<typeof createMockAuth>['auth']>();

jest.mock('react-oidc-context', () => ({
  __esModule: true,
  useAuth: () => MOCK__useAuth(),
}));

const createApplicationStore = (): ApplicationStore<
  LegendApplicationConfig,
  LegendApplicationPluginManager<LegendApplicationPlugin>
> =>
  new ApplicationStore(
    new TEST__LegendApplicationConfig({
      configData: { appName: 'test', env: 'test' },
      versionData: TEST__getApplicationVersionData(),
    }),
    new LegendApplicationPluginManager<LegendApplicationPlugin>(),
  );

const setDocumentHidden = (hidden: boolean): void => {
  Object.defineProperty(document, 'hidden', {
    configurable: true,
    get: () => hidden,
  });
  document.dispatchEvent(new Event('visibilitychange'));
};

const renderTokenSync = (
  mockAuth: ReturnType<typeof createMockAuth>,
  enableSessionRecovery?: boolean,
): {
  applicationStore: ReturnType<typeof createApplicationStore>;
  rerenderWithAuthError: (error?: TEST__AuthError) => void;
} => {
  MOCK__useAuth.mockReturnValue(mockAuth.auth);
  const applicationStore = createApplicationStore();
  const renderTree = (): React.ReactElement => (
    <ApplicationStoreProvider store={applicationStore}>
      <LegendTokenSync enableSessionRecovery={enableSessionRecovery}>
        <div />
      </LegendTokenSync>
    </ApplicationStoreProvider>
  );
  const { rerender } = render(renderTree());
  return {
    applicationStore,
    rerenderWithAuthError: (error) => {
      MOCK__useAuth.mockReturnValue(
        error ? { ...mockAuth.auth, error } : { ...mockAuth.auth },
      );
      rerender(renderTree());
    },
  };
};

beforeEach(() => {
  jest.useFakeTimers();
  window.sessionStorage.clear();
  window.history.replaceState(null, '', TEST_ROUTE);
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
  Reflect.deleteProperty(document, 'hidden');
});

describe('LegendTokenSync session recovery', () => {
  test(
    integrationTest('only clears the token on a renewal error when disabled'),
    async () => {
      const mockAuth = createMockAuth(true);
      const { applicationStore } = renderTokenSync(mockAuth);
      expect(applicationStore.getAccessToken()).toBe(TEST_TOKEN);

      await act(async () => {
        mockAuth.fireSilentRenewError(new Error('renewal failed'));
        setDocumentHidden(false);
        jest.advanceTimersByTime(RESUME_RENEWAL_TIMEOUT_MS);
      });

      expect(applicationStore.getAccessToken()).toBeUndefined();
      expect(mockAuth.auth.signinRedirect).not.toHaveBeenCalled();
    },
  );

  test(
    integrationTest(
      'redirects once to the current route on a renewal error and skips a repeat within a minute',
    ),
    async () => {
      const mockAuth = createMockAuth(false);
      const { applicationStore } = renderTokenSync(mockAuth, true);

      await act(async () => {
        mockAuth.fireSilentRenewError(new Error('renewal failed'));
      });

      expect(applicationStore.getAccessToken()).toBeUndefined();
      expect(mockAuth.auth.signinRedirect).toHaveBeenCalledTimes(1);
      expect(mockAuth.auth.signinRedirect).toHaveBeenCalledWith({
        state: TEST_ROUTE,
      });

      await act(async () => {
        jest.advanceTimersByTime(GUARD_WINDOW_MS - 1);
        mockAuth.fireSilentRenewError(new Error('renewal failed'));
      });
      expect(mockAuth.auth.signinRedirect).toHaveBeenCalledTimes(1);

      await act(async () => {
        jest.advanceTimersByTime(1);
        mockAuth.fireSilentRenewError(new Error('renewal failed'));
      });
      expect(mockAuth.auth.signinRedirect).toHaveBeenCalledTimes(2);
      expect(mockAuth.auth.signinSilent).not.toHaveBeenCalled();
    },
  );

  test(
    integrationTest(
      'does not redirect when the library renews the expired user after resume',
    ),
    async () => {
      const mockAuth = createMockAuth(true);
      const { applicationStore } = renderTokenSync(mockAuth, true);

      await act(async () => {
        setDocumentHidden(true);
        setDocumentHidden(false);
        mockAuth.fireUserLoaded();
        jest.advanceTimersByTime(RESUME_RENEWAL_TIMEOUT_MS);
      });

      expect(applicationStore.getAccessToken()).toBe(TEST_TOKEN);
      expect(mockAuth.auth.signinRedirect).not.toHaveBeenCalled();
      expect(mockAuth.auth.signinSilent).not.toHaveBeenCalled();
    },
  );

  test(
    integrationTest(
      'redirects once when the expired user is not renewed in time after resume',
    ),
    async () => {
      const mockAuth = createMockAuth(true);
      const { applicationStore } = renderTokenSync(mockAuth, true);

      await act(async () => {
        setDocumentHidden(false);
        setDocumentHidden(false);
        jest.advanceTimersByTime(RESUME_RENEWAL_TIMEOUT_MS - 1);
      });
      expect(mockAuth.auth.signinRedirect).not.toHaveBeenCalled();

      await act(async () => {
        jest.advanceTimersByTime(1);
      });

      expect(applicationStore.getAccessToken()).toBeUndefined();
      expect(mockAuth.auth.signinRedirect).toHaveBeenCalledTimes(1);
      expect(mockAuth.auth.signinRedirect).toHaveBeenCalledWith({
        state: TEST_ROUTE,
      });
      expect(mockAuth.auth.signinSilent).not.toHaveBeenCalled();
    },
  );

  test(
    integrationTest(
      'stops waiting after resume once the library reports a renewal error',
    ),
    async () => {
      const mockAuth = createMockAuth(true);
      renderTokenSync(mockAuth, true);

      await act(async () => {
        setDocumentHidden(false);
        mockAuth.fireSilentRenewError(new Error('renewal failed'));
      });
      expect(mockAuth.auth.signinRedirect).toHaveBeenCalledTimes(1);

      window.sessionStorage.clear();
      await act(async () => {
        jest.advanceTimersByTime(RESUME_RENEWAL_TIMEOUT_MS);
      });
      expect(mockAuth.auth.signinRedirect).toHaveBeenCalledTimes(1);
    },
  );

  test(
    integrationTest('does not wait after resume when the user is not expired'),
    async () => {
      const mockAuth = createMockAuth(false);
      const { applicationStore } = renderTokenSync(mockAuth, true);

      await act(async () => {
        setDocumentHidden(false);
        jest.advanceTimersByTime(RESUME_RENEWAL_TIMEOUT_MS);
      });

      expect(applicationStore.getAccessToken()).toBe(TEST_TOKEN);
      expect(mockAuth.auth.signinRedirect).not.toHaveBeenCalled();
    },
  );

  test(
    integrationTest('stops waiting after resume when unmounted'),
    async () => {
      const mockAuth = createMockAuth(true);
      renderTokenSync(mockAuth, true);

      await act(async () => {
        setDocumentHidden(false);
      });
      cleanup();
      jest.advanceTimersByTime(RESUME_RENEWAL_TIMEOUT_MS);

      expect(mockAuth.auth.signinRedirect).not.toHaveBeenCalled();
    },
  );

  test(
    integrationTest(
      'restarts the wait when the tab is hidden and resumed again',
    ),
    async () => {
      const mockAuth = createMockAuth(true);
      renderTokenSync(mockAuth, true);

      await act(async () => {
        setDocumentHidden(false);
        jest.advanceTimersByTime(5_000);
        setDocumentHidden(true);
        jest.advanceTimersByTime(RESUME_RENEWAL_TIMEOUT_MS);
      });
      expect(mockAuth.auth.signinRedirect).not.toHaveBeenCalled();

      await act(async () => {
        setDocumentHidden(false);
        jest.advanceTimersByTime(RESUME_RENEWAL_TIMEOUT_MS - 1);
      });
      expect(mockAuth.auth.signinRedirect).not.toHaveBeenCalled();

      await act(async () => {
        jest.advanceTimersByTime(1);
      });
      expect(mockAuth.auth.signinRedirect).toHaveBeenCalledTimes(1);
    },
  );

  test(
    integrationTest(
      'keeps waiting after resume when the auth state changes in the meantime',
    ),
    async () => {
      const mockAuth = createMockAuth(true);
      const { rerenderWithAuthError } = renderTokenSync(mockAuth, true);

      await act(async () => {
        setDocumentHidden(false);
        jest.advanceTimersByTime(5_000);
      });
      rerenderWithAuthError();

      await act(async () => {
        jest.advanceTimersByTime(RESUME_RENEWAL_TIMEOUT_MS - 5_000);
      });
      expect(mockAuth.auth.signinRedirect).toHaveBeenCalledTimes(1);
    },
  );

  test(
    integrationTest(
      'waits until the device is back online before redirecting on a renewal error',
    ),
    async () => {
      const onLine = jest.spyOn(window.navigator, 'onLine', 'get');
      onLine.mockReturnValue(false);
      const mockAuth = createMockAuth(false);
      renderTokenSync(mockAuth, true);

      await act(async () => {
        mockAuth.fireSilentRenewError(new Error('Failed to fetch'));
      });
      expect(mockAuth.auth.signinRedirect).not.toHaveBeenCalled();

      onLine.mockReturnValue(true);
      await act(async () => {
        window.dispatchEvent(new Event('online'));
        window.dispatchEvent(new Event('online'));
      });
      expect(mockAuth.auth.signinRedirect).toHaveBeenCalledTimes(1);
      expect(mockAuth.auth.signinRedirect).toHaveBeenCalledWith({
        state: TEST_ROUTE,
      });
    },
  );

  test(
    integrationTest(
      'waits until the device is back online before redirecting after the resume wait',
    ),
    async () => {
      const onLine = jest.spyOn(window.navigator, 'onLine', 'get');
      onLine.mockReturnValue(false);
      const mockAuth = createMockAuth(true);
      const { applicationStore } = renderTokenSync(mockAuth, true);

      await act(async () => {
        setDocumentHidden(false);
        jest.advanceTimersByTime(RESUME_RENEWAL_TIMEOUT_MS);
      });
      expect(applicationStore.getAccessToken()).toBeUndefined();
      expect(mockAuth.auth.signinRedirect).not.toHaveBeenCalled();

      onLine.mockReturnValue(true);
      await act(async () => {
        window.dispatchEvent(new Event('online'));
      });
      expect(mockAuth.auth.signinRedirect).toHaveBeenCalledTimes(1);
    },
  );

  test(
    integrationTest(
      'stops waiting for the network once the library renews the user',
    ),
    async () => {
      const onLine = jest.spyOn(window.navigator, 'onLine', 'get');
      onLine.mockReturnValue(false);
      const mockAuth = createMockAuth(false);
      renderTokenSync(mockAuth, true);

      await act(async () => {
        mockAuth.fireSilentRenewError(new Error('Failed to fetch'));
        mockAuth.fireUserLoaded();
      });
      onLine.mockReturnValue(true);
      await act(async () => {
        window.dispatchEvent(new Event('online'));
      });

      expect(mockAuth.auth.signinRedirect).not.toHaveBeenCalled();
    },
  );

  test(
    integrationTest(
      'logs a failed recovery redirect with only the reason code, never the token or the route',
    ),
    async () => {
      const mockAuth = createMockAuth(true);
      const { applicationStore, rerenderWithAuthError } = renderTokenSync(
        mockAuth,
        true,
      );
      const warn = createSpy(applicationStore.logService, 'warn');
      const error = createSpy(applicationStore.logService, 'error');
      mockAuth.auth.signinRedirect.mockResolvedValueOnce(null);

      await act(async () => {
        mockAuth.fireSilentRenewError(new Error('renewal failed'));
      });
      rerenderWithAuthError({
        source: 'signinRedirect',
        name: 'Error',
        message: `redirect failed for ${TEST_ROUTE}`,
      });

      expect(warn).toHaveBeenCalledWith(
        expect.objectContaining({
          name: APPLICATION_EVENT.TOKEN_RECOVERY_REDIRECT,
        }),
        'renew-error',
      );
      expect(error).toHaveBeenCalledTimes(1);
      expect(error).toHaveBeenCalledWith(
        expect.objectContaining({
          name: APPLICATION_EVENT.TOKEN_RECOVERY_REDIRECT__FAILURE,
        }),
        'renew-error',
        'Error',
      );
      const loggedArguments = JSON.stringify([
        ...warn.mock.calls,
        ...error.mock.calls,
      ]);
      expect(loggedArguments).not.toContain(TEST_TOKEN);
      expect(loggedArguments).not.toContain('/dataProduct');
    },
  );

  test(
    integrationTest('does not log a sign-in redirect error it did not start'),
    async () => {
      const mockAuth = createMockAuth(false);
      const { applicationStore, rerenderWithAuthError } = renderTokenSync(
        mockAuth,
        true,
      );
      const error = createSpy(applicationStore.logService, 'error');

      rerenderWithAuthError({
        source: 'signinRedirect',
        name: 'Error',
        message: 'redirect failed',
      });

      expect(error).not.toHaveBeenCalled();
    },
  );

  test(
    integrationTest('does not redirect when session storage is unavailable'),
    async () => {
      const mockAuth = createMockAuth(false);
      const { applicationStore } = renderTokenSync(mockAuth, true);
      const error = createSpy(applicationStore.logService, 'error');
      jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
        throw new DOMException('storage disabled', 'SecurityError');
      });

      await act(async () => {
        mockAuth.fireSilentRenewError(new Error('renewal failed'));
      });

      expect(mockAuth.auth.signinRedirect).not.toHaveBeenCalled();
      expect(error).toHaveBeenCalledWith(
        expect.objectContaining({
          name: APPLICATION_EVENT.TOKEN_RECOVERY_REDIRECT__FAILURE,
        }),
        'renew-error',
        'SecurityError',
      );
    },
  );
});

const TEST__SignInCallbackRecovery = (props: {
  enabled: boolean;
}): React.ReactElement => {
  const { status, retry } = useSignInCallbackRecovery(
    props.enabled,
    TEST_RESTART_ROUTE,
  );
  return <button onClick={retry}>{status}</button>;
};

const renderSignInCallbackRecovery = (
  error: TEST__AuthError,
  enabled = true,
) => {
  const mockAuth = createMockAuth(false);
  MOCK__useAuth.mockReturnValue({ ...mockAuth.auth, error });
  const applicationStore = createApplicationStore();
  const warn = createSpy(applicationStore.logService, 'warn');
  const logError = createSpy(applicationStore.logService, 'error');
  const renderTree = (): React.ReactElement => (
    <ApplicationStoreProvider store={applicationStore}>
      <TEST__SignInCallbackRecovery enabled={enabled} />
    </ApplicationStoreProvider>
  );
  const { rerender } = render(renderTree());
  return {
    mockAuth,
    warn,
    logError,
    rerenderWithAuthError: (nextError: TEST__AuthError): void => {
      MOCK__useAuth.mockReturnValue({ ...mockAuth.auth, error: nextError });
      rerender(renderTree());
    },
  };
};

const expectNextCallbackRecoveryToRedirect = (expected: boolean): void => {
  cleanup();
  window.history.replaceState(null, '', TEST_CALLBACK_ROUTE);
  const { mockAuth } = renderSignInCallbackRecovery(STATE_NOT_FOUND_ERROR);
  expect(mockAuth.auth.signinRedirect).toHaveBeenCalledTimes(expected ? 1 : 0);
};

const claimRecoveryGuard = (): void => {
  renderSignInCallbackRecovery(STATE_NOT_FOUND_ERROR);
  cleanup();
  window.history.replaceState(null, '', TEST_CALLBACK_ROUTE);
};

describe('useSignInCallbackRecovery', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', TEST_CALLBACK_ROUTE);
  });

  test(integrationTest('leaves the callback page alone when disabled'), () => {
    const { mockAuth } = renderSignInCallbackRecovery(
      STATE_NOT_FOUND_ERROR,
      false,
    );

    screen.getByText(SIGN_IN_CALLBACK_RECOVERY_STATUS.IDLE);
    expect(mockAuth.auth.signinRedirect).not.toHaveBeenCalled();
    expect(`${window.location.pathname}${window.location.search}`).toBe(
      TEST_CALLBACK_ROUTE,
    );
    expectNextCallbackRecoveryToRedirect(true);
  });

  test(
    integrationTest(
      'restarts sign-in once from the restart address when the callback lost its state',
    ),
    () => {
      const { mockAuth, warn } = renderSignInCallbackRecovery(
        STATE_NOT_FOUND_ERROR,
      );

      expect(window.location.pathname).toBe(TEST_RESTART_ROUTE);
      expect(window.location.search).toBe('');
      expect(mockAuth.auth.signinRedirect).toHaveBeenCalledTimes(1);
      expect(mockAuth.auth.signinRedirect).toHaveBeenCalledWith({
        state: TEST_RESTART_ROUTE,
      });
      expect(warn).toHaveBeenCalledTimes(1);
      expect(warn).toHaveBeenCalledWith(
        expect.objectContaining({
          name: APPLICATION_EVENT.TOKEN_RECOVERY_REDIRECT,
        }),
        'callback-state-not-found',
      );
      screen.getByText(SIGN_IN_CALLBACK_RECOVERY_STATUS.REDIRECTING);
      expectNextCallbackRecoveryToRedirect(false);
    },
  );

  test(
    integrationTest('fails without a redirect when the loop guard blocks it'),
    () => {
      claimRecoveryGuard();
      const { mockAuth } = renderSignInCallbackRecovery(STATE_NOT_FOUND_ERROR);

      screen.getByText(SIGN_IN_CALLBACK_RECOVERY_STATUS.FAILED);
      expect(mockAuth.auth.signinRedirect).not.toHaveBeenCalled();
      expect(window.location.pathname).toBe(TEST_RESTART_ROUTE);
    },
  );

  test(
    integrationTest(
      'shares the loop guard with LegendTokenSync session recovery',
    ),
    async () => {
      const mockAuth = createMockAuth(false);
      renderTokenSync(mockAuth, true);
      await act(async () => {
        mockAuth.fireSilentRenewError(new Error('renewal failed'));
      });
      expect(mockAuth.auth.signinRedirect).toHaveBeenCalledTimes(1);

      expectNextCallbackRecoveryToRedirect(false);
    },
  );

  test(
    integrationTest(
      'fails and logs only the reason and error name when the restarted redirect fails',
    ),
    () => {
      const { logError, warn, rerenderWithAuthError } =
        renderSignInCallbackRecovery(STATE_NOT_FOUND_ERROR);

      rerenderWithAuthError({
        ...REDIRECT_ERROR,
        message: `redirect failed for ${TEST_CALLBACK_ROUTE}`,
      });

      screen.getByText(SIGN_IN_CALLBACK_RECOVERY_STATUS.FAILED);
      expect(logError).toHaveBeenCalledTimes(1);
      expect(logError).toHaveBeenCalledWith(
        expect.objectContaining({
          name: APPLICATION_EVENT.TOKEN_RECOVERY_REDIRECT__FAILURE,
        }),
        'callback-state-not-found',
        'Error',
      );
      const loggedArguments = JSON.stringify([
        ...warn.mock.calls,
        ...logError.mock.calls,
      ]);
      expect(loggedArguments).not.toContain('test-code');
      expect(loggedArguments).not.toContain('test-state');
    },
  );

  test(
    integrationTest(
      'fails without a redirect and logs only the error name on other callback errors',
    ),
    () => {
      const { mockAuth, logError } = renderSignInCallbackRecovery({
        source: 'signinCallback',
        name: 'ErrorResponse',
        message: 'access_denied for test-state',
      });

      screen.getByText(SIGN_IN_CALLBACK_RECOVERY_STATUS.FAILED);
      expect(mockAuth.auth.signinRedirect).not.toHaveBeenCalled();
      expect(window.location.pathname).toBe(TEST_RESTART_ROUTE);
      expect(logError).toHaveBeenCalledTimes(1);
      expect(logError).toHaveBeenCalledWith(
        expect.objectContaining({
          name: APPLICATION_EVENT.SIGN_IN_CALLBACK__FAILURE,
        }),
        'ErrorResponse',
      );
      expectNextCallbackRecoveryToRedirect(true);
    },
  );

  test(
    integrationTest(
      'retries sign-in on request, past the loop guard, and fails again when that redirect fails',
    ),
    () => {
      claimRecoveryGuard();
      const { mockAuth, logError, rerenderWithAuthError } =
        renderSignInCallbackRecovery(STATE_NOT_FOUND_ERROR);

      fireEvent.click(
        screen.getByText(SIGN_IN_CALLBACK_RECOVERY_STATUS.FAILED),
      );

      expect(mockAuth.auth.signinRedirect).toHaveBeenCalledTimes(1);
      expect(mockAuth.auth.signinRedirect).toHaveBeenCalledWith({
        state: TEST_RESTART_ROUTE,
      });
      screen.getByText(SIGN_IN_CALLBACK_RECOVERY_STATUS.REDIRECTING);

      rerenderWithAuthError(REDIRECT_ERROR);

      screen.getByText(SIGN_IN_CALLBACK_RECOVERY_STATUS.FAILED);
      expect(logError).toHaveBeenCalledTimes(1);
      expect(logError).toHaveBeenCalledWith(
        expect.objectContaining({
          name: APPLICATION_EVENT.TOKEN_RECOVERY_REDIRECT__FAILURE,
        }),
        'sign-in-retry',
        'Error',
      );
    },
  );

  test(
    integrationTest('ignores an unreadable or future loop guard timestamp'),
    () => {
      window.sessionStorage.setItem(GUARD_STORAGE_KEY, 'not-a-timestamp');
      expectNextCallbackRecoveryToRedirect(true);

      window.sessionStorage.setItem(
        GUARD_STORAGE_KEY,
        `${Date.now() + GUARD_WINDOW_MS}`,
      );
      expectNextCallbackRecoveryToRedirect(true);
    },
  );
});
