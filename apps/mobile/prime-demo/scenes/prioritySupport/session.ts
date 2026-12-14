import { OneKeyLocalError } from '@onekeyhq/shared/src/errors';
import {
  EAppEventBusNames,
  appEventBus,
} from '@onekeyhq/shared/src/eventBus/appEventBus';
import type {
  IIntercomConversation,
  IIntercomMessengerSession,
  IIntercomOutgoingMessage,
  IIntercomPart,
} from '@onekeyhq/shared/src/modules3rdParty/intercom/messengerTypes';

import { reportPrimeDemoMarker } from '../../core/reportMarker';

import type { IPrioritySupportDemoFixture } from './types';

function wait(ms: number) {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

// Seconds since epoch for today at the fixture's clock time.
export function demoTimestamp(clock: string, offsetSeconds = 0) {
  const [hours, minutes] = clock.split(':').map(Number);
  const date = new Date();
  date.setHours(hours, minutes, 0, 0);
  return Math.floor(date.getTime() / 1000) + offsetSeconds;
}

function escapeHtml(text: string) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// A messenger session answered from the fixture, for the product support
// screens (see stubs/intercomClient.ts). The one write the video makes,
// starting a conversation, stays in memory; the fixed reply arrives after
// replyDelayMs and is announced the way a push would be
// (SupportConversationUpdated), so the open conversation refreshes itself.
export function createPrioritySupportDemoSession({
  fixture,
  sceneKey,
  onHomeAnswered,
}: {
  fixture: IPrioritySupportDemoFixture;
  sceneKey: string;
  // Support Home has asked for its content (home, composer and inbox reads).
  onHomeAnswered?: () => void;
}): IIntercomMessengerSession {
  let conversation: IIntercomConversation | undefined;
  let replyQueued = false;
  let replyReported = false;
  const marker = (name: string, extra?: Record<string, unknown>) =>
    reportPrimeDemoMarker({ name, tMs: 0, sceneKey, extra });

  const userPart = (
    message: IIntercomOutgoingMessage,
    createdAt: number,
  ): IIntercomPart => ({
    id: `demo-part-${message.clientId}`,
    clientId: message.clientId,
    createdAt,
    isAdmin: false,
    author: fixture.email,
    blocks: message.blocks,
    replies: [],
    hasUnsupportedContent: false,
  });

  const queueReply = (id: string) => {
    if (replyQueued) {
      return;
    }
    replyQueued = true;
    setTimeout(() => {
      if (!conversation || conversation.id !== id) {
        return;
      }
      conversation = {
        ...conversation,
        updatedAt: demoTimestamp(fixture.clock, 20),
        parts: [
          ...conversation.parts,
          {
            id: 'demo-part-reply',
            createdAt: demoTimestamp(fixture.clock, 20),
            isAdmin: true,
            author: fixture.reply.author,
            avatar: fixture.reply.avatar,
            blocks: fixture.reply.paragraphs.map((text) => ({
              type: 'paragraph',
              text: escapeHtml(text),
            })),
            replies: [],
            hasUnsupportedContent: false,
          },
        ],
      };
      appEventBus.emit(EAppEventBusNames.SupportConversationUpdated, {
        conversationId: id,
      });
    }, fixture.replyDelayMs);
  };

  const requireConversation = (id: string) => {
    if (!conversation || conversation.id !== id) {
      throw new OneKeyLocalError('Prime demo conversation not found');
    }
    return conversation;
  };

  return {
    listConversations: async () => ({
      conversations: conversation
        ? [conversation, ...fixture.inbox]
        : fixture.inbox,
      hasMore: false,
    }),
    getConversation: async (id) => {
      const current = requireConversation(id);
      if (!replyReported && current.parts.some((part) => part.isAdmin)) {
        replyReported = true;
        marker('supportReplyDelivered', { conversationId: id });
      }
      return current;
    },
    getHome: async () => {
      onHomeAnswered?.();
      return fixture.home;
    },
    getOpen: async () => fixture.open,
    createConversation: async ({ message }) => {
      await wait(fixture.sendDelayMs);
      const createdAt = demoTimestamp(fixture.clock);
      conversation = {
        id: fixture.conversation.id,
        title: fixture.conversation.title,
        read: true,
        updatedAt: createdAt,
        parts: [userPart(message, createdAt)],
        canReply: true,
        repliesBlocked: false,
        placeholder: fixture.conversation.placeholder,
        header: fixture.conversation.header,
      };
      marker('supportMessageSent', { conversationId: conversation.id });
      queueReply(conversation.id);
      return conversation;
    },
    reply: async (id, message) => {
      const current = requireConversation(id);
      const part = userPart(message, demoTimestamp(fixture.clock, 40));
      conversation = { ...current, parts: [...current.parts, part] };
      return part;
    },
    quickReply: async (id, reply) => {
      const current = requireConversation(id);
      const part = userPart(
        {
          clientId: reply.clientId,
          blocks: [{ type: 'paragraph', text: escapeHtml(reply.text) }],
        },
        demoTimestamp(fixture.clock, 40),
      );
      conversation = { ...current, parts: [...current.parts, part] };
      return part;
    },
    submitForm: async () => {
      throw new OneKeyLocalError('Prime demo has no support forms');
    },
    markRead: async () => {},
    refreshUnread: async () => {},
    searchArticles: async (phrase) => {
      const query = phrase.trim().toLowerCase();
      return fixture.home.articles.filter((article) =>
        article.title.toLowerCase().includes(query),
      );
    },
    getUploadMetadata: async () => {
      throw new OneKeyLocalError('Prime demo does not upload images');
    },
    assertCurrent: async () => {},
  };
}
