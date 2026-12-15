import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { NavigationRouteContext, useRoute } from '@react-navigation/native';
import { View } from 'react-native';

import { EPageType, YStack } from '@onekeyhq/components';
import { RootModalNavigator } from '@onekeyhq/components/src/layouts/Navigation/Navigator';
import type { IModalRootNavigatorConfig } from '@onekeyhq/components/src/layouts/Navigation/Navigator';
import { IntercomRouter } from '@onekeyhq/kit/src/views/Intercom/router';
import { usePrimePersistAtom } from '@onekeyhq/kit-bg/src/states/jotai/atoms/prime';
import { EModalRoutes } from '@onekeyhq/shared/src/routes';
import { EIntercomRoutes } from '@onekeyhq/shared/src/routes/intercom';
import type { IIntercomSupportRoute } from '@onekeyhq/shared/src/routes/intercom';

import { reportPrimeDemoMarker } from '../../core/reportMarker';
import {
  PRIME_DEMO_VISIBLE_HEIGHT,
  isPrimeDemoTopViewport,
} from '../../core/viewport';
import { setPrimeDemoIntercomSession } from '../../stubs/intercomClient';
import { getSceneParams } from '../types';

import { PrioritySupportDemoContext } from './context';
import { DemoConversation } from './DemoConversation';
import { parsePrioritySupportDemoFixture } from './fixture';
import { createPrioritySupportDemoSession } from './session';
import { PRIME_DEMO_SCENE_PRIORITY_SUPPORT } from './types';

import type { IPrioritySupportDemoFixture } from './types';
import type { IPrimeDemoScene, IPrimeDemoStackParamList } from '../types';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

const ROUTE_BASE = 'PrioritySupportBase';
const ROUTE_SUPPORT = 'PrioritySupportSheet';
// Logo and avatars are HTTP images from the fixture server; give them a beat
// to draw after Home has its content before the video starts.
const VISIBLE_SETTLE_MS = 400;

// Viewport top: the iPhone page sheet drawn in place (measured on the
// full-height take: the white page dimmed to #CCC behind, the sheet's edge
// 59 pt from the top), ending where the video's frame does.
const SHEET_TOP = 59;
const SHEET_RADIUS = 38;
const sheetBackdropStyle = { flex: 1, backgroundColor: '#CCCCCC' } as const;
const sheetStyle = {
  marginTop: SHEET_TOP,
  height: PRIME_DEMO_VISIBLE_HEIGHT - SHEET_TOP,
  borderTopLeftRadius: SHEET_RADIUS,
  borderTopRightRadius: SHEET_RADIUS,
  borderCurve: 'continuous',
  overflow: 'hidden',
  backgroundColor: '#FFFFFF',
} as const;

type IScreenProps = NativeStackScreenProps<IPrimeDemoStackParamList, string>;

const SupportRouteContext = createContext<IIntercomSupportRoute | undefined>(
  undefined,
);

// The app opens support by navigating with route params; the demo's modal
// navigator starts on Home without them, so hand Home its params through the
// route context (pushed pages get theirs from Home as in the app).
function DemoSupportHome() {
  const route = useRoute();
  const params = useContext(SupportRouteContext);
  const value = useMemo(() => ({ ...route, params }), [params, route]);
  const Home = IntercomRouter.find(
    (item) => item.name === EIntercomRoutes.Home,
  )?.component;
  if (!Home) {
    return null;
  }
  return (
    <NavigationRouteContext.Provider value={value}>
      <Home />
    </NavigationRouteContext.Provider>
  );
}

const SUPPORT_CONFIG: IModalRootNavigatorConfig<EModalRoutes>[] = [
  {
    name: EModalRoutes.IntercomModal,
    children: IntercomRouter.map((item) => {
      if (item.name === EIntercomRoutes.Home) {
        return { ...item, component: DemoSupportHome };
      }
      // The staged conversation (see DemoConversation) instead of the
      // product page, whose layout switches once the conversation exists.
      if (item.name === EIntercomRoutes.Conversation) {
        return { ...item, component: DemoConversation };
      }
      return item;
    }),
  },
];

// The screen the support sheet opens over: an empty app page.
function BaseScreen({ navigation, route }: IScreenProps) {
  const { sceneKey, fixture } = getSceneParams<IPrioritySupportDemoFixture>(
    route.params,
  );
  const [, setPrime] = usePrimePersistAtom();
  const openedRef = useRef<string | undefined>(undefined);

  // Signed in with an active Prime subscription, as the support JWT would
  // say (useSupportIsPrime).
  useLayoutEffect(() => {
    setPrime((previous) => ({
      ...previous,
      isLoggedIn: true,
      isLoggedInOnServer: true,
      isEnablePrime: true,
      onekeyUserId: fixture.userId,
      email: fixture.email,
      displayEmail: fixture.email,
      primeSubscription: {
        isActive: true,
        expiresAt: Date.now() + 365 * 24 * 60 * 60 * 1000,
      },
    }));
  }, [fixture.email, fixture.userId, sceneKey, setPrime]);

  useEffect(() => {
    const unsubscribe = navigation.addListener('transitionEnd', (event) => {
      if (event.data.closing || openedRef.current === sceneKey) {
        return;
      }
      openedRef.current = sceneKey;
      navigation.navigate(ROUTE_SUPPORT, { sceneKey, fixture });
    });
    return unsubscribe;
  }, [fixture, navigation, sceneKey]);

  return <YStack flex={1} bg="$bgApp" />;
}

function SupportScreen({ navigation, route }: IScreenProps) {
  const { sceneKey, fixture } = getSceneParams<IPrioritySupportDemoFixture>(
    route.params,
  );
  const [isPresented, setIsPresented] = useState(false);
  const [isHomeAnswered, setIsHomeAnswered] = useState(false);
  const supportRoute = useMemo<IIntercomSupportRoute>(
    () => ({ userId: fixture.userId }),
    [fixture.userId],
  );

  const session = useMemo(
    () =>
      createPrioritySupportDemoSession({
        fixture,
        sceneKey,
        onHomeAnswered: () => setIsHomeAnswered(true),
      }),
    [fixture, sceneKey],
  );
  // Layout effects run before the support screens' passive effects, where
  // they open their session.
  useLayoutEffect(() => {
    setPrimeDemoIntercomSession(session, fixture.userId);
  }, [fixture.userId, session]);

  useEffect(() => {
    const unsubscribe = navigation.addListener('transitionEnd', (event) => {
      if (!event.data.closing) {
        setIsPresented(true);
      }
    });
    return unsubscribe;
  }, [navigation]);

  useEffect(() => {
    if (!isPresented || !isHomeAnswered) {
      return;
    }
    const timer = setTimeout(() => {
      reportPrimeDemoMarker({ name: 'supportVisible', tMs: 0, sceneKey });
    }, VISIBLE_SETTLE_MS);
    return () => clearTimeout(timer);
  }, [isHomeAnswered, isPresented, sceneKey]);

  const demo = useMemo(() => ({ fixture, sceneKey }), [fixture, sceneKey]);

  return (
    <PrioritySupportDemoContext.Provider value={demo}>
      <SupportRouteContext.Provider value={supportRoute}>
        {isPrimeDemoTopViewport ? (
          <View style={sheetBackdropStyle}>
            <View style={sheetStyle}>
              <RootModalNavigator
                config={SUPPORT_CONFIG}
                pageType={EPageType.modal}
              />
            </View>
          </View>
        ) : (
          <RootModalNavigator
            config={SUPPORT_CONFIG}
            pageType={EPageType.modal}
          />
        )}
      </SupportRouteContext.Provider>
    </PrioritySupportDemoContext.Provider>
  );
}

// Support Home (product screens from #15142, fixed answers) opened as the
// app's modal sheet -> "Send us a message" -> a suggestion -> fixed reply.
export const prioritySupportScene: IPrimeDemoScene<IPrioritySupportDemoFixture> =
  {
    id: PRIME_DEMO_SCENE_PRIORITY_SUPPORT,
    parseFixture: parsePrioritySupportDemoFixture,
    initialRoute: ROUTE_BASE,
    renderScreens: (Stack) => (
      <Stack.Group key={PRIME_DEMO_SCENE_PRIORITY_SUPPORT}>
        <Stack.Screen
          name={ROUTE_BASE}
          options={{ headerShown: false }}
          component={BaseScreen}
        />
        <Stack.Screen
          name={ROUTE_SUPPORT}
          // Full height: ERootRoutes.Modal on iPhone (makeModalScreenOptions),
          // a page sheet. Viewport top: a native sheet would cover the whole
          // window, so support fills the short viewport as a plain page.
          options={
            isPrimeDemoTopViewport
              ? { headerShown: false, animation: 'none' }
              : { headerShown: false, presentation: 'modal' }
          }
          component={SupportScreen}
        />
      </Stack.Group>
    ),
  };
