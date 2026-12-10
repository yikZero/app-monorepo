import { useCallback, useLayoutEffect, useRef, useState } from 'react';

import { Animated, StyleSheet } from 'react-native';

import { IconButton, YStack } from '@onekeyhq/components';

import { reportPrimeDemoMarker } from '../../core/reportMarker';
import { PrimeDemoTestIDs } from '../../core/testIDs';
import { getSceneParams } from '../types';

import { TransactionSecurityDemoBrowser } from './Browser';
import { TransactionSecurityDemoConfirmScene } from './ConfirmScene';
import { TransactionSecurityDemoDapp } from './Dapp';
import { parseTransactionSecurityDemoFixture } from './fixture';
import { PRIME_DEMO_SCENE_TRANSACTION_SECURITY_CHECK } from './types';

import type { ITransactionSecurityDemoFixture } from './types';
import type { IPrimeDemoScene, IPrimeDemoStackParamList } from '../types';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

const ROUTE_BROWSER = 'TxSecurityBrowser';
const ROUTE_CONFIRM = 'TxSecurityConfirm';

type IScreenProps = NativeStackScreenProps<IPrimeDemoStackParamList, string>;

function BrowserScreen({ navigation, route }: IScreenProps) {
  const { sceneKey, fixture } = getSceneParams<ITransactionSecurityDemoFixture>(
    route.params,
  );
  const opensOnDapp = fixture.opening !== 'browser';
  const [isScreenVisible, setIsScreenVisible] = useState(false);
  const [isDappPrepared, setIsDappPrepared] = useState(false);
  const [isDappVisible, setIsDappVisible] = useState(false);
  const [homepageVisible, setHomepageVisible] = useState(!opensOnDapp);
  const homepageOpacity = useRef(new Animated.Value(1)).current;
  const openingDappRef = useRef(false);

  useLayoutEffect(() => {
    openingDappRef.current = false;
    homepageOpacity.setValue(1);
    setIsScreenVisible(false);
    setIsDappPrepared(false);
    setIsDappVisible(false);
    setHomepageVisible(!opensOnDapp);
    const unsubscribe = navigation.addListener('transitionEnd', (event) => {
      if (!event.data.closing) {
        setIsScreenVisible(true);
        if (opensOnDapp) {
          setIsDappVisible(true);
        }
      }
    });
    return unsubscribe;
  }, [homepageOpacity, navigation, opensOnDapp, sceneKey]);

  const handleOpenDapp = useCallback(() => {
    if (openingDappRef.current || isDappVisible) {
      return;
    }
    openingDappRef.current = true;
    Animated.timing(homepageOpacity, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (!finished) {
        openingDappRef.current = false;
        return;
      }
      setHomepageVisible(false);
      setIsDappVisible(true);
    });
  }, [homepageOpacity, isDappVisible]);

  const handleDappBack = useCallback(() => {
    if (opensOnDapp) {
      return;
    }
    openingDappRef.current = false;
    homepageOpacity.setValue(1);
    setIsDappVisible(false);
    setHomepageVisible(true);
  }, [homepageOpacity, opensOnDapp]);

  return (
    <YStack flex={1} bg="$bgApp">
      <TransactionSecurityDemoDapp
        key={sceneKey}
        fixture={fixture}
        sceneKey={sceneKey}
        isScreenVisible={isDappVisible}
        autoRequest={fixture.opening === 'request'}
        onPrepared={() => {
          setIsDappPrepared(true);
        }}
        onBack={handleDappBack}
        onSignatureRequested={() => {
          navigation.navigate(ROUTE_CONFIRM, { sceneKey, fixture });
        }}
      />
      {homepageVisible ? (
        <Animated.View
          pointerEvents="auto"
          style={[StyleSheet.absoluteFill, { opacity: homepageOpacity }]}
        >
          <TransactionSecurityDemoBrowser
            fixture={fixture}
            sceneKey={sceneKey}
            isScreenVisible={isScreenVisible}
            isDappPrepared={isDappPrepared}
            onOpenDapp={handleOpenDapp}
          />
        </Animated.View>
      ) : null}
    </YStack>
  );
}

function ConfirmScreen({ navigation, route }: IScreenProps) {
  const { sceneKey, fixture } = getSceneParams<ITransactionSecurityDemoFixture>(
    route.params,
  );
  const [presented, setPresented] = useState(false);
  const presentedRef = useRef(false);

  useLayoutEffect(() => {
    setPresented(false);
    presentedRef.current = false;
    const unsubscribe = navigation.addListener('transitionEnd', (event) => {
      if (event.data.closing) {
        if (presentedRef.current) {
          reportPrimeDemoMarker({
            name: 'requestCancelled',
            tMs: 0,
            sceneKey,
            extra: { fake: true, liveBackend: false },
          });
        }
        return;
      }
      presentedRef.current = true;
      setPresented(true);
    });
    return unsubscribe;
  }, [navigation, sceneKey]);

  return (
    <YStack flex={1} bg="$bgApp">
      {presented ? (
        <TransactionSecurityDemoConfirmScene
          key={sceneKey}
          fixture={fixture}
          sceneKey={sceneKey}
          onCancel={() => {
            navigation.goBack();
          }}
        />
      ) : null}
    </YStack>
  );
}

// (Browser home bookmark ->) local Rewards dApp in a real WebView -> Permit2
// signature request -> product SecurityCheckCard with a fixed Prime result.
// fixture.opening picks where the video starts (see types.ts).
export const transactionSecurityCheckScene: IPrimeDemoScene<ITransactionSecurityDemoFixture> =
  {
    id: PRIME_DEMO_SCENE_TRANSACTION_SECURITY_CHECK,
    parseFixture: parseTransactionSecurityDemoFixture,
    initialRoute: ROUTE_BROWSER,
    renderScreens: (Stack) => (
      <Stack.Group key={PRIME_DEMO_SCENE_TRANSACTION_SECURITY_CHECK}>
        <Stack.Screen
          name={ROUTE_BROWSER}
          options={{ headerShown: false, freezeOnBlur: false }}
          component={BrowserScreen}
        />
        <Stack.Screen
          name={ROUTE_CONFIRM}
          options={({ navigation, route }) => ({
            presentation: 'modal',
            headerShown: true,
            headerShadowVisible: false,
            title: getSceneParams<ITransactionSecurityDemoFixture>(route.params)
              .fixture.title,
            headerBackVisible: false,
            headerLeft: () => null,
            headerRight: () => (
              <IconButton
                icon="CrossedLargeOutline"
                variant="tertiary"
                testID={PrimeDemoTestIDs.TxClose}
                onPress={() => {
                  navigation.goBack();
                }}
              />
            ),
          })}
          component={ConfirmScreen}
        />
      </Stack.Group>
    ),
  };
