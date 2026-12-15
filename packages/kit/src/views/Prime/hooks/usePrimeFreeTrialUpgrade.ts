import { useCallback } from 'react';

import { StackActions } from '@react-navigation/native';

import { rootNavigationRef } from '@onekeyhq/components';
import useAppNavigation from '@onekeyhq/kit/src/hooks/useAppNavigation';
import { defaultLogger } from '@onekeyhq/shared/src/logger/logger';
import platformEnv from '@onekeyhq/shared/src/platformEnv';
import { EModalRoutes, ERootRoutes } from '@onekeyhq/shared/src/routes';
import { EPrimePages } from '@onekeyhq/shared/src/routes/prime';
import type { IPrimeDashboardFreeTrialReason } from '@onekeyhq/shared/src/routes/prime';
import type { IPrimeFreeTrialFeatureId } from '@onekeyhq/shared/types/prime/primeFreeTrialTypes';

// On native a full screen modal presented while a modal page is open lands
// behind that page, so from a modal (a bulk tool, the free use login at its
// last step) the dashboard joins the modal stack instead.
function isNativeModalOnTop() {
  if (!platformEnv.isNative) {
    return false;
  }
  const routes = rootNavigationRef.current?.getRootState?.()?.routes;
  return routes?.[routes.length - 1]?.name === ERootRoutes.Modal;
}

// Opening the Prime dashboard from the free-trial feedback. Needs no auth
// provider, so the remaining-uses hint can use it inside dialogs.
export function usePrimeFreeTrialUpgrade() {
  const navigation = useAppNavigation();

  const openPrimeDashboard = useCallback(
    ({
      featureId,
      networkId,
      freeTrialReason,
      afterPageExit,
    }: {
      featureId: IPrimeFreeTrialFeatureId;
      networkId?: string;
      freeTrialReason?: IPrimeDashboardFreeTrialReason;
      // The calling page was just closed: its navigation object may no
      // longer resolve the root stack, so navigate from the root ref.
      afterPageExit?: boolean;
    }) => {
      const params = {
        fromFeature: featureId,
        networkId,
        freeTrialReason,
      };
      const route = {
        screen: EPrimePages.PrimeDashboard,
        params,
      } as const;
      const modalOnTop = isNativeModalOnTop();
      if (afterPageExit) {
        const rootRoute = {
          screen: EModalRoutes.PrimeModal,
          params: route,
        };
        // Only a page inside the modal may have closed (a result page popped
        // back to its input page): push a modal like pushModal does.
        if (modalOnTop) {
          rootNavigationRef.current?.dispatch(
            StackActions.push(ERootRoutes.Modal, rootRoute),
          );
          return;
        }
        rootNavigationRef.current?.navigate(
          ERootRoutes.iOSFullScreen,
          rootRoute,
        );
        return;
      }
      if (modalOnTop) {
        navigation.pushModal(EModalRoutes.PrimeModal, route);
        return;
      }
      navigation.pushFullModal(EModalRoutes.PrimeModal, route);
    },
    [navigation],
  );

  // "Get Prime" of a rejection toast that stays on its page (translate, a
  // quota held by an earlier use, details not eligible).
  const getPrime = useCallback(
    ({
      featureId,
      networkId,
      afterPageExit,
      freeTrialReason = 'exhausted',
    }: {
      featureId: IPrimeFreeTrialFeatureId;
      networkId?: string;
      afterPageExit?: boolean;
      freeTrialReason?: 'exhausted' | 'notOpen';
    }) => {
      defaultLogger.prime.subscription.primeFreeTrialUpgradeClick({
        featureName: featureId,
        featureId,
      });
      openPrimeDashboard({
        featureId,
        networkId,
        freeTrialReason,
        afterPageExit,
      });
    },
    [openPrimeDashboard],
  );

  return { openPrimeDashboard, getPrime };
}
