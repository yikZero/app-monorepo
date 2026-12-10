import { PRIME_DEMO_URLS, demoFetch } from './demoFetch';

export class PrimeDemoFixtureLoadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PrimeDemoFixtureLoadError';
  }
}

export function requireFixtureObject(
  value: unknown,
  key: string,
): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new PrimeDemoFixtureLoadError(
      `Fixture missing object field "${key}"`,
    );
  }
  return value as Record<string, unknown>;
}

export function requireFixtureString(
  record: Record<string, unknown>,
  key: string,
): string {
  const value = record[key];
  if (typeof value !== 'string' || !value.trim()) {
    throw new PrimeDemoFixtureLoadError(
      `Fixture missing string field "${key}"`,
    );
  }
  return value;
}

// Fetches the fixture the host serves for this take. There is no bundled
// fallback: an automated take must always use the file the host recorded.
export async function fetchPrimeDemoFixtureJson(): Promise<
  Record<string, unknown>
> {
  const url = PRIME_DEMO_URLS.fixture;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2000);
  try {
    const response = await demoFetch(url, { signal: controller.signal });
    if (!response.ok) {
      throw new PrimeDemoFixtureLoadError(
        `Fixture request failed ${response.status} ${response.statusText} (${url})`,
      );
    }
    return requireFixtureObject(await response.json(), 'fixture');
  } catch (error) {
    if (error instanceof PrimeDemoFixtureLoadError) {
      throw error;
    }
    const message = error instanceof Error ? error.message : String(error);
    throw new PrimeDemoFixtureLoadError(
      `Fixture request failed (${url}): ${message}`,
    );
  } finally {
    clearTimeout(timer);
  }
}
