import { useCallback, useState } from 'react';

import { useIntl } from 'react-intl';

import { Button, Dialog, Empty, YStack } from '@onekeyhq/components';
import useAppNavigation from '@onekeyhq/kit/src/hooks/useAppNavigation';
import { ETranslations } from '@onekeyhq/shared/src/locale';
import {
  EAccountManagerStacksRoutes,
  EModalRoutes,
} from '@onekeyhq/shared/src/routes';
import { EAccountSelectorSceneName } from '@onekeyhq/shared/types';

import { ReferFriendsTestIDs } from '../../testIDs';

export function AllWalletsBoundEmpty() {
  const intl = useIntl();
  const navigation = useAppNavigation();

  return (
    <>
      <YStack flex={1} jc="center" ai="center" py="$10">
        <Empty
          icon="WalletOutline"
          title={intl.formatMessage({
            id: ETranslations.referral_apply_code_no_wallet,
          })}
          description={intl.formatMessage({
            id: ETranslations.referral_apply_code_all_bound,
          })}
        />
        <Button
          testID="refer-friends-navigation-btn"
          mt="$5"
          onPress={() => {
            navigation.pushModal(EModalRoutes.AccountManagerStacks, {
              screen: EAccountManagerStacksRoutes.AccountSelectorStack,
              params: {
                num: 0,
                sceneName: EAccountSelectorSceneName.home,
                sceneUrl: '',
                editable: true,
              },
            });
          }}
        >
          {intl.formatMessage({ id: ETranslations.global_create_wallet })}
        </Button>
      </YStack>
      <Dialog.Footer showConfirmButton={false} showCancelButton={false} />
    </>
  );
}

// The wallet list, or a wallet's account, could not be read and nothing
// left can bind: the wallet left out may be one that can, so this offers a
// retry rather than "no wallet" or "all bound".
export function WalletsLoadFailedEmpty({
  onRetry,
}: {
  onRetry: () => Promise<unknown>;
}) {
  const intl = useIntl();
  const [isRetrying, setIsRetrying] = useState(false);
  const handleRetry = useCallback(async () => {
    setIsRetrying(true);
    try {
      await onRetry();
    } finally {
      setIsRetrying(false);
    }
  }, [onRetry]);

  return (
    <>
      <YStack flex={1} jc="center" ai="center" py="$10">
        <Empty
          icon="WalletOutline"
          title={intl.formatMessage({
            id: ETranslations.referral_accept_invite_wallets_load_failed__msg,
          })}
        />
        <Button
          testID={ReferFriendsTestIDs.walletsLoadFailedRetryBtn}
          mt="$5"
          loading={isRetrying}
          onPress={handleRetry}
        >
          {intl.formatMessage({ id: ETranslations.global_retry })}
        </Button>
      </YStack>
      <Dialog.Footer showConfirmButton={false} showCancelButton={false} />
    </>
  );
}

export function AllWalletsUnavailableEmpty() {
  const intl = useIntl();
  const navigation = useAppNavigation();

  return (
    <>
      <YStack flex={1} jc="center" ai="center" py="$10">
        <Empty
          icon="WalletOutline"
          title={intl.formatMessage({
            id: ETranslations.referral_apply_code_no_wallet,
          })}
          description={intl.formatMessage({
            id: ETranslations.referral_not_applicable_desc,
          })}
        />
        <Button
          testID={ReferFriendsTestIDs.allWalletsUnavailableCreateWalletBtn}
          mt="$5"
          onPress={() => {
            navigation.pushModal(EModalRoutes.AccountManagerStacks, {
              screen: EAccountManagerStacksRoutes.AccountSelectorStack,
              params: {
                num: 0,
                sceneName: EAccountSelectorSceneName.home,
                sceneUrl: '',
                editable: true,
              },
            });
          }}
        >
          {intl.formatMessage({ id: ETranslations.global_create_wallet })}
        </Button>
      </YStack>
      <Dialog.Footer showConfirmButton={false} showCancelButton={false} />
    </>
  );
}
