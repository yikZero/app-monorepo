import type { IKeyOfIcons } from '@onekeyhq/components';
import type { IAllWalletAvatarImageNames } from '@onekeyhq/shared/src/utils/avatarUtils';
import type { INotificationPushSettings } from '@onekeyhq/shared/types/notification';

export const PRIME_DEMO_SCENE_NOTIFICATIONS = 'notifications';

export type INotificationsDemoWallet = {
  id: string;
  name: string;
  type: 'hd' | 'hw';
  avatar: IAllWalletAvatarImageNames;
  // Its switch on Manage. A wallet that is off keeps its accounts selected.
  enabled: boolean;
  accounts: { name: string; idHash: string }[];
};

export type INotificationsDemoMessage = {
  id: string;
  // Only in the list once this wallet's switch is on; unread then.
  arrivesWithWallet?: string;
  ageSeconds: number;
  icon: IKeyOfIcons;
  title: string;
  content: string;
};

export type INotificationsDemoFixture = {
  scene: typeof PRIME_DEMO_SCENE_NOTIFICATIONS;
  userId: string;
  settings: INotificationPushSettings & { maxAccount: number };
  wallets: INotificationsDemoWallet[];
  notifications: INotificationsDemoMessage[];
};
