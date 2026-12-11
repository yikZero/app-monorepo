import { resolvePrimeDemoAssetPath } from '../../core/assetUris';
import {
  PrimeDemoFixtureLoadError,
  requireFixtureObject,
  requireFixtureString,
} from '../../core/fixture';

import { PRIME_DEMO_SCENE_PRIORITY_SUPPORT } from './types';

import type { IPrioritySupportDemoFixture } from './types';

const IMAGE_KEYS = new Set([
  'imageUrl',
  'imageDarkUrl',
  'logoUrl',
  'logoDarkUrl',
  'headerImageUrl',
  'headerImageDarkUrl',
]);

// Image fields name fixture-server assets; point them at this take's server.
function resolveImages(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(resolveImages);
  }
  if (!value || typeof value !== 'object') {
    return value;
  }
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [
      key,
      IMAGE_KEYS.has(key) && typeof item === 'string'
        ? resolvePrimeDemoAssetPath(item)
        : resolveImages(item),
    ]),
  );
}

function requireDelayMs(record: Record<string, unknown>, key: string) {
  const value = record[key];
  if (
    typeof value !== 'number' ||
    !Number.isFinite(value) ||
    value < 0 ||
    value > 30_000
  ) {
    throw new PrimeDemoFixtureLoadError(
      `Fixture ${key} must be a number between 0 and 30000`,
    );
  }
  return value;
}

function requireClock(record: Record<string, unknown>) {
  const value = requireFixtureString(record, 'clock');
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) {
    throw new PrimeDemoFixtureLoadError('Fixture clock must be "HH:MM"');
  }
  return value;
}

function requireArray(value: unknown, key: string): unknown[] {
  if (!Array.isArray(value)) {
    throw new PrimeDemoFixtureLoadError(`Fixture ${key} must be an array`);
  }
  return value;
}

export function parsePrioritySupportDemoFixture(
  record: Record<string, unknown>,
): IPrioritySupportDemoFixture {
  if (record.scene !== PRIME_DEMO_SCENE_PRIORITY_SUPPORT) {
    throw new PrimeDemoFixtureLoadError(
      `Fixture scene must be "${PRIME_DEMO_SCENE_PRIORITY_SUPPORT}"`,
    );
  }
  const home = requireFixtureObject(record.home, 'home');
  requireArray(home.articles, 'home.articles');
  const open = requireFixtureObject(record.open, 'open');
  requireArray(open.suggestions, 'open.suggestions');
  requireArray(open.initialParts, 'open.initialParts');
  requireFixtureObject(open.header, 'open.header');
  requireFixtureObject(open.appearance, 'open.appearance');
  const conversation = requireFixtureObject(
    record.conversation,
    'conversation',
  );
  requireFixtureString(conversation, 'id');
  requireFixtureString(conversation, 'title');
  requireFixtureObject(conversation.header, 'conversation.header');
  const reply = requireFixtureObject(record.reply, 'reply');
  requireFixtureString(reply, 'author');
  requireFixtureObject(reply.avatar, 'reply.avatar');
  const paragraphs = requireArray(reply.paragraphs, 'reply.paragraphs');
  if (
    !paragraphs.length ||
    paragraphs.some((item) => typeof item !== 'string' || !item.trim())
  ) {
    throw new PrimeDemoFixtureLoadError(
      'Fixture reply.paragraphs must be non-empty strings',
    );
  }
  return resolveImages({
    scene: PRIME_DEMO_SCENE_PRIORITY_SUPPORT,
    userId: requireFixtureString(record, 'userId'),
    email: requireFixtureString(record, 'email'),
    clock: requireClock(record),
    sendDelayMs: requireDelayMs(record, 'sendDelayMs'),
    replyDelayMs: requireDelayMs(record, 'replyDelayMs'),
    home,
    open,
    inbox:
      record.inbox === undefined ? [] : requireArray(record.inbox, 'inbox'),
    conversation,
    reply,
  }) as IPrioritySupportDemoFixture;
}
