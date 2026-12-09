import { EPrimeFeatures } from '@onekeyhq/shared/src/routes/prime';
import type { IPrimeFreeTrialPublicConfig } from '@onekeyhq/shared/types/prime/primeFreeTrialTypes';

import {
  PRIME_FREE_TRIAL_DEFAULT_LOGIN_AT,
  resolvePrimeFreeTrialLoginAt,
} from './primeFreeTrialLoginAt';

const config = (
  loginAt?: IPrimeFreeTrialPublicConfig['loginAt'],
): IPrimeFreeTrialPublicConfig => ({
  enabled: true,
  features: [],
  ...(loginAt ? { loginAt } : {}),
});

describe('resolvePrimeFreeTrialLoginAt', () => {
  it('defers the login to the last step without a server value', () => {
    expect(PRIME_FREE_TRIAL_DEFAULT_LOGIN_AT).toBe('execution');
    for (const value of [undefined, config()]) {
      expect(
        resolvePrimeFreeTrialLoginAt({
          featureId: EPrimeFeatures.BulkSend,
          config: value,
          isExtPopup: false,
        }),
      ).toBe('execution');
    }
  });

  it('follows the server', () => {
    expect(
      resolvePrimeFreeTrialLoginAt({
        featureId: EPrimeFeatures.BulkSend,
        config: config('entry'),
        override: 'remote',
        isExtPopup: false,
      }),
    ).toBe('entry');
  });

  it('lets the dev setting win over the server', () => {
    expect(
      resolvePrimeFreeTrialLoginAt({
        featureId: EPrimeFeatures.BulkSend,
        config: config('entry'),
        override: 'execution',
        isExtPopup: false,
      }),
    ).toBe('execution');
    expect(
      resolvePrimeFreeTrialLoginAt({
        featureId: EPrimeFeatures.BulkSend,
        config: config('execution'),
        override: 'entry',
        isExtPopup: false,
      }),
    ).toBe('entry');
  });

  it('keeps the entry login of bulk revoke in the extension popup only', () => {
    expect(
      resolvePrimeFreeTrialLoginAt({
        featureId: EPrimeFeatures.BulkRevoke,
        config: config('execution'),
        override: 'execution',
        isExtPopup: true,
      }),
    ).toBe('entry');
    expect(
      resolvePrimeFreeTrialLoginAt({
        featureId: EPrimeFeatures.BulkRevoke,
        config: config(),
        isExtPopup: false,
      }),
    ).toBe('execution');
    expect(
      resolvePrimeFreeTrialLoginAt({
        featureId: EPrimeFeatures.BulkCopyAddresses,
        config: config(),
        isExtPopup: true,
      }),
    ).toBe('execution');
  });
});
