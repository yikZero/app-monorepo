import { useEffect } from 'react';

import { hideAsync } from 'expo-splash-screen';
import { LogBox } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { RootSiblingParent } from 'react-native-root-siblings';

import { Toaster } from '@onekeyhq/components/src/actions/Toast';
import { ConfigProvider } from '@onekeyhq/components/src/hocs/Provider';
import { ImperativeOverlayMountHost } from '@onekeyhq/components/src/shared/imperativeOverlayMount';
import BootRecovery from '@onekeyhq/shared/src/modules/BootRecovery';

import { HyperlinkTextStub } from './core/HyperlinkTextStub';
import { PrimeDemoApp } from './PrimeDemoApp';

const rootStyle = { flex: 1 } as const;

if (__DEV__) {
  LogBox.ignoreAllLogs(true);
}

function PrimeDemoRoot() {
  useEffect(() => {
    void hideAsync().catch((error: unknown) => {
      console.warn(
        '[prime-demo] hide splash failed',
        error instanceof Error ? error.message : error,
      );
    });
    const timer = setTimeout(() => {
      try {
        BootRecovery.markBootSuccess();
      } catch {
        // Recovery bookkeeping must never crash the demo shell.
      }
    }, 5000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <GestureHandlerRootView style={rootStyle}>
      <RootSiblingParent>
        <ConfigProvider
          theme="light"
          locale="en-US"
          HyperlinkText={HyperlinkTextStub}
        >
          <PrimeDemoApp />
          {/* Same imperative hosts as the app's FullWindowOverlayContainer:
              Dialog / Popover content mounts here and presents natively. */}
          <ImperativeOverlayMountHost target="global" />
          <ImperativeOverlayMountHost target="page" />
          <Toaster />
        </ConfigProvider>
      </RootSiblingParent>
    </GestureHandlerRootView>
  );
}

export default PrimeDemoRoot;
