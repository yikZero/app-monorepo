import { createContext } from 'react';

import type { IPrioritySupportDemoFixture } from './types';

// The scene's fixture and key for the pages inside the support navigator,
// which only get the product's own route params.
export const PrioritySupportDemoContext = createContext<
  { fixture: IPrioritySupportDemoFixture; sceneKey: string } | undefined
>(undefined);
