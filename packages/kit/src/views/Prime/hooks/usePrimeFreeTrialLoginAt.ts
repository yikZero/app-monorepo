import { useCallback } from 'react';

import { shouldRunOneKeyIdAuthInExtExpandTab } from '@onekeyhq/kit/src/components/OneKeyAuth/extOneKeyIdAuthExpandTab';
import { useDevSettingsPersistAtom } from '@onekeyhq/kit-bg/src/states/jotai/atoms/devSettings';
import type {
  IPrimeFreeTrialFeatureId,
  IPrimeFreeTrialPublicConfig,
} from '@onekeyhq/shared/types/prime/primeFreeTrialTypes';

import { resolvePrimeFreeTrialLoginAt } from '../utils/primeFreeTrialLoginAt';

// Resolves the login timing of a free use with the dev settings override.
export function usePrimeFreeTrialLoginAtResolver() {
  const [devSettings] = useDevSettingsPersistAtom();
  const override = devSettings.enabled
    ? devSettings.settings?.primeFreeTrialLoginAt
    : undefined;
  return useCallback(
    ({
      featureId,
      config,
    }: {
      featureId: IPrimeFreeTrialFeatureId;
      config: IPrimeFreeTrialPublicConfig | undefined;
    }) =>
      resolvePrimeFreeTrialLoginAt({
        featureId,
        config,
        override,
        isExtPopup: shouldRunOneKeyIdAuthInExtExpandTab(),
      }),
    [override],
  );
}
