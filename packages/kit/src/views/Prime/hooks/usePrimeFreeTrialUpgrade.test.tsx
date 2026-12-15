/** @jest-environment jsdom */

import { StackActions } from '@react-navigation/native';
import { renderHook } from '@testing-library/react';

import { EModalRoutes, ERootRoutes } from '@onekeyhq/shared/src/routes';
import { EPrimeFeatures, EPrimePages } from '@onekeyhq/shared/src/routes/prime';

import { usePrimeFreeTrialUpgrade } from './usePrimeFreeTrialUpgrade';

const mockPushModal = jest.fn();
const mockPushFullModal = jest.fn();
const mockRootNavigate = jest.fn();
const mockRootDispatch = jest.fn();
let mockRootRoutes: { name: string }[] = [];
let mockIsNative = true;

jest.mock('@onekeyhq/kit/src/hooks/useAppNavigation', () => ({
  __esModule: true,
  default: () => ({
    pushModal: mockPushModal,
    pushFullModal: mockPushFullModal,
  }),
}));

jest.mock('@onekeyhq/components', () => ({
  rootNavigationRef: {
    current: {
      getRootState: () => ({ routes: mockRootRoutes }),
      navigate: (...args: unknown[]) => mockRootNavigate(...args) as unknown,
      dispatch: (...args: unknown[]) => mockRootDispatch(...args) as unknown,
    },
  },
}));

jest.mock('@onekeyhq/shared/src/platformEnv', () => ({
  __esModule: true,
  default: {
    get isNative() {
      return mockIsNative;
    },
  },
}));

jest.mock('@onekeyhq/shared/src/logger/logger', () => ({
  defaultLogger: {
    prime: { subscription: { primeFreeTrialUpgradeClick: jest.fn() } },
  },
}));

const dashboardRoute = {
  screen: EPrimePages.PrimeDashboard,
  params: {
    fromFeature: EPrimeFeatures.BulkRevoke,
    networkId: undefined,
    freeTrialReason: 'entryHint',
  },
};

function openDashboard() {
  const { result } = renderHook(() => usePrimeFreeTrialUpgrade());
  result.current.openPrimeDashboard({
    featureId: EPrimeFeatures.BulkRevoke,
    freeTrialReason: 'entryHint',
  });
}

describe('usePrimeFreeTrialUpgrade.openPrimeDashboard', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockIsNative = true;
    mockRootRoutes = [{ name: ERootRoutes.Main }];
  });

  it('opens the full screen dashboard from a tab page', () => {
    openDashboard();

    expect(mockPushFullModal).toHaveBeenCalledWith(
      EModalRoutes.PrimeModal,
      dashboardRoute,
    );
    expect(mockPushModal).not.toHaveBeenCalled();
  });

  it('joins the open modal stack on native', () => {
    mockRootRoutes = [{ name: ERootRoutes.Main }, { name: ERootRoutes.Modal }];

    openDashboard();

    expect(mockPushModal).toHaveBeenCalledWith(
      EModalRoutes.PrimeModal,
      dashboardRoute,
    );
    expect(mockPushFullModal).not.toHaveBeenCalled();
  });

  it('keeps the full screen dashboard over a modal off native', () => {
    mockIsNative = false;
    mockRootRoutes = [{ name: ERootRoutes.Main }, { name: ERootRoutes.Modal }];

    openDashboard();

    expect(mockPushFullModal).toHaveBeenCalledTimes(1);
    expect(mockPushModal).not.toHaveBeenCalled();
  });

  describe('after the page exited', () => {
    const rootRoute = {
      screen: EModalRoutes.PrimeModal,
      params: {
        screen: EPrimePages.PrimeDashboard,
        params: {
          fromFeature: EPrimeFeatures.BulkRevoke,
          networkId: undefined,
          freeTrialReason: undefined,
        },
      },
    };

    function openAfterPageExit() {
      const { result } = renderHook(() => usePrimeFreeTrialUpgrade());
      result.current.openPrimeDashboard({
        featureId: EPrimeFeatures.BulkRevoke,
        afterPageExit: true,
      });
    }

    it('opens the full screen dashboard from the root', () => {
      openAfterPageExit();

      expect(mockRootNavigate).toHaveBeenCalledWith(
        ERootRoutes.iOSFullScreen,
        rootRoute,
      );
      expect(mockRootDispatch).not.toHaveBeenCalled();
      expect(mockPushModal).not.toHaveBeenCalled();
      expect(mockPushFullModal).not.toHaveBeenCalled();
    });

    it('pushes a modal when a modal is still open on native', () => {
      mockRootRoutes = [
        { name: ERootRoutes.Main },
        { name: ERootRoutes.Modal },
      ];

      openAfterPageExit();

      expect(mockRootDispatch).toHaveBeenCalledWith(
        StackActions.push(ERootRoutes.Modal, rootRoute),
      );
      expect(mockRootNavigate).not.toHaveBeenCalled();
    });
  });
});
