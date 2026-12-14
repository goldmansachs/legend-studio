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

import { useEffect, useLayoutEffect } from 'react';
import { observer } from 'mobx-react-lite';
import {
  ApplicationComponentFrameworkProvider,
  SimpleApplicationComponentFrameworkProvider,
} from './ApplicationComponentFrameworkProvider.js';
import { useApplicationStore } from './ApplicationStoreProvider.js';
import { useApplicationPlatform } from './ApplicationPlatformProvider.js';

const RESPONSIVE_VIEWPORT_CONTENT =
  'width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content';

/**
 * Points the viewport meta tag at the device width, adding the tag when the
 * page has none, without locking pinch zoom.
 */
const applyResponsiveViewport = (): void => {
  const viewport =
    document.head.querySelector<HTMLMetaElement>('meta[name="viewport"]') ??
    document.head.appendChild(document.createElement('meta'));
  viewport.name = 'viewport';
  viewport.content = RESPONSIVE_VIEWPORT_CONTENT;
};

export const ApplicationFrameworkProvider = observer(
  (props: {
    children: React.ReactNode;
    simple?: boolean | undefined;
    enableTransitions?: boolean | undefined;
    customFonts?: string | undefined;
    enableResponsiveLayout?: boolean | undefined;
    disableVirtualAssistant?: boolean | undefined;
  }) => {
    const {
      children,
      simple,
      enableTransitions,
      customFonts,
      enableResponsiveLayout,
      disableVirtualAssistant,
    } = props;
    const platform = useApplicationPlatform();
    const applicationStore = useApplicationStore();

    useLayoutEffect(() => {
      if (enableResponsiveLayout) {
        applyResponsiveViewport();
      }
    }, [enableResponsiveLayout]);

    useEffect(() => {
      applicationStore
        .initialize(platform)
        .catch(applicationStore.alertUnhandledError);
    }, [applicationStore, platform]);

    if (!applicationStore.initState.hasSucceeded) {
      return <></>;
    }
    // TODO: would be great if we can have <React.StrictMode> here but since Mobx React is not ready for
    // concurrency yet, we would have to wait
    // See https://github.com/mobxjs/mobx/issues/2526
    if (simple) {
      return (
        <SimpleApplicationComponentFrameworkProvider
          enableTransitions={enableTransitions}
          customFonts={customFonts}
          enableResponsiveLayout={enableResponsiveLayout}
        >
          {children}
        </SimpleApplicationComponentFrameworkProvider>
      );
    }
    return (
      <ApplicationComponentFrameworkProvider
        enableTransitions={enableTransitions}
        customFonts={customFonts}
        enableResponsiveLayout={enableResponsiveLayout}
        disableVirtualAssistant={disableVirtualAssistant}
      >
        {children}
      </ApplicationComponentFrameworkProvider>
    );
  },
);
