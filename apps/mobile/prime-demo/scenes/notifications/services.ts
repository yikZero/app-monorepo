import type { IDBWallet } from '@onekeyhq/kit-bg/src/dbs/local/types';
import { SimpleDbEntityNotificationSettings } from '@onekeyhq/kit-bg/src/dbs/simple/entity/SimpleDbEntityNotificationSettings';
import type { IAccountActivityNotificationSettings } from '@onekeyhq/kit-bg/src/dbs/simple/entity/SimpleDbEntityNotificationSettings';
import { ENotificationPushTopicTypes } from '@onekeyhq/shared/types/notification';
import type { INotificationPushMessageListItem } from '@onekeyhq/shared/types/notification';

import { setPrimeDemoServiceOverrides } from '../../stubs/backgroundApiProxy';

import type {
  INotificationsDemoFixture,
  INotificationsDemoWallet,
} from './types';

const accountId = (wallet: INotificationsDemoWallet, index: number) =>
  `${wallet.id}--${index}`;

function toDbWallet(wallet: INotificationsDemoWallet) {
  return {
    id: wallet.id,
    name: wallet.name,
    type: wallet.type,
    backuped: true,
    avatarInfo: { img: wallet.avatar },
    accounts: [],
    nextIds: {},
    walletNo: 1,
    dbIndexedAccounts: wallet.accounts.map((account, index) => ({
      id: accountId(wallet, index),
      walletId: wallet.id,
      index,
      name: account.name,
      idHash: account.idHash,
    })),
  } as unknown as IDBWallet;
}

function toAccountActivity(
  wallets: INotificationsDemoWallet[],
): IAccountActivityNotificationSettings {
  return Object.fromEntries(
    wallets.map((wallet) => [
      wallet.id,
      {
        enabled: wallet.enabled,
        accounts: Object.fromEntries(
          wallet.accounts.map((_, index) => [
            accountId(wallet, index),
            { enabled: true },
          ]),
        ),
      },
    ]),
  );
}

// What the notification pages ask the background for. The switches and counts
// go through the product's own settings entity (on the demo's in-memory
// storage); only the wallets, server settings and messages are the fixture's.
export async function installNotificationsDemoServices({
  fixture,
  onSettingsSaved,
  onMessageArrived,
}: {
  fixture: INotificationsDemoFixture;
  // As ServiceNotification does: the pages re-read the count after it.
  onSettingsSaved: () => void;
  onMessageArrived: () => void;
}) {
  const db = new SimpleDbEntityNotificationSettings();
  await db.saveAccountActivityNotificationSettings(
    toAccountActivity(fixture.wallets),
  );
  const arrived = async () => {
    const activity = (await db.getRawData())?.accountActivity;
    return fixture.notifications.filter(
      ({ arrivesWithWallet }) =>
        !arrivesWithWallet || activity?.[arrivesWithWallet]?.enabled,
    );
  };
  let shownCount = (await arrived()).length;

  setPrimeDemoServiceOverrides({
    'simpleDb.notificationSettings': {
      getRawData: () => db.getRawData(),
      getEnabledAccountCount: () => db.getEnabledAccountCount(),
    },
    serviceNotification: {
      fetchServerNotificationSettings: async () => fixture.settings,
      getNotificationWalletsWithAccounts: async () =>
        fixture.wallets.map(toDbWallet),
      saveAccountActivityNotificationSettings: async (settings) => {
        await db.saveAccountActivityNotificationSettings(settings);
        onSettingsSaved();
      },
      // Leaving Manage registers the new accounts, and the server starts
      // sending for them. An open list shows a new message one refresh late
      // (it paints its cache first), so there are two: the list then shows
      // what it does when opened anew.
      registerClientWithOverrideAllAccounts: async () => {
        const { length } = await arrived();
        if (length > shownCount) {
          shownCount = length;
          onMessageArrived();
          setTimeout(onMessageArrived, 500);
        }
      },
      fetchMessageList: async () =>
        (await arrived()).map(
          (message) =>
            ({
              msgId: message.id,
              topicType: ENotificationPushTopicTypes.accountActivity,
              icon: message.icon,
              readed: !message.arrivesWithWallet,
              createdAt: new Date(
                Date.now() - message.ageSeconds * 1000,
              ).toISOString(),
              body: { title: message.title, content: message.content },
            }) as unknown as INotificationPushMessageListItem,
        ),
    },
  });
}
