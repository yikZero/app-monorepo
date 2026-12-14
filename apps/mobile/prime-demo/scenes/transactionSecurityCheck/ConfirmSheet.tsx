import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { NavigationRouteContext, useRoute } from '@react-navigation/native';
import {
  Animated,
  Easing,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import {
  SafeAreaInsetsContext,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import { EPageType } from '@onekeyhq/components';
import { RootModalNavigator } from '@onekeyhq/components/src/layouts/Navigation/Navigator';
import type { IModalRootNavigatorConfig } from '@onekeyhq/components/src/layouts/Navigation/Navigator';
import { ConfirmSheetHeightProvider } from '@onekeyhq/kit/src/views/SignatureConfirm/components/ConfirmSheet/ConfirmSheetHeight';
import MessageConfirm from '@onekeyhq/kit/src/views/SignatureConfirm/pages/MessageConfirm/MessageConfirm';
import {
  EModalRoutes,
  EModalSignatureConfirmRoutes,
} from '@onekeyhq/shared/src/routes';
import type { IModalSignatureConfirmParamList } from '@onekeyhq/shared/src/routes';

import { PRIME_DEMO_VIEWPORT_HEIGHT } from '../../core/viewport';

import {
  buildTransactionSecurityDemoJsonRpc,
  buildTransactionSecurityDemoUnsignedMessage,
} from './model';
import { TRANSACTION_SECURITY_DEMO_ACCOUNT_ID } from './types';

import type { ITransactionSecurityDemoFixture } from './types';
import type { NativeStackNavigationOptions } from '@react-navigation/native-stack';
import type { LayoutChangeEvent } from 'react-native';

// The iPhone confirm sheet (kit/src/routes/router.ts, ERootRoutes.ConfirmSheet)
// is a native form sheet, which UIKit always lays over the whole screen.
// - viewport `full`: the demo opens the same native form sheet
//   (CONFIRM_SHEET_SCREEN_OPTIONS + TransactionSecurityDemoConfirmScreen).
// - viewport `top`: the demo draws the iOS 26 floating sheet itself, over the
//   dApp and inside the demo viewport (TransactionSecurityDemoConfirmSheet).
// Both hold the same ConfirmSheetHeightProvider, modal navigator and real
// MessageConfirm page; the sheet's height is the page's own.
type IConfirmParams =
  IModalSignatureConfirmParamList[EModalSignatureConfirmRoutes.MessageConfirm];

const ConfirmParamsContext = createContext<IConfirmParams | undefined>(
  undefined,
);

// MessageConfirm reads its request from useRoute(); the sheet is not opened
// by navigating, so hand it the params through the route context.
function DemoMessageConfirm() {
  const route = useRoute();
  const params = useContext(ConfirmParamsContext);
  const value = useMemo(() => ({ ...route, params }), [params, route]);
  return (
    <NavigationRouteContext.Provider value={value}>
      <MessageConfirm />
    </NavigationRouteContext.Provider>
  );
}

// iOS 26: inset 8 pt from the screen's edges and drawn at (width - 16) / width
// (ConfirmSheetHeight.tsx FLOAT_INSET), with the system grabber and dimming.
const FLOAT_INSET = 8;
const SHEET_RADIUS = 38;
const DIM_OPACITY = 0.2;
const PRESENT_MS = 420;
const SHEET_EASING = Easing.bezier(0.2, 0.9, 0.3, 1);
const RESIZE_MS = 300;
const NO_INSETS = { top: 0, right: 0, bottom: 0, left: 0 };

const SHEET_CONFIG: IModalRootNavigatorConfig<EModalRoutes>[] = [
  {
    name: EModalRoutes.SignatureConfirmModal,
    children: [
      {
        name: EModalSignatureConfirmRoutes.MessageConfirm,
        component: DemoMessageConfirm,
      },
    ],
  },
];

const styles = StyleSheet.create({
  dim: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: '#000000',
  },
  sheetSlot: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: FLOAT_INSET,
  },
  sheetContent: { position: 'absolute', top: 0, left: 0, right: 0 },
  sheet: {
    borderRadius: SHEET_RADIUS,
    borderCurve: 'continuous',
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  grabber: {
    position: 'absolute',
    top: 5,
    alignSelf: 'center',
    width: 36,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: 'rgba(60, 60, 67, 0.3)',
  },
});

function ConfirmSheetPage({ params }: { params: IConfirmParams }) {
  return (
    <ConfirmParamsContext.Provider value={params}>
      <ConfirmSheetHeightProvider>
        <RootModalNavigator config={SHEET_CONFIG} pageType={EPageType.modal} />
      </ConfirmSheetHeightProvider>
    </ConfirmParamsContext.Provider>
  );
}

// Same options as the app's ERootRoutes.ConfirmSheet on iOS.
export const CONFIRM_SHEET_SCREEN_OPTIONS: NativeStackNavigationOptions = {
  headerShown: false,
  animation: 'slide_from_bottom',
  presentation: 'formSheet',
  sheetAllowedDetents: 'fitToContents',
  sheetGrabberVisible: true,
  sheetExpandsWhenScrolledToEdge: false,
};

export function TransactionSecurityDemoConfirmScreen({
  params,
}: {
  params: IConfirmParams;
}) {
  return <ConfirmSheetPage params={params} />;
}

export function TransactionSecurityDemoConfirmSheet({
  params,
}: {
  params: IConfirmParams;
}) {
  const outerInsets = useSafeAreaInsets();
  const sheetInsets = useMemo(
    () => ({ ...NO_INSETS, left: outerInsets.left }),
    [outerInsets.left],
  );
  const { width } = useWindowDimensions();
  // The page keeps the window's width; iOS draws the floating sheet smaller.
  const scale = (width - FLOAT_INSET * 2) / width;
  const present = useRef(new Animated.Value(0)).current;
  const height = useRef(new Animated.Value(0)).current;
  const measuredRef = useRef<number | undefined>(undefined);
  const [isMeasured, setIsMeasured] = useState(false);
  useEffect(() => {
    if (!isMeasured) {
      return;
    }
    // Layout props (height) and the dim stay on the JS driver together.
    Animated.timing(present, {
      toValue: 1,
      duration: PRESENT_MS,
      easing: SHEET_EASING,
      useNativeDriver: false,
    }).start();
  }, [isMeasured, present]);
  // The page sets its own height (ConfirmSheetHeightProvider); like iOS, the
  // sheet eases to it, top edge moving, bottom edge fixed.
  const onContentLayout = useCallback(
    (event: LayoutChangeEvent) => {
      const next = event.nativeEvent.layout.height;
      if (next <= 0 || next === measuredRef.current) {
        return;
      }
      const isFirst = measuredRef.current === undefined;
      measuredRef.current = next;
      if (isFirst) {
        height.setValue(next);
        setIsMeasured(true);
        return;
      }
      Animated.timing(height, {
        toValue: next,
        duration: RESIZE_MS,
        easing: SHEET_EASING,
        useNativeDriver: false,
      }).start();
    },
    [height],
  );
  return (
    <View style={StyleSheet.absoluteFill}>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.dim,
          {
            opacity: present.interpolate({
              inputRange: [0, 1],
              outputRange: [0, DIM_OPACITY],
            }),
          },
        ]}
      />
      <Animated.View
        style={[
          styles.sheetSlot,
          {
            opacity: isMeasured ? 1 : 0,
            transform: [
              {
                translateY: present.interpolate({
                  inputRange: [0, 1],
                  outputRange: [PRIME_DEMO_VIEWPORT_HEIGHT, 0],
                }),
              },
            ],
          },
        ]}
      >
        <Animated.View
          testID="prime-demo-confirm-sheet"
          style={[
            styles.sheet,
            { height, transform: [{ scale }], transformOrigin: 'bottom' },
          ]}
        >
          <View style={styles.sheetContent} onLayout={onContentLayout}>
            {/* Inside the sheet the page has no status bar above it. */}
            <SafeAreaInsetsContext.Provider value={sheetInsets}>
              <ConfirmSheetPage params={params} />
            </SafeAreaInsetsContext.Provider>
          </View>
          <View pointerEvents="none" style={styles.grabber} />
        </Animated.View>
      </Animated.View>
    </View>
  );
}

export function buildTransactionSecurityDemoConfirmParams({
  fixture,
  sceneKey,
}: {
  fixture: ITransactionSecurityDemoFixture;
  sceneKey: string;
}): IConfirmParams {
  const jsonRpc = buildTransactionSecurityDemoJsonRpc(fixture);
  const origin = new URL(fixture.origin).origin;
  return {
    accountId: TRANSACTION_SECURITY_DEMO_ACCOUNT_ID,
    networkId: 'evm--1',
    unsignedMessage: buildTransactionSecurityDemoUnsignedMessage(fixture),
    sourceInfo: {
      id: `prime-demo-${sceneKey}`,
      origin,
      hostname: new URL(origin).hostname,
      scope: 'ethereum',
      data: { method: jsonRpc.method, params: jsonRpc.params },
      isWalletConnectRequest: false,
    },
  };
}
