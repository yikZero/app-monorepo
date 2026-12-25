import { notificationsScene } from './notifications';
import { prioritySupportScene } from './prioritySupport';
import { transactionSecurityCheckScene } from './transactionSecurityCheck';

import type { IPrimeDemoScene } from './types';

// Register new scenes here. See development/prime-demo/NEW_VIDEO.md.
export const PRIME_DEMO_SCENES: IPrimeDemoScene[] = [
  transactionSecurityCheckScene,
  prioritySupportScene,
  notificationsScene,
];

export function findPrimeDemoScene(id: unknown) {
  return PRIME_DEMO_SCENES.find((scene) => scene.id === id);
}
