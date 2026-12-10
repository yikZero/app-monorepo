/* eslint-disable import-js/order, @typescript-eslint/no-require-imports */

// Metro entry for the Prime demo-video shell. Only the demo Metro config
// (apps/mobile/prime-demo/metro.config.js) routes the app's bundle request
// here; the wallet's apps/mobile/index.ts never references this directory.
//
// Mirrors the first steps of index.ts (runtime kind, lockdown, polyfills) but
// skips the `@onekeyhq/shared/src/polyfills` barrel: it pulls `../request`
// (fetch interceptors + storage), and the demo needs native fetch for the
// localhost fixture server. No background runtime, storage or Sentry start.

type IExpoModule = typeof import('expo');
type IRootModule = typeof import('./index');

(
  globalThis as typeof globalThis & {
    __ONEKEY_RUNTIME_KIND__?: 'main' | 'background';
  }
).__ONEKEY_RUNTIME_KIND__ = 'main';

// Global atoms read this snapshot as their starting value (kit-bg
// states/jotai/utils crossAtomBuilder); there is no background to sync them.
// The demo shows the new confirm page (developer setting "newConfirmLayout",
// #15046). Only this demo bundle sets it; the wallet's defaults are untouched.
(
  globalThis as typeof globalThis & {
    __ONEKEY_JOTAI_INIT_STATES__?: Record<string, unknown>;
  }
).__ONEKEY_JOTAI_INIT_STATES__ = {
  devSettingsPersistAtom: {
    enabled: true,
    settings: { newConfirmLayout: true },
  },
};

require('@onekeyhq/shared/src/polyfills/polyfillsPlatform');
require('@onekeyhq/shared/src/polyfills/reactCreateElementShim');
const { finishMobileLockdown } =
  require('../src/security/finishMobileLockdown') as typeof import('../src/security/finishMobileLockdown');
finishMobileLockdown('main');
const { markRuntimePolyfillsReady } =
  require('@onekeyhq/shared/src/polyfills/runtimeCapabilities') as typeof import('@onekeyhq/shared/src/polyfills/runtimeCapabilities');
markRuntimePolyfillsReady();

const { I18nManager } =
  require('react-native') as typeof import('react-native');
I18nManager.allowRTL(true);
const { registerRootComponent } = require('expo') as IExpoModule;
registerRootComponent((require('./index') as IRootModule).default);
