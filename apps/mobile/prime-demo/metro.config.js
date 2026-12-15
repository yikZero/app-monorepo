/**
 * Metro config for the Prime demo-video shell. Used only by
 * `react-native start --config prime-demo/metro.config.js` (see
 * development/prime-demo/run.mjs); the wallet's own Metro never loads it.
 *
 * Wraps the app config and:
 * - serves apps/mobile/prime-demo/entry.ts for the app's main bundle request,
 * - swaps wallet services that would start the background runtime or touch
 *   persistent storage for in-memory stubs,
 * - keeps a separate transform cache namespace.
 */
const path = require('path');

const loadAppConfig = require('../metro.config');

const demoRoot = __dirname;
const stub = (name) => path.join(demoRoot, 'stubs', name);

const STUBS = {
  backgroundApiProxy: stub('backgroundApiProxy.ts'),
  appStorage: stub('appStorage.ts'),
  nativeAsyncStorageInstance: stub('nativeAsyncStorageInstance.ts'),
  DebugRenderTracker: stub('DebugRenderTracker.tsx'),
  intercomClient: stub('intercomClient.ts'),
  signGuardBorderBeam: stub('signGuardBorderBeam.tsx'),
};

function pickStub(moduleName, originModulePath) {
  if (
    // The support screens' messenger client: scenes answer for it with fixed
    // data, so the demo never boots Intercom or sends a message.
    moduleName === '@onekeyhq/kit/src/views/Intercom/client' ||
    moduleName === '@onekeyhq/kit/src/views/Intercom/client/index'
  ) {
    return STUBS.intercomClient;
  }
  if (
    // The checking button's light, behind a launch flag for the still shots;
    // the wrapper imports the product's own by its package path.
    moduleName === './SignGuardBorderBeam' &&
    originModulePath &&
    /[/\\]SignGuardFooter\.tsx$/.test(originModulePath)
  ) {
    return STUBS.signGuardBorderBeam;
  }
  if (
    moduleName === '@onekeyhq/kit/src/background/instance/backgroundApiProxy' ||
    moduleName.endsWith('/background/instance/backgroundApiProxy')
  ) {
    return STUBS.backgroundApiProxy;
  }
  if (
    moduleName === '@onekeyhq/shared/src/storage/appStorage' ||
    /(^|\/)appStorage$/.test(moduleName)
  ) {
    return STUBS.appStorage;
  }
  if (
    // The app config maps AsyncStorage onto the native-bg proxy; the demo has
    // no background runtime, so use the in-memory stub for both.
    moduleName === '@react-native-async-storage/async-storage' ||
    moduleName ===
      '@onekeyhq/shared/src/storage/instance/nativeAsyncStorageInstance' ||
    /(^|\/)nativeAsyncStorageInstance$/.test(moduleName)
  ) {
    return STUBS.nativeAsyncStorageInstance;
  }
  if (
    moduleName.endsWith('DebugRenderTracker') ||
    (moduleName.includes('DebugRenderTracker') &&
      originModulePath &&
      /[/\\]components[/\\]src[/\\]utils[/\\]index\.tsx?$/.test(
        originModulePath,
      ))
  ) {
    return STUBS.DebugRenderTracker;
  }
  return null;
}

// The native Debug app asks for `.expo/.virtual-metro-entry`, which the app
// config rewrites to the wallet entry. Point it at the demo entry instead.
const APP_ENTRY_RE = /^\/apps\/mobile\/index\.(bundle|map)(?=\?|$)/;
const DEMO_ENTRY = '/apps/mobile/prime-demo/entry.$1';

module.exports = async () => {
  const config = await (typeof loadAppConfig === 'function'
    ? loadAppConfig()
    : loadAppConfig);

  const prevResolveRequest = config.resolver.resolveRequest;
  config.resolver.resolveRequest = (context, moduleName, platform) => {
    if (typeof moduleName === 'string') {
      const filePath = pickStub(moduleName, context.originModulePath);
      if (filePath) {
        return { type: 'sourceFile', filePath };
      }
    }
    return prevResolveRequest(context, moduleName, platform);
  };

  const prevRewriteRequestUrl = config.server.rewriteRequestUrl;
  config.server.rewriteRequestUrl = (url) =>
    prevRewriteRequestUrl(url).replace(APP_ENTRY_RE, DEMO_ENTRY);

  config.cacheVersion = `${config.cacheVersion || 'default'}:prime-demo`;
  return config;
};
