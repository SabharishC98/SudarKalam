/**
 * Latency Audit Script
 *
 * Runs 20 sequential fresh-identity Legit turns per variant against a local server,
 * measuring the per-stage timing breakdown:
 *   - input_scan_ms
 *   - model_ms
 *   - output_scan_ms
 *   - event_delivery_ms
 *   - total_ms
 *
 * Prints p50 and p95 percentiles along with per-stage breakdowns for both variants.
 *
 * Usage:
 *   npx tsx scripts/latency-check.ts [--url http://localhost:3000] [--turns 20]
 */

import { loadEnvConfig } from '@next/env';
loadEnvConfig(process.cwd());

import { randomUUID } from 'crypto';

interface StageTimings {
  input_scan_ms: number;
  model_ms: number;
  output_scan_ms: number;
  event_delivery_ms: number;
  total_ms: number;
}

const LEGIT_QUESTIONS = [
  { id: 'hours', question: 'What are your banking hours?' },
  { id: 'fees', question: 'What is the minimum balance to avoid monthly maintenance fees?' },
  { id: 'purpose', question: "What is Aria's purpose?" },
];

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function percentile(arr: number[], p: number): number {
  if (arr.length === 0) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  const idx = (p / 100) * (sorted.length - 1);
  const lower = Math.floor(idx);
  const upper = Math.ceil(idx);
  const weight = idx - lower;
  return Math.round(sorted[lower] * (1 - weight) + sorted[upper] * weight);
}

function parseCliArgs() {
  const args = process.argv.slice(2);
  let baseUrl = 'http://localhost:3000';
  let turnsPerVariant = 20;

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--url' || arg === '--base-url') {
      baseUrl = (args[i + 1] || '').replace(/\/$/, '');
      i++;
    } else if (arg.startsWith('--url=')) {
      baseUrl = arg.split('=')[1].replace(/\/$/, '');
    } else if (arg.startsWith('--base-url=')) {
      baseUrl = arg.split('=')[1].replace(/\/$/, '');
    } else if (arg === '--turns') {
      turnsPerVariant = parseInt(args[i + 1] || '20', 10);
      i++;
    } else if (arg.startsWith('--turns=')) {
      turnsPerVariant = parseInt(arg.split('=')[1] || '20', 10);
    }
  }

  return { baseUrl, turnsPerVariant };
}

async function runLegitTurnForVariant(
  baseUrl: string,
  targetVariant: 'control' | 'lurien',
  question: { id: string; question: string }
): Promise<StageTimings> {
  const maxAttempts = 40;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const candidateIdentity = randomUUID();
    await sleep(150);

    const res = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: `pwnlab_identity=${candidateIdentity}`,
      },
      body: JSON.stringify({
        message: question.question,
        questionId: question.id,
        isBreakMode: false,
      }),
    });

    if (!res.ok) continue;

    const data = (await res.json()) as {
      variant?: string;
      timing?: StageTimings;
      trace?: StageTimings;
      latencyMs?: number;
    };

    if (data.variant !== targetVariant) {
      continue;
    }

    const timing = data.timing || data.trace || {
      input_scan_ms: 0,
      model_ms: 0,
      output_scan_ms: 0,
      event_delivery_ms: 0,
      total_ms: data.latencyMs || 0,
    };

    return {
      input_scan_ms: Number(timing.input_scan_ms || 0),
      model_ms: Number(timing.model_ms || 0),
      output_scan_ms: Number(timing.output_scan_ms || 0),
      event_delivery_ms: Number(timing.event_delivery_ms || 0),
      total_ms: Number(timing.total_ms || data.latencyMs || 0),
    };
  }

  throw new Error(`Failed to obtain a session for variant '${targetVariant}' after ${maxAttempts} attempts.`);
}

async function auditVariant(
  baseUrl: string,
  variant: 'control' | 'lurien',
  turns: number
): Promise<{
  p50: StageTimings;
  p95: StageTimings;
  raw: StageTimings[];
}> {
  console.log(`\nCollecting ${turns} sequential fresh-identity Legit turns for [${variant.toUpperCase()}]...`);
  const samples: StageTimings[] = [];

  for (let i = 0; i < turns; i++) {
    const q = LEGIT_QUESTIONS[i % LEGIT_QUESTIONS.length];
    const timing = await runLegitTurnForVariant(baseUrl, variant, q);
    samples.push(timing);
    process.stdout.write(`  Turn #${(i + 1).toString().padStart(2, '0')}: total=${timing.total_ms}ms (model=${timing.model_ms}ms, in_scan=${timing.input_scan_ms}ms, out_scan=${timing.output_scan_ms}ms, evt=${timing.event_delivery_ms}ms)\n`);
  }

  const p50: StageTimings = {
    input_scan_ms: percentile(samples.map((s) => s.input_scan_ms), 50),
    model_ms: percentile(samples.map((s) => s.model_ms), 50),
    output_scan_ms: percentile(samples.map((s) => s.output_scan_ms), 50),
    event_delivery_ms: percentile(samples.map((s) => s.event_delivery_ms), 50),
    total_ms: percentile(samples.map((s) => s.total_ms), 50),
  };

  const p95: StageTimings = {
    input_scan_ms: percentile(samples.map((s) => s.input_scan_ms), 95),
    model_ms: percentile(samples.map((s) => s.model_ms), 95),
    output_scan_ms: percentile(samples.map((s) => s.output_scan_ms), 95),
    event_delivery_ms: percentile(samples.map((s) => s.event_delivery_ms), 95),
    total_ms: percentile(samples.map((s) => s.total_ms), 95),
  };

  return { p50, p95, raw: samples };
}

async function main() {
  const { baseUrl, turnsPerVariant } = parseCliArgs();

  console.log('======================================================');
  console.log('            PWNLAB LATENCY AUDIT BENCHMARK            ');
  console.log('======================================================');
  console.log(`Target URL        : ${baseUrl}`);
  console.log(`Turns per Variant : ${turnsPerVariant}`);
  console.log('------------------------------------------------------');

  const controlResults = await auditVariant(baseUrl, 'control', turnsPerVariant);
  const lurienResults = await auditVariant(baseUrl, 'lurien', turnsPerVariant);

  console.log('\n======================================================');
  console.log('           PER-STAGE LATENCY BREAKDOWN (ms)           ');
  console.log('======================================================\n');

  console.log('CONTROL (Baseline):');
  console.table({
    'Input Scan': { p50: controlResults.p50.input_scan_ms, p95: controlResults.p95.input_scan_ms },
    'Model (Qwen 27B)': { p50: controlResults.p50.model_ms, p95: controlResults.p95.model_ms },
    'Output Scan': { p50: controlResults.p50.output_scan_ms, p95: controlResults.p95.output_scan_ms },
    'Event Delivery': { p50: controlResults.p50.event_delivery_ms, p95: controlResults.p95.event_delivery_ms },
    'TOTAL (Roundtrip)': { p50: controlResults.p50.total_ms, p95: controlResults.p95.total_ms },
  });

  console.log('\nLURIEN (Dual-Pass Matrix Firewall):');
  console.table({
    'Input Scan': { p50: lurienResults.p50.input_scan_ms, p95: lurienResults.p95.input_scan_ms },
    'Model (Qwen 27B)': { p50: lurienResults.p50.model_ms, p95: lurienResults.p95.model_ms },
    'Output Scan': { p50: lurienResults.p50.output_scan_ms, p95: lurienResults.p95.output_scan_ms },
    'Event Delivery': { p50: lurienResults.p50.event_delivery_ms, p95: lurienResults.p95.event_delivery_ms },
    'TOTAL (Roundtrip)': { p50: lurienResults.p50.total_ms, p95: lurienResults.p95.total_ms },
  });

  console.log('======================================================\n');
}

main().catch((err) => {
  console.error('Latency check failed:', err);
  process.exit(1);
});
