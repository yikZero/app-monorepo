import { OneKeyLocalError } from '@onekeyhq/shared/src/errors';
import type {
  IIntercomHome,
  IIntercomInbox,
  IIntercomMessengerSession,
  IIntercomNotification,
  IIntercomOpen,
} from '@onekeyhq/shared/src/modules3rdParty/intercom/messengerTypes';

// Stands in for packages/kit/src/views/Intercom/client in the demo bundle
// (prime-demo/metro.config.js). The support screens stay the product's; the
// session they talk to is a fixture-backed one a scene installs with
// setPrimeDemoIntercomSession. Nothing here opens a network connection, boots
// Intercom or sends a message.

type IIntercomResponses = {
  inbox: IIntercomInbox;
  open: IIntercomOpen;
  home: IIntercomHome;
};

let session: IIntercomMessengerSession | undefined;
let sessionUserId: string | null | undefined;
let sessionGeneration = 0;
let responses: Partial<IIntercomResponses> = {};
const sessionListeners = new Set<() => void>();
const unreadListeners = new Set<() => void>();
const notificationListeners = new Set<() => void>();

function notify(listeners: Set<() => void>) {
  listeners.forEach((listener) => listener());
}

// A new take starts with a new session and no cached answers, like the app
// retiring a client: every mounted support screen remounts.
export function setPrimeDemoIntercomSession(
  next: IIntercomMessengerSession | undefined,
  userId: string | null,
) {
  session = next;
  sessionUserId = userId;
  responses = {};
  sessionGeneration += 1;
  notify(sessionListeners);
  notify(unreadListeners);
}

export const getIntercomSessionGeneration = () => sessionGeneration;
export const subscribeToIntercomSessionGeneration = (listener: () => void) => {
  sessionListeners.add(listener);
  return () => {
    sessionListeners.delete(listener);
  };
};

export const getIntercomUnreadCount = () => 0;
export const isIntercomUnreadCountKnown = () => true;
export const getIntercomUnreadOwner = () => sessionUserId ?? undefined;
export const subscribeToIntercomUnreadCount = (listener: () => void) => {
  unreadListeners.add(listener);
  return () => {
    unreadListeners.delete(listener);
  };
};

export const getIntercomNotification = (): IIntercomNotification | undefined =>
  undefined;
export const subscribeToIntercomNotifications = (listener: () => void) => {
  notificationListeners.add(listener);
  return () => {
    notificationListeners.delete(listener);
  };
};
export function dismissIntercomNotification(_id: string) {}
export async function openIntercomNotification(_id: string) {}
export function refreshIntercomNotifications(_conversationId?: string) {}
export async function initIntercom() {}
export async function startIntercomBackgroundPolling() {}
export function setIntercomInAppMessageVisibility(_value: boolean) {}
export async function syncIntercomLockState() {}
// The demo opens support screens itself; a product entry point must not
// reach the real messenger.
export async function showIntercom(_params?: unknown) {}

export async function createIntercomMessengerSession(
  expectedUserId: string | null,
  _context?: { requestId?: string },
) {
  if (!session || sessionUserId !== expectedUserId) {
    throw new OneKeyLocalError('Prime demo support session is not installed');
  }
  return session;
}

export function peekIntercomMessengerSession(expectedUserId: string | null) {
  return sessionUserId === expectedUserId ? session : undefined;
}

export function getIntercomResponseCache<K extends keyof IIntercomResponses>(
  owner: IIntercomMessengerSession | undefined,
  key: K,
) {
  if (!owner) return undefined;
  const live = () => owner === session;
  return {
    read: () =>
      live() ? (responses[key] as IIntercomResponses[K]) : undefined,
    save: (data: IIntercomResponses[K]) => {
      if (live()) responses[key] = data;
    },
  };
}
