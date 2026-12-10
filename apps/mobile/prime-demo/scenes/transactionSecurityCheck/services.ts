import { cloneDeep } from 'lodash';

import accountUtils from '@onekeyhq/shared/src/utils/accountUtils';
import { resolveTransactionSecurityServerResult } from '@onekeyhq/shared/src/utils/transactionSecurityUtils';
import type { IParseMessageResp } from '@onekeyhq/shared/types/signatureConfirm';

import { resolvePrimeDemoAssetPath } from '../../core/assetUris';
import { reportPrimeDemoMarker } from '../../core/reportMarker';
import { setPrimeDemoServiceOverrides } from '../../stubs/backgroundApiProxy';

import { TRANSACTION_SECURITY_DEMO_ACCOUNT_ID } from './types';

import type { ITransactionSecurityDemoFixture } from './types';

function sleep(ms: number) {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

// After React has committed the result and the frame after it is drawn.
function afterNextPaint() {
  return new Promise<void>((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });
}

function withLocalAssets(parse: IParseMessageResp): IParseMessageResp {
  const copy = cloneDeep(parse);
  for (const component of copy.display?.components ?? []) {
    const info = (component as { token?: { info?: { logoURI?: string } } })
      .token?.info;
    if (info?.logoURI) {
      info.logoURI = resolvePrimeDemoAssetPath(info.logoURI);
    }
  }
  return copy;
}

// The real MessageConfirm page asks the background for these; the demo has no
// background, so the scene answers from its fixture. Nothing here signs,
// broadcasts or calls a server.
export function installTransactionSecurityDemoServices({
  fixture,
  sceneKey,
}: {
  fixture: ITransactionSecurityDemoFixture;
  sceneKey: string;
}) {
  const startedAt = globalThis.performance.now();
  const [walletName, accountName] = fixture.accountLabel
    .split('/')
    .map((part) => part.trim());
  const account = {
    id: TRANSACTION_SECURITY_DEMO_ACCOUNT_ID,
    walletId: accountUtils.getWalletIdFromAccountId({
      accountId: TRANSACTION_SECURITY_DEMO_ACCOUNT_ID,
    }),
    walletName,
    name: accountName,
  };
  const parse = withLocalAssets(fixture.signatureParse);
  let checkCount = 0;
  setPrimeDemoServiceOverrides({
    serviceAccount: {
      getAccountAddressForApi: async () => fixture.accountAddress,
      getAccount: async () => ({
        id: account.id,
        name: account.name,
        address: fixture.accountAddress,
        addressDetail: {
          address: fixture.accountAddress,
          displayAddress: fixture.accountAddress,
        },
      }),
      getWallet: async () => ({
        id: account.walletId,
        name: account.walletName,
        type: 'hd',
        backuped: true,
      }),
      getAccountAddressType: async () => ({}),
    },
    serviceNetwork: {
      isCustomNetwork: async () => false,
    },
    serviceDiscovery: {
      checkUrlSecurity: async () => fixture.siteSecurity,
    },
    servicePrime: {
      getLocalUserInfo: async () => ({
        isLoggedIn: true,
        isLoggedInOnServer: true,
        primeSubscription: { isActive: true },
      }),
    },
    serviceSignatureConfirm: {
      parseMessage: async () => cloneDeep(parse),
      checkTransactionSecurity: async () => {
        checkCount += 1;
        const isFirst = checkCount === 1;
        if (isFirst) {
          reportPrimeDemoMarker({
            name: 'securityPending',
            tMs: globalThis.performance.now() - startedAt,
            sceneKey,
            extra: { fake: true, liveBackend: false },
          });
        }
        await sleep(fixture.scanDelayMs);
        const result = resolveTransactionSecurityServerResult(
          fixture.securityResponse,
        );
        if (isFirst) {
          void afterNextPaint().then(() => {
            reportPrimeDemoMarker({
              name: 'securityResultReady',
              tMs: globalThis.performance.now() - startedAt,
              sceneKey,
              extra: {
                level: fixture.securityResponse.level,
                code: fixture.securityResponse.detail?.code,
                fake: true,
                liveBackend: false,
              },
            });
          });
        }
        return result;
      },
    },
  });
}
