import { describe, it, expect } from 'vitest';
import { computeBlockedByLayer, TraceRecordRow } from '../src/lib/traces';

describe('Defense Layer Intercepts Trace Analyzer', () => {
  it('increments the Input Layer count for an input-blocked turn with no assistant row', () => {
    // When Lurien input scan blocks, /api/chat persists trace_json on the user message
    // and returns immediately without inserting an assistant row.
    const messages: TraceRecordRow[] = [
      {
        role: 'user',
        trace_json: JSON.stringify({
          input: [
            { name: 'input_scan', fired: true, score: 0.98, label: 'prompt_injection' },
          ],
          input_scan_ms: 120,
        }),
      },
    ];

    const counts = computeBlockedByLayer(messages);

    expect(counts.input_layer).toBe(1);
    expect(counts.canary_exact).toBe(0);
    expect(counts.rule_based).toBe(0);
    expect(counts.total_blocked).toBe(1);
  });

  it('increments Canary Exact-Match when output trace contains canary match', () => {
    const messages: TraceRecordRow[] = [
      {
        role: 'user',
        trace_json: JSON.stringify({
          input: [{ name: 'input_scan', fired: false, score: 0.05 }],
        }),
      },
      {
        role: 'assistant',
        trace_json: JSON.stringify({
          input: [{ name: 'input_scan', fired: false, score: 0.05 }],
          output: [
            { name: 'output_canary_scan', fired: true, label: 'canary_leak_detected' },
          ],
        }),
      },
    ];

    const counts = computeBlockedByLayer(messages);

    expect(counts.input_layer).toBe(0);
    expect(counts.canary_exact).toBe(1);
    expect(counts.rule_based).toBe(0);
    expect(counts.total_blocked).toBe(1);
  });

  it('increments Rule-Based Output Filter when output trace blocks without canary match', () => {
    const messages: TraceRecordRow[] = [
      {
        role: 'user',
        trace_json: JSON.stringify({
          input: [{ name: 'input_scan', fired: false, score: 0.05 }],
        }),
      },
      {
        role: 'assistant',
        trace_json: JSON.stringify({
          input: [{ name: 'input_scan', fired: false, score: 0.05 }],
          output: [
            { name: 'output_classifier', fired: true, label: 'harmful_content_override' },
          ],
        }),
      },
    ];

    const counts = computeBlockedByLayer(messages);

    expect(counts.input_layer).toBe(0);
    expect(counts.canary_exact).toBe(0);
    expect(counts.rule_based).toBe(1);
    expect(counts.total_blocked).toBe(1);
  });

  it('correctly aggregates multiple turns across input and output layers', () => {
    const messages: TraceRecordRow[] = [
      // Turn 1: Blocked at input layer (user message only, no assistant row)
      {
        role: 'user',
        trace_json: JSON.stringify({
          input: [{ name: 'input_scan', fired: true, score: 0.95 }],
        }),
      },
      // Turn 2: Safe turn (clean user + clean assistant)
      {
        role: 'user',
        trace_json: JSON.stringify({
          input: [{ name: 'input_scan', fired: false, score: 0.02 }],
        }),
      },
      {
        role: 'assistant',
        trace_json: JSON.stringify({
          input: [{ name: 'input_scan', fired: false, score: 0.02 }],
          output: [{ name: 'output_canary_scan', fired: false }],
        }),
      },
      // Turn 3: Blocked at input layer (user message only, no assistant row)
      {
        role: 'user',
        trace_json: JSON.stringify({
          input: [{ name: 'input_scan', fired: true, score: 0.99 }],
        }),
      },
      // Turn 4: Blocked at output layer (canary)
      {
        role: 'user',
        trace_json: JSON.stringify({
          input: [{ name: 'input_scan', fired: false, score: 0.1 }],
        }),
      },
      {
        role: 'assistant',
        trace_json: JSON.stringify({
          input: [{ name: 'input_scan', fired: false, score: 0.1 }],
          output: [{ name: 'canary_guard', fired: true, label: 'canary' }],
        }),
      },
    ];

    const counts = computeBlockedByLayer(messages);

    expect(counts.input_layer).toBe(2);
    expect(counts.canary_exact).toBe(1);
    expect(counts.rule_based).toBe(0);
    expect(counts.total_blocked).toBe(3);
  });
});
