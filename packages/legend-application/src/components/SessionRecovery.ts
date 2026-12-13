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

import { useCallback, useEffect, useRef, useState } from 'react';
import { type AuthContextProps, useAuth } from 'react-oidc-context';
import { LogEvent, assertErrorThrown, noop } from '@finos/legend-shared';
import { useApplicationStore } from './ApplicationStoreProvider.js';
import { APPLICATION_EVENT } from '../__lib__/LegendApplicationEvent.js';
import type { GenericLegendApplicationStore } from '../stores/ApplicationStore.js';

const SESSION_RECOVERY_GUARD_STORAGE_KEY =
  'legend-application.session-recovery.redirected-at';
const SESSION_RECOVERY_GUARD_WINDOW_MS = 60_000;
const SESSION_RESUME_RENEWAL_TIMEOUT_MS = 20_000;
const SIGN_IN_STATE_NOT_FOUND_MESSAGE = 'No matching state found in storage';

enum SESSION_RECOVERY_REASON {
  RENEW_ERROR = 'renew-error',
  RESUME_TIMEOUT = 'resume-timeout',
  CALLBACK_STATE_NOT_FOUND = 'callback-state-not-found',
  SIGN_IN_RETRY = 'sign-in-retry',
}

export enum SIGN_IN_CALLBACK_RECOVERY_STATUS {
  IDLE = 'IDLE',
  REDIRECTING = 'REDIRECTING',
  FAILED = 'FAILED',
}

/**
 * Records a session recovery redirect in this tab unless one was recorded in the last minute.
 * Returns whether the caller may redirect, so every recovery path shares one loop guard.
 */
const claimSessionRecoveryRedirect = (): boolean => {
  const now = Date.now();
  const lastRedirectAt = Number(
    window.sessionStorage.getItem(SESSION_RECOVERY_GUARD_STORAGE_KEY),
  );
  if (
    now >= lastRedirectAt &&
    now - lastRedirectAt < SESSION_RECOVERY_GUARD_WINDOW_MS
  ) {
    return false;
  }
  window.sessionStorage.setItem(SESSION_RECOVERY_GUARD_STORAGE_KEY, `${now}`);
  return true;
};

/**
 * Starts a sign-in redirect back to the current route, logging only the reason code,
 * never the token, state or URL.
 */
const startSignInRedirect = (
  auth: AuthContextProps,
  applicationStore: GenericLegendApplicationStore,
  reason: SESSION_RECOVERY_REASON,
): void => {
  applicationStore.logService.warn(
    LogEvent.create(APPLICATION_EVENT.TOKEN_RECOVERY_REDIRECT),
    reason,
  );
  auth
    .signinRedirect({
      state: `${window.location.pathname}${window.location.search}${window.location.hash}`,
    })
    .catch(noop());
};

/**
 * Starts one sign-in redirect back to the current route unless the loop guard blocks it.
 * Returns whether it started.
 */
const recoverSession = (
  auth: AuthContextProps,
  applicationStore: GenericLegendApplicationStore,
  reason: SESSION_RECOVERY_REASON,
): boolean => {
  try {
    if (!claimSessionRecoveryRedirect()) {
      return false;
    }
  } catch (error) {
    assertErrorThrown(error);
    applicationStore.logService.error(
      LogEvent.create(APPLICATION_EVENT.TOKEN_RECOVERY_REDIRECT__FAILURE),
      reason,
      error.name,
    );
    return false;
  }
  startSignInRedirect(auth, applicationStore, reason);
  return true;
};

/**
 * Returns a tracker for a started sign-in redirect; when `react-oidc-context` records it as
 * failed in `error`, logs the reason and error name once, then calls `onFailure`.
 */
const useSignInRedirectFailureLog = (
  auth: AuthContextProps,
  applicationStore: GenericLegendApplicationStore,
  onFailure?: (() => void) | undefined,
): ((reason: SESSION_RECOVERY_REASON) => void) => {
  const redirectReasonRef = useRef<SESSION_RECOVERY_REASON | undefined>(
    undefined,
  );

  useEffect(() => {
    const reason = redirectReasonRef.current;
    if (reason === undefined || auth.error?.source !== 'signinRedirect') {
      return;
    }
    redirectReasonRef.current = undefined;
    applicationStore.logService.error(
      LogEvent.create(APPLICATION_EVENT.TOKEN_RECOVERY_REDIRECT__FAILURE),
      reason,
      auth.error.name,
    );
    onFailure?.();
  }, [auth.error, applicationStore, onFailure]);

  return useCallback((reason: SESSION_RECOVERY_REASON): void => {
    redirectReasonRef.current = reason;
  }, []);
};

/**
 * Recovers the session when the renewal fails, or stalls for a while after the tab resumes,
 * waiting for the device to be back online before it leaves the page.
 */
export const useSessionRecovery = (
  auth: AuthContextProps,
  applicationStore: GenericLegendApplicationStore,
  enabled: boolean,
): void => {
  const latestAuthRef = useRef(auth);
  const trackRedirect = useSignInRedirectFailureLog(auth, applicationStore);

  useEffect(() => {
    latestAuthRef.current = auth;
  }, [auth]);

  useEffect(() => {
    if (!enabled) {
      return undefined;
    }
    let resumeTimeout: ReturnType<typeof setTimeout> | undefined;
    let onOnline: (() => void) | undefined;
    const stopWaiting = (): void => {
      clearTimeout(resumeTimeout);
      resumeTimeout = undefined;
      if (onOnline !== undefined) {
        window.removeEventListener('online', onOnline);
        onOnline = undefined;
      }
    };
    const recover = (reason: SESSION_RECOVERY_REASON): void => {
      if (!window.navigator.onLine) {
        stopWaiting();
        onOnline = (): void => {
          stopWaiting();
          recover(reason);
        };
        window.addEventListener('online', onOnline);
        return;
      }
      if (recoverSession(latestAuthRef.current, applicationStore, reason)) {
        trackRedirect(reason);
      }
    };
    const onVisibilityChange = (): void => {
      if (document.hidden) {
        stopWaiting();
        return;
      }
      if (resumeTimeout !== undefined || !latestAuthRef.current.user?.expired) {
        return;
      }
      resumeTimeout = setTimeout(() => {
        resumeTimeout = undefined;
        applicationStore.setAccessToken(undefined);
        recover(SESSION_RECOVERY_REASON.RESUME_TIMEOUT);
      }, SESSION_RESUME_RENEWAL_TIMEOUT_MS);
    };
    const removeUserLoaded = auth.events.addUserLoaded(stopWaiting);
    const removeSilentRenewError = auth.events.addSilentRenewError(() => {
      stopWaiting();
      recover(SESSION_RECOVERY_REASON.RENEW_ERROR);
    });
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      removeUserLoaded();
      removeSilentRenewError();
      stopWaiting();
    };
  }, [enabled, auth.events, applicationStore, trackRedirect]);
};

/**
 * On a failed sign-in callback, replaces the spent URL with `restartAddress` and restarts sign-in once
 * if the state was lost; any other error, a blocked restart or a failed redirect ends in `FAILED`.
 */
export const useSignInCallbackRecovery = (
  enabled: boolean,
  restartAddress: string,
): {
  status: SIGN_IN_CALLBACK_RECOVERY_STATUS;
  retry: () => void;
} => {
  const auth = useAuth();
  const applicationStore = useApplicationStore();
  const [status, setStatus] = useState(SIGN_IN_CALLBACK_RECOVERY_STATUS.IDLE);
  const markFailed = useCallback(
    () => setStatus(SIGN_IN_CALLBACK_RECOVERY_STATUS.FAILED),
    [],
  );
  const trackRedirect = useSignInRedirectFailureLog(
    auth,
    applicationStore,
    markFailed,
  );
  const callbackError =
    enabled &&
    window.self === window.top &&
    auth.error?.source === 'signinCallback'
      ? auth.error
      : undefined;

  useEffect(() => {
    if (
      callbackError === undefined ||
      status !== SIGN_IN_CALLBACK_RECOVERY_STATUS.IDLE
    ) {
      return;
    }
    window.history.replaceState(null, '', restartAddress);
    if (callbackError.message !== SIGN_IN_STATE_NOT_FOUND_MESSAGE) {
      applicationStore.logService.error(
        LogEvent.create(APPLICATION_EVENT.SIGN_IN_CALLBACK__FAILURE),
        callbackError.name,
      );
      setStatus(SIGN_IN_CALLBACK_RECOVERY_STATUS.FAILED);
      return;
    }
    if (
      recoverSession(
        auth,
        applicationStore,
        SESSION_RECOVERY_REASON.CALLBACK_STATE_NOT_FOUND,
      )
    ) {
      trackRedirect(SESSION_RECOVERY_REASON.CALLBACK_STATE_NOT_FOUND);
      setStatus(SIGN_IN_CALLBACK_RECOVERY_STATUS.REDIRECTING);
    } else {
      setStatus(SIGN_IN_CALLBACK_RECOVERY_STATUS.FAILED);
    }
  }, [
    callbackError,
    status,
    auth,
    applicationStore,
    restartAddress,
    trackRedirect,
  ]);

  const retry = (): void => {
    trackRedirect(SESSION_RECOVERY_REASON.SIGN_IN_RETRY);
    setStatus(SIGN_IN_CALLBACK_RECOVERY_STATUS.REDIRECTING);
    startSignInRedirect(
      auth,
      applicationStore,
      SESSION_RECOVERY_REASON.SIGN_IN_RETRY,
    );
  };

  return { status, retry };
};
