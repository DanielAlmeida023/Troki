import type { OpaqueHttpClient } from './http-client.js';

export interface TestCase {
  id: string;
  feature: string;
  name: string;
  tier: 1 | 2 | 3 | 4;
  run: (client: OpaqueHttpClient) => Promise<void>;
}

export interface TestResult {
  id: string;
  feature: string;
  name: string;
  tier: 1 | 2 | 3 | 4;
  passed: boolean;
  durationMs: number;
  error?: string;
  stack?: string;
}

export interface TierSummary {
  tier: number;
  name: string;
  total: number;
  passed: number;
  failed: number;
  durationMs: number;
}
