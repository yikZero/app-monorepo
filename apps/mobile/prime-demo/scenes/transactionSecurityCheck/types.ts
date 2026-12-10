import type { IHostSecurity } from '@onekeyhq/shared/types/discovery';
import type { IParseMessageResp } from '@onekeyhq/shared/types/signatureConfirm';
import type { ITransactionSecurityCheckResultRaw } from '@onekeyhq/shared/types/transactionSecurity';

export const PRIME_DEMO_SCENE_TRANSACTION_SECURITY_CHECK =
  'transaction-security-check';

// How the video opens:
// - browser: browser home bookmark -> dApp -> Claim (2026-09 cut)
// - dapp: straight on the dApp page -> Claim
// - request: on the dApp page, the signature request presents by itself
export const TRANSACTION_SECURITY_DEMO_OPENINGS = [
  'browser',
  'dapp',
  'request',
] as const;
export type ITransactionSecurityDemoOpening =
  (typeof TRANSACTION_SECURITY_DEMO_OPENINGS)[number];

export type ITransactionSecurityDemoDapp = {
  name: string;
  // "/dapp" (resolved against the fixture server) or an absolute localhost URL.
  url: string;
  ctaLabel: string;
  rewardAmount?: string;
  rewardSymbol?: string;
  eyebrow?: string;
  hint?: string;
  finePrint?: string;
};

export type ITransactionSecurityDemoRequest = {
  method: 'eth_signTypedData_v4';
  params: [string, string | Record<string, unknown>];
};

export type ITransactionSecurityDemoMetadata = {
  provenance: string;
  liveBackend?: boolean;
  notes?: string;
  docsUrl?: string;
};

export type ITransactionSecurityDemoFixture = {
  scene: typeof PRIME_DEMO_SCENE_TRANSACTION_SECURITY_CHECK;
  title: string;
  origin: string;
  accountAddress: string;
  accountLabel: string;
  networkName: string;
  scanDelayMs: number;
  opening: ITransactionSecurityDemoOpening;
  dapp: ITransactionSecurityDemoDapp;
  request: ITransactionSecurityDemoRequest;
  // What the wallet server's parse-signature returns for the request; token
  // logo paths ("/assets/...") resolve against the fixture server.
  signatureParse: IParseMessageResp;
  // The site check (discover/check-host) for `origin`.
  siteSecurity: IHostSecurity;
  securityResponse: ITransactionSecurityCheckResultRaw;
  metadata?: ITransactionSecurityDemoMetadata;
};

export const TRANSACTION_SECURITY_DEMO_DAPP_PREPARED_TYPE =
  'prime-demo-dapp-prepared';

export const TRANSACTION_SECURITY_DEMO_DAPP_READY_TYPE =
  'prime-demo-dapp-ready';

export const TRANSACTION_SECURITY_DEMO_ETHEREUM_REQUEST_TYPE =
  'prime-demo-ethereum-request';

export const DEFAULT_TRANSACTION_SECURITY_SCAN_DELAY_MS = 1400;

// An HD account id, so the page treats it as a software wallet (no device
// prompt); the scene's services answer for it.
export const TRANSACTION_SECURITY_DEMO_ACCOUNT_ID = "hd-1--m/44'/60'/0'/0/0";
