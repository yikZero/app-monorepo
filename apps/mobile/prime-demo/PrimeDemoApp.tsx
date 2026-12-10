import { useCallback, useEffect, useRef, useState } from 'react';

import {
  NavigationContainer,
  createNavigationContainerRef,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AccessibilityInfo } from 'react-native';

import { Button, SizableText, YStack } from '@onekeyhq/components';
import { OneKeyLocalError } from '@onekeyhq/shared/src/errors';

import { PRIME_DEMO_URLS, demoFetch } from './core/demoFetch';
import {
  PrimeDemoFixtureLoadError,
  fetchPrimeDemoFixtureJson,
} from './core/fixture';
import { reportPrimeDemoMarker } from './core/reportMarker';
import { PrimeDemoTestIDs } from './core/testIDs';
import { PRIME_DEMO_SCENES, findPrimeDemoScene } from './scenes/registry';

import type { IPrimeDemoStackParamList } from './scenes/types';

const Stack = createNativeStackNavigator<IPrimeDemoStackParamList>();
const navigationRef = createNavigationContainerRef<IPrimeDemoStackParamList>();
const LAUNCHER_ROUTE = 'PrimeDemoLauncher';

function PrimeDemoLauncher({
  hideChrome,
  onStart,
  onReset,
}: {
  hideChrome: boolean;
  onStart: () => Promise<void>;
  onReset: () => void;
}) {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reduceMotionEnabled, setReduceMotionEnabled] = useState(false);
  const openingRef = useRef(false);

  const openScene = useCallback(async () => {
    if (openingRef.current) {
      return;
    }
    openingRef.current = true;
    setErrorMessage(null);
    try {
      await onStart();
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error('[prime-demo] failed to open scene', message);
      setErrorMessage(message);
    } finally {
      openingRef.current = false;
    }
  }, [onStart]);

  useEffect(() => {
    let cancelled = false;
    void AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (!cancelled) {
        setReduceMotionEnabled(enabled);
      }
    });
    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      (enabled) => {
        setReduceMotionEnabled(enabled);
      },
    );
    return () => {
      cancelled = true;
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    reportPrimeDemoMarker({
      name: 'launcherReady',
      tMs: 0,
      extra: { reduceMotionEnabled },
    });
  }, [reduceMotionEnabled]);

  if (hideChrome) {
    return <YStack flex={1} bg="$bgApp" testID={PrimeDemoTestIDs.Idle} />;
  }

  return (
    <YStack
      flex={1}
      bg="$bgApp"
      justifyContent="center"
      alignItems="center"
      gap="$4"
      p="$5"
      testID={PrimeDemoTestIDs.Idle}
    >
      <SizableText size="$headingLg">Prime demo</SizableText>
      <SizableText size="$bodyMd" color="$textSubdued" textAlign="center">
        Idle launcher. Recording should start on this screen, then tap Start.
      </SizableText>
      {reduceMotionEnabled ? (
        <SizableText
          testID={PrimeDemoTestIDs.ReduceMotionError}
          size="$bodyMd"
          color="$textCritical"
          textAlign="center"
        >
          Reduce Motion is enabled. Disable it before capturing animated scenes.
        </SizableText>
      ) : null}
      {errorMessage ? (
        <SizableText
          testID={PrimeDemoTestIDs.FixtureError}
          size="$bodyMd"
          color="$textCritical"
          textAlign="center"
        >
          {errorMessage}
        </SizableText>
      ) : null}
      <Button
        testID={PrimeDemoTestIDs.Start}
        size="large"
        onPress={() => {
          void openScene();
        }}
      >
        Start
      </Button>
      <Button
        testID={PrimeDemoTestIDs.Reset}
        variant="tertiary"
        onPress={() => {
          setErrorMessage(null);
          onReset();
        }}
      >
        Reset
      </Button>
    </YStack>
  );
}

export function PrimeDemoApp() {
  const [hideLauncherChrome, setHideLauncherChrome] = useState(false);

  const resetToIdle = useCallback(() => {
    setHideLauncherChrome(false);
    if (navigationRef.isReady()) {
      navigationRef.reset({
        index: 0,
        routes: [{ name: LAUNCHER_ROUTE }],
      });
    }
  }, []);

  const openDemoScene = useCallback(async () => {
    setHideLauncherChrome(true);
    try {
      const record = await fetchPrimeDemoFixtureJson();
      const scene = findPrimeDemoScene(record.scene);
      if (!scene) {
        throw new PrimeDemoFixtureLoadError(
          `Unsupported fixture scene ${JSON.stringify(record.scene)}`,
        );
      }
      const fixture = scene.parseFixture(record);
      const sceneKey = `${Date.now()}-${globalThis.performance.now()}`;
      if (!navigationRef.isReady()) {
        throw new OneKeyLocalError('Prime demo navigation is not ready');
      }
      const current = navigationRef.getCurrentRoute()?.name;
      if (current && current !== LAUNCHER_ROUTE) {
        navigationRef.reset({
          index: 0,
          routes: [{ name: LAUNCHER_ROUTE }],
        });
      }
      reportPrimeDemoMarker({
        name: 'sceneOpenRequested',
        tMs: 0,
        sceneKey,
        extra: { scene: scene.id },
      });
      navigationRef.navigate(scene.initialRoute, { sceneKey, fixture });
    } catch (error) {
      setHideLauncherChrome(false);
      throw error;
    }
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      void demoFetch(PRIME_DEMO_URLS.command)
        .then(async (response) => {
          if (!response.ok) {
            console.warn(
              '[prime-demo] command poll HTTP',
              response.status,
              response.statusText,
            );
            return;
          }
          const payload = (await response.json()) as { action?: string };
          if (payload.action === 'start') {
            try {
              await openDemoScene();
            } catch (error) {
              console.error(
                '[prime-demo] command start failed',
                error instanceof Error ? error.message : error,
              );
            }
          }
          if (payload.action === 'reset') {
            resetToIdle();
          }
        })
        .catch((error: unknown) => {
          console.warn(
            '[prime-demo] command poll failed',
            error instanceof Error ? error.message : error,
          );
        });
    }, 300);
    return () => clearInterval(timer);
  }, [openDemoScene, resetToIdle]);

  return (
    <NavigationContainer ref={navigationRef}>
      <Stack.Navigator initialRouteName={LAUNCHER_ROUTE}>
        <Stack.Screen name={LAUNCHER_ROUTE} options={{ headerShown: false }}>
          {() => (
            <PrimeDemoLauncher
              hideChrome={hideLauncherChrome}
              onStart={openDemoScene}
              onReset={resetToIdle}
            />
          )}
        </Stack.Screen>
        {PRIME_DEMO_SCENES.map((scene) => scene.renderScreens(Stack))}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
