import { useContext, useEffect, useRef } from 'react';

import { NavigationContainerRefContext } from '@react-navigation/native';

import { EPageType, YStack, rootNavigationRef } from '@onekeyhq/components';
import { makeModalScreenOptions } from '@onekeyhq/components/src/layouts/Navigation/GlobalScreenOptions';
import { RootModalNavigator } from '@onekeyhq/components/src/layouts/Navigation/Navigator';
import type { IModalRootNavigatorConfig } from '@onekeyhq/components/src/layouts/Navigation/Navigator';
import NotificationList from '@onekeyhq/kit/src/views/Notifications/pages/NotificationList';
import ManageAccountActivity from '@onekeyhq/kit/src/views/Setting/pages/Notifications/ManageAccountActivity';
import NotificationsSettings from '@onekeyhq/kit/src/views/Setting/pages/Notifications/NotificationsSettings';
import { useNotificationsAtom } from '@onekeyhq/kit-bg/src/states/jotai/atoms/notifications';
import { usePrimePersistAtom } from '@onekeyhq/kit-bg/src/states/jotai/atoms/prime';
import {
  EModalRoutes,
  EModalSettingRoutes,
  ERootRoutes,
} from '@onekeyhq/shared/src/routes';
import { EModalNotificationsRoutes } from '@onekeyhq/shared/src/routes/notifications';

import { getSceneParams } from '../types';

import { parseNotificationsDemoFixture } from './fixture';
import { installNotificationsDemoServices } from './services';
import { PRIME_DEMO_SCENE_NOTIFICATIONS } from './types';

import type { INotificationsDemoFixture } from './types';
import type { IPrimeDemoScene, IPrimeDemoStackParamList } from '../types';
import type {
  NativeStackNavigationOptions,
  NativeStackScreenProps,
} from '@react-navigation/native-stack';

const ROUTE_BASE = 'NotificationsBase';

// The app's modal routes, cut down to the three pages the video shows.
const MODAL_CONFIG: IModalRootNavigatorConfig<EModalRoutes>[] = [
  {
    name: EModalRoutes.NotificationsModal,
    children: [
      {
        name: EModalNotificationsRoutes.NotificationList,
        component: NotificationList,
      },
    ],
  },
  {
    name: EModalRoutes.SettingModal,
    children: [
      {
        name: EModalSettingRoutes.SettingNotifications,
        component: NotificationsSettings,
      },
      {
        name: EModalSettingRoutes.SettingManageAccountActivity,
        component: ManageAccountActivity,
      },
    ],
  },
];

function BaseScreen({
  navigation,
  route,
}: NativeStackScreenProps<IPrimeDemoStackParamList, string>) {
  const { sceneKey, fixture } = getSceneParams<INotificationsDemoFixture>(
    route.params,
  );
  const [, setPrime] = usePrimePersistAtom();
  const [, setNotifications] = useNotificationsAtom();
  const containerRef = useContext(NavigationContainerRefContext);
  const openedRef = useRef<string | undefined>(undefined);

  useEffect(
    () =>
      navigation.addListener('transitionEnd', (event) => {
        if (event.data.closing || openedRef.current === sceneKey) {
          return;
        }
        openedRef.current = sceneKey;
        // The product's navigation hooks read the root state from here.
        Object.assign(rootNavigationRef, { current: containerRef });
        setPrime((previous) => ({
          ...previous,
          isLoggedIn: true,
          isLoggedInOnServer: true,
          onekeyUserId: fixture.userId,
          primeSubscription: {
            isActive: true,
            expiresAt: Date.now() + 365 * 24 * 60 * 60 * 1000,
          },
        }));
        setNotifications((previous) => ({
          ...previous,
          firstTimeGuideOpened: true,
          badge: undefined,
          maxAccountCount: fixture.settings.maxAccount,
        }));
        void installNotificationsDemoServices({
          fixture,
          onSettingsSaved: () =>
            setNotifications((previous) => ({
              ...previous,
              lastSettingsUpdateTime: Date.now(),
            })),
          onMessageArrived: () =>
            setNotifications((previous) => ({
              ...previous,
              badge: 1,
              lastReceivedTime: Date.now(),
            })),
        }).then(() => {
          // What "Manage notifications" on the Prime page opens.
          (navigation.navigate as (name: string, params: object) => void)(
            ERootRoutes.Modal,
            {
              screen: EModalRoutes.NotificationsModal,
              params: { screen: EModalNotificationsRoutes.NotificationList },
            },
          );
        });
      }),
    [containerRef, fixture, navigation, sceneKey, setNotifications, setPrime],
  );

  return <YStack flex={1} bg="$bgApp" />;
}

function ModalScreen() {
  return (
    <RootModalNavigator config={MODAL_CONFIG} pageType={EPageType.modal} />
  );
}

// Notification list -> its settings button -> notification settings ->
// Notification accounts -> a wallet's switch -> back -> closed, on the list
// again: the product's pages, navigation and native sheets, the fixture's data.
// Needs viewport `full`: the sheets are UIKit's.
export const notificationsScene: IPrimeDemoScene<INotificationsDemoFixture> = {
  id: PRIME_DEMO_SCENE_NOTIFICATIONS,
  parseFixture: parseNotificationsDemoFixture,
  initialRoute: ROUTE_BASE,
  renderScreens: (Stack) => (
    <Stack.Group key={PRIME_DEMO_SCENE_NOTIFICATIONS}>
      <Stack.Screen
        name={ROUTE_BASE}
        options={{ headerShown: false }}
        component={BaseScreen}
      />
      <Stack.Screen
        name={ERootRoutes.Modal}
        options={(optionsInfo) =>
          makeModalScreenOptions({
            isVerticalLayout: true,
            optionsInfo: optionsInfo as never,
          }) as NativeStackNavigationOptions
        }
        component={ModalScreen}
      />
    </Stack.Group>
  ),
};
