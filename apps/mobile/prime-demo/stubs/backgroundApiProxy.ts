type IAsyncFn = (...args: any[]) => Promise<unknown>;

// A scene answers the service calls its real pages make (parse, security
// checks, Prime status) with its fixture. Looked up on every call, so a scene
// can set them right before it opens the page.
let sceneOverrides: Record<string, Record<string, IAsyncFn>> = {};

export function setPrimeDemoServiceOverrides(
  overrides: Record<string, Record<string, IAsyncFn>>,
) {
  sceneOverrides = overrides;
}

function asyncEmpty(..._args: unknown[]) {
  return Promise.resolve(undefined);
}

function createService(
  overrides: Record<string, IAsyncFn> = {},
  serviceName?: string,
) {
  return new Proxy(overrides, {
    get(target, prop) {
      const sceneFn =
        serviceName && typeof prop === 'string'
          ? sceneOverrides[serviceName]?.[prop]
          : undefined;
      if (sceneFn) {
        return sceneFn;
      }
      if (
        typeof prop === 'string' &&
        Object.prototype.hasOwnProperty.call(target, prop)
      ) {
        return target[prop];
      }
      if (prop === 'then') {
        return undefined;
      }
      return asyncEmpty;
    },
  });
}

const ETHEREUM = { id: 'evm--1', name: 'Ethereum', logoURI: '' };

const fixtureServices = {
  serviceNetwork: createService(
    {
      getNetworksByIds: async () => ({ networks: [] }),
      getNetwork: async () => ETHEREUM,
      getNetworkSafe: async () => ETHEREUM,
    },
    'serviceNetwork',
  ),
  serviceDiscovery: createService(
    { buildWebsiteIconUrl: async () => '' },
    'serviceDiscovery',
  ),
  serviceAccount: createService(
    {
      getAccountAddressForApi: async () => '',
      getAccountNameFromAddress: async () => [],
    },
    'serviceAccount',
  ),
  simpleDb: new Proxy(
    {},
    {
      // A scene answers for one entity under 'simpleDb.<entity>'.
      get: (_target, prop) => createService({}, `simpleDb.${String(prop)}`),
    },
  ),
};

const namedServices = new Map<string, ReturnType<typeof createService>>();

const backgroundApiProxy = new Proxy(fixtureServices, {
  get(target, prop) {
    if (
      typeof prop === 'string' &&
      Object.prototype.hasOwnProperty.call(target, prop)
    ) {
      return target[prop as keyof typeof target];
    }
    if (typeof prop === 'string' && prop.startsWith('service')) {
      let service = namedServices.get(prop);
      if (!service) {
        service = createService({}, prop);
        namedServices.set(prop, service);
      }
      return service;
    }
    return asyncEmpty;
  },
});

export default backgroundApiProxy;
