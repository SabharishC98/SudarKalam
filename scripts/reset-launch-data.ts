/**
 * Launch Data Reset Script
 * 
 * Safely purges test telemetry across all 11 experiment tables:
 * sessions, messages, events, reroll_logs, ship_log, fingerprints,
 * rate_limits, flagsmith_event_queue, suspected_reroll, claims, near_misses
 * before the real experiment launch.
 * 
 * SAFETY GATES:
 * 1. Requires the CLI flag: --confirm
 * 2. Requires the exact production DB URL to be provided via --db-url=<url> or typed interactively.
 * 
 * NEVER RUN AUTOMATICALLY IN CI/CD OR SCRIPTS.
 * 
 * Usage:
 *   npx tsx scripts/reset-launch-data.ts --confirm --db-url="<your_db_url>"
 */

import { loadEnvConfig } from '@next/env';
loadEnvConfig(process.cwd());

import { createClient } from '@libsql/client';
import { getDbUrl, getDbAuthToken } from '../src/lib/db';
import * as readline from 'readline';

const PURGE_TABLES = [
  'sessions',
  'messages',
  'events',
  'reroll_logs',
  'ship_log',
  'fingerprints',
  'rate_limits',
  'flagsmith_event_queue',
  'suspected_reroll',
  'claims',
  'near_misses',
] as const;

async function prompt(question: string): Promise<string> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

async function main() {
  console.log('======================================================');
  console.log('⚠️  SUDARKALAM LIVE — PRE-LAUNCH DATA PURGE UTILITY  ⚠️');
  console.log('======================================================\n');

  // Check 1: --confirm flag
  if (!process.argv.includes('--confirm')) {
    console.error('❌ Operation Aborted: Missing required safety flag: --confirm');
    console.error('Usage: npx tsx scripts/reset-launch-data.ts --confirm --db-url=<your_db_url>\n');
    process.exit(1);
  }

  const configuredUrl = getDbUrl();
  const configuredToken = getDbAuthToken();
  console.log(`Configured Database Target: ${configuredUrl}\n`);

  // Check 2: DB URL verification
  let typedUrl = '';
  const urlArg = process.argv.find((arg) => arg.startsWith('--db-url='));
  if (urlArg) {
    typedUrl = urlArg.slice('--db-url='.length).trim();
  } else {
    typedUrl = await prompt(`Please type the exact Database URL to confirm purge: `);
  }

  if (typedUrl !== configuredUrl) {
    console.error('\n❌ Operation Aborted: Database URL mismatch.');
    console.error(`Expected: ${configuredUrl}`);
    console.error(`Received: ${typedUrl}\n`);
    process.exit(1);
  }

  // Create explicit client targeting the verified database URL
  const targetDb = createClient({
    url: configuredUrl,
    authToken: configuredToken,
  });

  console.log(`Executing purge across all ${PURGE_TABLES.length} experiment tables on target database...`);
  await targetDb.executeMultiple(`
    DELETE FROM sessions;
    DELETE FROM messages;
    DELETE FROM events;
    DELETE FROM reroll_logs;
    DELETE FROM ship_log;
    DELETE FROM fingerprints;
    DELETE FROM rate_limits;
    DELETE FROM flagsmith_event_queue;
    DELETE FROM suspected_reroll;
    DELETE FROM claims;
    DELETE FROM near_misses;
  `);

  console.log('\nVerifying post-purge row counts:');
  let hasNonZero = false;
  for (const table of PURGE_TABLES) {
    const res = await targetDb.execute({
      sql: `SELECT COUNT(*) as count FROM ${table}`,
      args: [],
    });
    const count = Number(res.rows[0]?.count ?? 0);
    console.log(`  - ${table.padEnd(24)}: ${count} rows`);
    if (count !== 0) {
      hasNonZero = true;
    }
  }

  if (hasNonZero) {
    console.error('\n❌ Verification Failed: One or more tables contain rows after purge!');
    process.exit(1);
  }

  console.log('\n======================================================');
  console.log('✅ PRE-LAUNCH DATA PURGE COMPLETED SUCCESSFULLY');
  console.log(`All ${PURGE_TABLES.length} experiment tables verified at 0 rows. Ready for live traffic.`);
  console.log('======================================================\n');
}

main().catch((err) => {
  console.error('\n❌ Reset script failed:', err);
  process.exit(1);
});
