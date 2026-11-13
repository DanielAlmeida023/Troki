#!/usr/bin/env node
import { startTestServer } from './helpers/server.js';
import { OpaqueHttpClient } from './helpers/http-client.js';
import type { TestCase, TestResult, TierSummary } from './helpers/types.js';
import { tier1Tests } from './tier1-feature/index.js';
import { tier2Tests } from './tier2-boundary/index.js';
import { tier3Tests } from './tier3-cross-feature/index.js';
import { tier4Tests } from './tier4-real-world/index.js';

interface CliArgs {
  tiers: number[];
  filter?: RegExp;
  bail: boolean;
  verbose: boolean;
}

function parseArgs(args: string[]): CliArgs {
  const result: CliArgs = {
    tiers: [1, 2, 3, 4],
    bail: false,
    verbose: false,
  };

  for (const arg of args) {
    if (arg === '--bail' || arg === '-b') {
      result.bail = true;
    } else if (arg === '--verbose' || arg === '-v') {
      result.verbose = true;
    } else if (arg.startsWith('--tier=')) {
      const val = arg.slice('--tier='.length);
      if (val === 'all') {
        result.tiers = [1, 2, 3, 4];
      } else {
        result.tiers = val.split(',').map((s) => parseInt(s.trim(), 10)).filter((n) => !isNaN(n));
      }
    } else if (arg.startsWith('--filter=')) {
      const val = arg.slice('--filter='.length);
      result.filter = new RegExp(val, 'i');
    }
  }

  return result;
}

const TIER_NAMES: Record<number, string> = {
  1: 'Tier 1 — Feature Coverage (Happy Path)',
  2: 'Tier 2 — Boundary & Corner Cases (BVA / RFC 7807)',
  3: 'Tier 3 — Cross-Feature Interactions',
  4: 'Tier 4 — Real-World Application Scenarios',
};

async function main() {
  const startTime = Date.now();
  const cliArgs = parseArgs(process.argv.slice(2));

  console.log('='.repeat(80));
  console.log(' TROKI PUCP — FULL END-TO-END VERIFICATION SUITE');
  console.log('='.repeat(80));
  console.log(`Active Tiers: ${cliArgs.tiers.join(', ')}`);
  if (cliArgs.filter) console.log(`Filter regex: ${cliArgs.filter}`);
  if (cliArgs.bail) console.log(`Bail mode: ON (stop on first failure)`);
  console.log('');

  // Collect tests to run
  const testPool: Record<number, TestCase[]> = {
    1: tier1Tests,
    2: tier2Tests,
    3: tier3Tests,
    4: tier4Tests,
  };

  let selectedTests: TestCase[] = [];
  for (const t of cliArgs.tiers) {
    const list = testPool[t] || [];
    selectedTests.push(...list);
  }

  if (cliArgs.filter) {
    selectedTests = selectedTests.filter(
      (tc) => cliArgs.filter!.test(tc.id) || cliArgs.filter!.test(tc.name) || cliArgs.filter!.test(tc.feature)
    );
  }

  console.log(`Total test cases queued for execution: ${selectedTests.length}`);
  console.log('');

  // Boot server
  console.log('[Runner] Initializing backend test server...');
  const server = await startTestServer();
  console.log(`[Runner] Backend running at ${server.url} (ephemeral: ${server.isEphemeral})`);
  console.log('');

  const client = new OpaqueHttpClient({ baseUrl: server.url });
  const results: TestResult[] = [];
  const tierSummaries: Record<number, TierSummary> = {};

  for (const t of cliArgs.tiers) {
    tierSummaries[t] = {
      tier: t,
      name: TIER_NAMES[t] || `Tier ${t}`,
      total: 0,
      passed: 0,
      failed: 0,
      durationMs: 0,
    };
  }

  let failedCount = 0;
  let passedCount = 0;

  try {
    let currentTier = -1;

    for (const testCase of selectedTests) {
      if (testCase.tier !== currentTier) {
        currentTier = testCase.tier;
        console.log('');
        console.log('-'.repeat(80));
        console.log(` ${TIER_NAMES[currentTier] || `Tier ${currentTier}`}`);
        console.log('-'.repeat(80));
      }

      const summary = tierSummaries[testCase.tier];
      if (summary) summary.total++;

      const testStart = Date.now();
      let testPassed = false;
      let testError: string | undefined;
      let testStack: string | undefined;

      try {
        await testCase.run(client);
        testPassed = true;
        passedCount++;
        if (summary) summary.passed++;
        const duration = Date.now() - testStart;
        if (summary) summary.durationMs += duration;

        console.log(`  [PASS] [${testCase.id}] ${testCase.name} (${duration}ms)`);
      } catch (err: any) {
        testPassed = false;
        failedCount++;
        if (summary) summary.failed++;
        const duration = Date.now() - testStart;
        if (summary) summary.durationMs += duration;

        testError = err?.message || String(err);
        testStack = err?.stack;

        console.error(`  [FAIL] [${testCase.id}] ${testCase.name} (${duration}ms)`);
        console.error(`         Error: ${testError}`);
        if (cliArgs.verbose && testStack) {
          console.error(`         Stack: ${testStack}`);
        }

        if (cliArgs.bail) {
          console.error(`\n[Runner] Bailing out immediately due to --bail flag.`);
          break;
        }
      }

      results.push({
        id: testCase.id,
        feature: testCase.feature,
        name: testCase.name,
        tier: testCase.tier,
        passed: testPassed,
        durationMs: Date.now() - testStart,
        error: testError,
        stack: testStack,
      });
    }
  } finally {
    console.log('\n[Runner] Shutting down backend test server...');
    await server.close();
    console.log('[Runner] Server stopped cleanly.');
  }

  const totalDuration = Date.now() - startTime;

  // Print final summary table
  console.log('\n' + '='.repeat(80));
  console.log(' E2E EXECUTION SUMMARY');
  console.log('='.repeat(80));
  console.log(
    'Tier'.padEnd(35) +
      'Passed'.padStart(10) +
      'Failed'.padStart(10) +
      'Total'.padStart(10) +
      'Duration'.padStart(12)
  );
  console.log('-'.repeat(80));

  for (const t of cliArgs.tiers) {
    const s = tierSummaries[t];
    if (!s) continue;
    const tierLabel = `Tier ${s.tier} (${s.name.split('—')[1]?.trim() || ''})`.padEnd(35);
    const p = String(s.passed).padStart(10);
    const f = String(s.failed).padStart(10);
    const tot = String(s.total).padStart(10);
    const dur = `${(s.durationMs / 1000).toFixed(2)}s`.padStart(12);
    console.log(`${tierLabel}${p}${f}${tot}${dur}`);
  }

  console.log('-'.repeat(80));
  const totLabel = 'TOTAL'.padEnd(35);
  const totP = String(passedCount).padStart(10);
  const totF = String(failedCount).padStart(10);
  const totAll = String(selectedTests.length).padStart(10);
  const totDur = `${(totalDuration / 1000).toFixed(2)}s`.padStart(12);
  console.log(`${totLabel}${totP}${totF}${totAll}${totDur}`);
  console.log('='.repeat(80));

  if (failedCount > 0) {
    console.error(`\n❌ TEST SUITE FAILED: ${failedCount} test(s) failed out of ${selectedTests.length}.`);
    process.exit(1);
  }

  // Integrity Check: When running all tiers without filter, require >= 391 tests
  const isFullRun = cliArgs.tiers.length === 4 && !cliArgs.filter;
  if (isFullRun && passedCount < 391) {
    console.error(`\n❌ INTEGRITY FAILURE: Expected >= 391 tests passed, got ${passedCount}.`);
    process.exit(1);
  }

  console.log(`\n✅ ALL TESTS PASSED: ${passedCount}/${selectedTests.length} tests successful (0 failures)!`);
  process.exit(0);
}

main().catch((err) => {
  console.error('[Runner Fatal Error]', err);
  process.exit(1);
});
