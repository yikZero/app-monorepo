import {
  PrimeDemoFixtureLoadError,
  requireFixtureObject,
  requireFixtureString,
} from '../../core/fixture';

import { PRIME_DEMO_SCENE_NOTIFICATIONS } from './types';

import type { INotificationsDemoFixture } from './types';

function requireRecords(record: Record<string, unknown>, key: string) {
  const value = record[key];
  if (!Array.isArray(value) || !value.length) {
    throw new PrimeDemoFixtureLoadError(
      `Fixture ${key} must be a non-empty array`,
    );
  }
  return value.map((item, index) =>
    requireFixtureObject(item, `${key}[${index}]`),
  );
}

export function parseNotificationsDemoFixture(
  record: Record<string, unknown>,
): INotificationsDemoFixture {
  if (record.scene !== PRIME_DEMO_SCENE_NOTIFICATIONS) {
    throw new PrimeDemoFixtureLoadError(
      `Fixture scene must be "${PRIME_DEMO_SCENE_NOTIFICATIONS}"`,
    );
  }
  requireFixtureString(record, 'userId');
  const settings = requireFixtureObject(record.settings, 'settings');
  if (typeof settings.maxAccount !== 'number') {
    throw new PrimeDemoFixtureLoadError(
      'Fixture settings.maxAccount must be a number',
    );
  }
  for (const wallet of requireRecords(record, 'wallets')) {
    ['id', 'name', 'type', 'avatar'].forEach((key) =>
      requireFixtureString(wallet, key),
    );
    requireRecords(wallet, 'accounts').forEach((account) => {
      requireFixtureString(account, 'name');
      requireFixtureString(account, 'idHash');
    });
  }
  for (const message of requireRecords(record, 'notifications')) {
    ['id', 'icon', 'title', 'content'].forEach((key) =>
      requireFixtureString(message, key),
    );
    if (typeof message.ageSeconds !== 'number') {
      throw new PrimeDemoFixtureLoadError(
        'Fixture notifications[].ageSeconds must be a number',
      );
    }
  }
  return record as INotificationsDemoFixture;
}
