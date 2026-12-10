import { PRIME_DEMO_LOCAL_ORIGIN } from './demoFetch';

// Distinct localhost paths served by the fixture server (image/png, no-store).
// Keep HTTP Image URIs so the demo does not depend on Metro asset query URLs.
// A pink "U" on older native builds is RCTUnimplementedViewComponentView, not
// an image-cache mixup of these files.
// Bump when an asset file changes: the native image cache keys on the URL.
const ASSET_QUERY = 'v=2026-12';

export const PRIME_DEMO_ASSET_URIS = {
  usdt: `${PRIME_DEMO_LOCAL_ORIGIN}/assets/usdt.png?${ASSET_QUERY}`,
  usdc: `${PRIME_DEMO_LOCAL_ORIGIN}/assets/usdc.png?${ASSET_QUERY}`,
  eth: `${PRIME_DEMO_LOCAL_ORIGIN}/assets/eth.png?${ASSET_QUERY}`,
  uniswap: `${PRIME_DEMO_LOCAL_ORIGIN}/assets/uniswap.png?${ASSET_QUERY}`,
  rewards: `${PRIME_DEMO_LOCAL_ORIGIN}/assets/rewards.png?${ASSET_QUERY}`,
};

export function getPrimeDemoTokenIconUri(symbol: string) {
  const key = symbol.toUpperCase();
  if (key === 'USDT') {
    return PRIME_DEMO_ASSET_URIS.usdt;
  }
  if (key === 'USDC') {
    return PRIME_DEMO_ASSET_URIS.usdc;
  }
  return PRIME_DEMO_ASSET_URIS.eth;
}

// Fixture data names assets by their fixture-server path ("/assets/usdc.png"),
// as a server reply would carry a logo URL; resolve to the cache-busted URI.
export function resolvePrimeDemoAssetPath(value: string) {
  if (!/^\/assets\/[a-z0-9-]+\.png$/i.test(value)) {
    return value;
  }
  return `${PRIME_DEMO_LOCAL_ORIGIN}${value}?${ASSET_QUERY}`;
}
