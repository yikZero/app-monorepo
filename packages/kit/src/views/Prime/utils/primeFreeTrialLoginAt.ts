import { EPrimeFeatures } from '@onekeyhq/shared/src/routes/prime';
import type {
  IPrimeFreeTrialFeatureId,
  IPrimeFreeTrialLoginStage,
  IPrimeFreeTrialPublicConfig,
} from '@onekeyhq/shared/types/prime/primeFreeTrialTypes';

// Used when the server's free-trial config has no `loginAt` (or is unknown):
// a logged-out user tries the feature first and logs in at its last step.
export const PRIME_FREE_TRIAL_DEFAULT_LOGIN_AT: IPrimeFreeTrialLoginStage =
  'execution';

export type IPrimeFreeTrialLoginAtOverride =
  | 'remote'
  | IPrimeFreeTrialLoginStage
  | undefined;

// Where a logged-out user logs in to a free use of `featureId`.
// - Dev settings may force either flow for QA.
// - Otherwise the server's config decides, then the default.
// - Extension popup, bulk revoke: the popup hands the login off to the
//   expand tab, and the revoke page has no continuation there, so a login at
//   its last step would drop the approvals the user picked. It keeps the
//   login on the entry.
export function resolvePrimeFreeTrialLoginAt({
  featureId,
  config,
  override,
  isExtPopup,
}: {
  featureId: IPrimeFreeTrialFeatureId;
  config: IPrimeFreeTrialPublicConfig | undefined;
  override?: IPrimeFreeTrialLoginAtOverride;
  isExtPopup: boolean;
}): IPrimeFreeTrialLoginStage {
  if (isExtPopup && featureId === EPrimeFeatures.BulkRevoke) {
    return 'entry';
  }
  if (override === 'entry' || override === 'execution') {
    return override;
  }
  return config?.loginAt ?? PRIME_FREE_TRIAL_DEFAULT_LOGIN_AT;
}
