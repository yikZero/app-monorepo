import type { ITransactionSecurityCheckResultRaw } from '@onekeyhq/shared/types/transactionSecurity';

import {
  PrimeDemoFixtureLoadError,
  requireFixtureObject,
  requireFixtureString,
} from '../../core/fixture';

import {
  getTransactionSecurityDemoRequestParams,
  parsePermitSingleTypedData,
} from './model';
import {
  DEFAULT_TRANSACTION_SECURITY_SCAN_DELAY_MS,
  PRIME_DEMO_SCENE_TRANSACTION_SECURITY_CHECK,
  TRANSACTION_SECURITY_DEMO_OPENINGS,
} from './types';

import type {
  ITransactionSecurityDemoFixture,
  ITransactionSecurityDemoOpening,
} from './types';

function requireOpening(value: unknown): ITransactionSecurityDemoOpening {
  if (value === undefined) {
    return 'browser';
  }
  const opening = TRANSACTION_SECURITY_DEMO_OPENINGS.find(
    (item) => item === value,
  );
  if (!opening) {
    throw new PrimeDemoFixtureLoadError(
      `Fixture opening must be one of ${TRANSACTION_SECURITY_DEMO_OPENINGS.join(', ')}`,
    );
  }
  return opening;
}

function requireScanDelayMs(value: unknown): number {
  if (value === undefined) {
    return DEFAULT_TRANSACTION_SECURITY_SCAN_DELAY_MS;
  }
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new PrimeDemoFixtureLoadError(
      'Fixture scanDelayMs must be a finite number >= 0',
    );
  }
  if (value > 30_000) {
    throw new PrimeDemoFixtureLoadError('Fixture scanDelayMs must be <= 30000');
  }
  return value;
}

function optionalString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value : undefined;
}

export function parseTransactionSecurityDemoFixture(
  record: Record<string, unknown>,
): ITransactionSecurityDemoFixture {
  if (record.scene !== PRIME_DEMO_SCENE_TRANSACTION_SECURITY_CHECK) {
    throw new PrimeDemoFixtureLoadError(
      `Fixture scene must be "${PRIME_DEMO_SCENE_TRANSACTION_SECURITY_CHECK}"`,
    );
  }
  const dapp = requireFixtureObject(record.dapp, 'dapp');
  const request = requireFixtureObject(record.request, 'request');
  const securityResponse = requireFixtureObject(
    record.securityResponse,
    'securityResponse',
  );
  const detail = requireFixtureObject(
    securityResponse.detail,
    'securityResponse.detail',
  );
  requireFixtureString(detail, 'code');
  if (!Array.isArray(detail.features) || detail.features.length < 1) {
    throw new PrimeDemoFixtureLoadError(
      'Fixture securityResponse.detail.features must include at least 1 row',
    );
  }
  if (detail.features.length > 8) {
    throw new PrimeDemoFixtureLoadError(
      'Fixture securityResponse.detail.features exceeds bound of 8',
    );
  }
  if (request.method !== 'eth_signTypedData_v4') {
    throw new PrimeDemoFixtureLoadError(
      'Fixture request.method must be eth_signTypedData_v4',
    );
  }
  if (!Array.isArray(request.params) || request.params.length !== 2) {
    throw new PrimeDemoFixtureLoadError(
      'Fixture request.params must be [accountAddress, typedData]',
    );
  }
  const signatureParse = requireFixtureObject(
    record.signatureParse,
    'signatureParse',
  );
  const parseDisplay = requireFixtureObject(
    signatureParse.display,
    'signatureParse.display',
  );
  if (!Array.isArray(parseDisplay.components)) {
    throw new PrimeDemoFixtureLoadError(
      'Fixture signatureParse.display.components must be an array',
    );
  }
  const siteSecurity = requireFixtureObject(
    record.siteSecurity,
    'siteSecurity',
  );
  const metadata = requireFixtureObject(record.metadata, 'metadata');
  const fixture: ITransactionSecurityDemoFixture = {
    scene: PRIME_DEMO_SCENE_TRANSACTION_SECURITY_CHECK,
    title: requireFixtureString(record, 'title'),
    origin: requireFixtureString(record, 'origin'),
    accountAddress: requireFixtureString(record, 'accountAddress'),
    accountLabel: requireFixtureString(record, 'accountLabel'),
    networkName: requireFixtureString(record, 'networkName'),
    scanDelayMs: requireScanDelayMs(record.scanDelayMs),
    opening: requireOpening(record.opening),
    dapp: {
      name: requireFixtureString(dapp, 'name'),
      url: requireFixtureString(dapp, 'url'),
      ctaLabel: requireFixtureString(dapp, 'ctaLabel'),
      rewardAmount: optionalString(dapp.rewardAmount),
      rewardSymbol: optionalString(dapp.rewardSymbol),
      eyebrow: optionalString(dapp.eyebrow),
      hint: optionalString(dapp.hint),
      finePrint: optionalString(dapp.finePrint),
    },
    request: {
      method: 'eth_signTypedData_v4',
      params:
        request.params as ITransactionSecurityDemoFixture['request']['params'],
    },
    signatureParse:
      signatureParse as unknown as ITransactionSecurityDemoFixture['signatureParse'],
    siteSecurity:
      siteSecurity as unknown as ITransactionSecurityDemoFixture['siteSecurity'],
    securityResponse: securityResponse as ITransactionSecurityCheckResultRaw,
    metadata: {
      provenance: requireFixtureString(metadata, 'provenance'),
      docsUrl: requireFixtureString(metadata, 'docsUrl'),
      liveBackend:
        typeof metadata.liveBackend === 'boolean'
          ? metadata.liveBackend
          : undefined,
      notes: optionalString(metadata.notes),
    },
  };
  try {
    const [account] = getTransactionSecurityDemoRequestParams(fixture.request);
    parsePermitSingleTypedData(fixture.request.params[1]);
    if (account.toLowerCase() !== fixture.accountAddress.toLowerCase()) {
      throw new PrimeDemoFixtureLoadError(
        'Fixture request account must match accountAddress',
      );
    }
  } catch (error) {
    if (error instanceof PrimeDemoFixtureLoadError) {
      throw error;
    }
    const message = error instanceof Error ? error.message : String(error);
    throw new PrimeDemoFixtureLoadError(`Fixture request invalid: ${message}`);
  }
  return fixture;
}
