import fs from 'node:fs';
import path from 'node:path';

import { stableStringify } from '@onekeyhq/shared/src/utils/stringUtils';
import { resolveTransactionSecurityServerResult } from '@onekeyhq/shared/src/utils/transactionSecurityUtils';
import { EHostSecurityLevel } from '@onekeyhq/shared/types/discovery';

import { parseTransactionSecurityDemoFixture } from './fixture';
import {
  TransactionSecurityDemoError,
  buildTransactionSecurityDemoJsonRpc,
  buildTransactionSecurityDemoUnsignedMessage,
  getTransactionSecurityDemoAccountName,
  getTransactionSecurityDemoDappUrl,
  getTransactionSecurityDemoDisplayOrigin,
  isMatchingTransactionSecurityDemoRequest,
  parseTransactionSecurityDemoDappPreparedMessage,
  parseTransactionSecurityDemoEthereumRequestMessage,
  stringifyTypedData,
} from './model';
import { PRIME_DEMO_SCENE_TRANSACTION_SECURITY_CHECK } from './types';

import type { ITransactionSecurityDemoFixture } from './types';

const fixturePath = path.join(
  __dirname,
  '../../../../../development/prime-demo/features/transaction-security-check/fixture.json',
);

function loadCanonicalFixture() {
  return parseTransactionSecurityDemoFixture(
    JSON.parse(fs.readFileSync(fixturePath, 'utf8')) as Record<string, unknown>,
  );
}

function withDisplayOrigin(
  fixture: ITransactionSecurityDemoFixture,
  origin: string,
): ITransactionSecurityDemoFixture {
  return { ...fixture, origin };
}

describe('transaction security demo fixture and model', () => {
  it('separates local transport from the synthetic display origin', () => {
    const fixture = loadCanonicalFixture();
    expect(getTransactionSecurityDemoDappUrl(fixture)).toBe(
      'http://localhost:4737/dapp',
    );
    expect(getTransactionSecurityDemoDisplayOrigin(fixture)).toBe(
      'https://season3-rewards.com',
    );
    expect(
      getTransactionSecurityDemoDisplayOrigin(
        withDisplayOrigin(fixture, 'http://localhost:4737/dapp'),
      ),
    ).toBe('http://localhost:4737/dapp');
  });

  it('reads the opening, defaulting to the browser home', () => {
    const raw = JSON.parse(fs.readFileSync(fixturePath, 'utf8')) as Record<
      string,
      unknown
    >;
    const { opening: _opening, ...withoutOpening } = raw;
    expect(parseTransactionSecurityDemoFixture(withoutOpening).opening).toBe(
      'browser',
    );
    expect(
      parseTransactionSecurityDemoFixture({ ...raw, opening: 'request' })
        .opening,
    ).toBe('request');
    expect(() =>
      parseTransactionSecurityDemoFixture({ ...raw, opening: 'home' }),
    ).toThrow('Fixture opening must be one of browser, dapp, request');
    expect(getTransactionSecurityDemoAccountName(loadCanonicalFixture())).toBe(
      'Account #1',
    );
  });

  it('accepts a local WebView request and rejects a remote source', () => {
    const fixture = loadCanonicalFixture();
    const local = parseTransactionSecurityDemoEthereumRequestMessage({
      type: 'prime-demo-ethereum-request',
      source: 'http://localhost:4737/dapp/',
      method: 'eth_signTypedData_v4',
      params: [
        fixture.accountAddress,
        JSON.stringify(fixture.request.params[1]),
      ],
    });
    expect(
      isMatchingTransactionSecurityDemoRequest({ fixture, incoming: local }),
    ).toBe(true);

    expect(() =>
      parseTransactionSecurityDemoEthereumRequestMessage({
        type: 'prime-demo-ethereum-request',
        source: 'https://rewards.example.com/',
        method: 'eth_signTypedData_v4',
        params: local.params,
      }),
    ).toThrow(TransactionSecurityDemoError);
  });

  it('accepts a prepared local dApp layout message and rejects empty layout', () => {
    const prepared = parseTransactionSecurityDemoDappPreparedMessage({
      type: 'prime-demo-dapp-prepared',
      source: 'http://localhost:4737/dapp',
      title: 'Rewards',
      url: 'http://localhost:4737/dapp/',
      method: 'eth_signTypedData_v4',
      layout: { width: 353, height: 48 },
      localPoint: { x: 196.5, y: 220 },
    });
    expect(prepared.layout).toEqual({ width: 353, height: 48 });
    expect(prepared.localPoint).toEqual({ x: 196.5, y: 220 });

    expect(() =>
      parseTransactionSecurityDemoDappPreparedMessage({
        type: 'prime-demo-dapp-prepared',
        source: 'http://localhost:4737/dapp',
        title: 'Rewards',
        url: 'http://localhost:4737/dapp/',
        method: 'eth_signTypedData_v4',
        layout: { width: 0, height: 0 },
      }),
    ).toThrow(TransactionSecurityDemoError);
  });

  it('parses the canonical PermitSingle fixture', () => {
    const fixture = loadCanonicalFixture();
    expect(fixture.scene).toBe(PRIME_DEMO_SCENE_TRANSACTION_SECURITY_CHECK);
    expect(fixture.securityResponse.detail?.code).toBe(
      'known_malicious_interaction',
    );
    expect(fixture.metadata?.provenance).toBe('synthetic-demonstration');

    const jsonRpc = buildTransactionSecurityDemoJsonRpc(fixture);
    const unsignedMessage =
      buildTransactionSecurityDemoUnsignedMessage(fixture);
    const typedData = stringifyTypedData(fixture.request.params[1]);

    expect(jsonRpc.method).toBe('eth_signTypedData_v4');
    expect(jsonRpc.params[0]).toBe(fixture.accountAddress);
    expect(jsonRpc.params[1]).toBe(typedData);
    expect(unsignedMessage.message).toBe(typedData);
    expect(jsonRpc.params[1]).toBe(stableStringify(fixture.request.params[1]));
  });

  it('keeps the parse reply, the scan and the site check on the same request', () => {
    const fixture = loadCanonicalFixture();
    const typedData = fixture.request.params[1] as {
      message: { spender: string; details: { amount: string } };
    };
    const { spender } = typedData.message;
    const components = fixture.signatureParse.display.components as Array<{
      type: string;
      address?: string;
      amount?: string;
      isInfiniteAmount?: boolean;
    }>;
    const addresses = components
      .filter((component) => component.type === 'address')
      .map((component) => component.address);
    expect(addresses).toEqual([fixture.accountAddress, spender]);
    const approval = components.find(
      (component) => component.type === 'tokenApproval',
    );
    expect(approval?.amount).toBe(typedData.message.details.amount);
    expect(approval?.isInfiniteAmount).toBe(true);
    expect(fixture.signatureParse.accountAddress).toBe(fixture.accountAddress);

    const result = resolveTransactionSecurityServerResult(
      fixture.securityResponse,
    );
    expect(result?.level).toBe(EHostSecurityLevel.High);
    expect(result?.detail.features.map((feature) => feature.address)).toEqual([
      spender,
    ]);

    expect(fixture.siteSecurity.host).toBe(
      new URL(getTransactionSecurityDemoDisplayOrigin(fixture)).host,
    );
    // A new site no service has a record of: the page says it isn't verified.
    expect(fixture.siteSecurity.level).toBe(EHostSecurityLevel.Unknown);
  });
});
