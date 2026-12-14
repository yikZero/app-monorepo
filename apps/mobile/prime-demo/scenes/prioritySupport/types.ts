import type {
  IIntercomAvatar,
  IIntercomConversation,
  IIntercomHeader,
  IIntercomHome,
  IIntercomOpen,
} from '@onekeyhq/shared/src/modules3rdParty/intercom/messengerTypes';

export const PRIME_DEMO_SCENE_PRIORITY_SUPPORT = 'priority-support';

// Fixed answers for the product support screens (PR #15142). Shapes are the
// messenger client's own (messengerTypes.ts); image fields may name a
// fixture-server asset ("/assets/onekey-support.png").
export type IPrioritySupportDemoFixture = {
  scene: typeof PRIME_DEMO_SCENE_PRIORITY_SUPPORT;
  // The signed-in OneKey ID the support route belongs to; Prime is active.
  userId: string;
  email: string;
  // Wall-clock time ("HH:MM", today) the messages carry, matching the
  // simulator's status bar override.
  clock: string;
  // How long "sending" shows before the conversation exists.
  sendDelayMs: number;
  // How long after the message the fixed reply arrives.
  replyDelayMs: number;
  home: IIntercomHome;
  open: IIntercomOpen;
  inbox: IIntercomConversation[];
  conversation: {
    id: string;
    title: string;
    header: IIntercomHeader;
    placeholder?: string;
  };
  reply: {
    author: string;
    avatar: IIntercomAvatar;
    // Paragraphs of plain text; each becomes one paragraph block.
    paragraphs: string[];
  };
};
