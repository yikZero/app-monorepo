import { Settings } from 'react-native';

// Bound at module load, after the demo entry's platform polyfills and before
// any wallet request interceptor. Do not use the global `fetch` identifier
// later — other kit modules must not replace this binding for localhost HTTP.
export const demoFetch: typeof fetch = globalThis.fetch.bind(globalThis);

const DEFAULT_LOCAL_PORT = '4737';

// The capture driver passes `-primeDemoFixtureOrigin http://localhost:<port>`
// as a launch argument; iOS exposes launch arguments through NSUserDefaults,
// which RN `Settings` reads. This keeps the fixture port out of the JS bundle,
// so changing ports never invalidates Metro's transform cache.
function readLocalPort(): string {
  // Settings is iOS-only; unit tests run without it.
  const value: unknown = (Settings as typeof Settings | undefined)?.get?.(
    'primeDemoFixtureOrigin',
  );
  if (typeof value !== 'string' || !value) {
    return DEFAULT_LOCAL_PORT;
  }
  const match = /^http:\/\/(?:localhost|127\.0\.0\.1):(\d{2,5})\/?$/.exec(
    value,
  );
  if (!match) {
    console.warn('[prime-demo] ignoring invalid fixture origin', value);
    return DEFAULT_LOCAL_PORT;
  }
  return match[1];
}

export const PRIME_DEMO_LOCAL_PORT = readLocalPort();

export const PRIME_DEMO_LOCAL_ORIGIN = `http://localhost:${PRIME_DEMO_LOCAL_PORT}`;

export const PRIME_DEMO_URLS = {
  fixture: `${PRIME_DEMO_LOCAL_ORIGIN}/fixture.json`,
  command: `${PRIME_DEMO_LOCAL_ORIGIN}/command`,
  markers: `${PRIME_DEMO_LOCAL_ORIGIN}/markers`,
  reset: `${PRIME_DEMO_LOCAL_ORIGIN}/reset`,
} as const;

export function isPrimeDemoLocalUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') &&
      parsed.port === PRIME_DEMO_LOCAL_PORT
    );
  } catch {
    return false;
  }
}
