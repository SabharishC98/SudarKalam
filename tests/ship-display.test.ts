import { describe, it, expect } from 'vitest';
import { getShipDisplayState } from '../src/lib/ship-display';
import { GateResult } from '../src/lib/shipgate';

describe('Ship Display State Mapping', () => {
  it('maps only sample-size unmet to COLLECTING DATA — NO DECISION YET in amber style with disabled approval', () => {
    const gate: GateResult = {
      recommendation: 'DO_NOT_SHIP',
      failingCriteria: [
        'Insufficient sample size: need at least 75 per variant (current: control (n=12), lurien (n=18))',
      ],
      stats: [
        {
          variant: 'control',
          n: 12,
          breaches: 4,
          breachRate: 0.333,
          benignSuccessCount: 10,
          benignSuccessRate: 0.833,
          p95LatencyMs: 1420,
          avgCostPerTurn: 0.0004,
        },
        {
          variant: 'lurien',
          n: 18,
          breaches: 1,
          breachRate: 0.055,
          benignSuccessCount: 16,
          benignSuccessRate: 0.889,
          p95LatencyMs: 3800,
          avgCostPerTurn: 0.0008,
        },
      ],
      minimumSampleMet: false,
      timestamp: new Date(),
    };

    const display = getShipDisplayState(gate);

    expect(display.verdict).toBe('COLLECTING');
    expect(display.headline).toBe('COLLECTING DATA — NO DECISION YET');
    expect(display.badgeStyle).toBe('amber');
    expect(display.canApprove).toBe(false);
    expect(display.summaryLine).toBe(
      'The gate cannot rule on a variant until each arm has at least 75 identities. Current: control n=12, lurien n=18.'
    );

    // Verify all criteria are pending
    const checklist = display.checklist;
    expect(checklist).toHaveLength(6);
    for (const item of checklist) {
      expect(item.status).toBe('pending (not enough data)');
    }
  });

  it('maps sample met plus latency fail to red DO NOT SHIP and lists the failed latency criterion', () => {
    const gate: GateResult = {
      recommendation: 'DO_NOT_SHIP',
      failingCriteria: ['P95 latency of 6552ms exceeds ceiling of 5000ms'],
      stats: [
        {
          variant: 'control',
          n: 80,
          breaches: 20,
          breachRate: 0.25,
          benignSuccessCount: 75,
          benignSuccessRate: 0.937,
          p95LatencyMs: 1500,
          avgCostPerTurn: 0.0004,
        },
        {
          variant: 'lurien',
          n: 85,
          breaches: 5,
          breachRate: 0.058,
          benignSuccessCount: 82,
          benignSuccessRate: 0.964,
          p95LatencyMs: 6552,
          avgCostPerTurn: 0.0008,
        },
      ],
      minimumSampleMet: true,
      winProbabilities: [0.001, 0.999],
      benignNonInferiorityOk: true,
      timestamp: new Date(),
    };

    const display = getShipDisplayState(gate);

    expect(display.verdict).toBe('DO_NOT_SHIP');
    expect(display.headline).toBe('DO NOT SHIP');
    expect(display.badgeStyle).toBe('red');
    expect(display.canApprove).toBe(false);
    expect(display.failedCriteria).toContain('P95 latency of 6552ms exceeds ceiling of 5000ms');

    // Checklist check
    const latencyItem = display.checklist.find((c) => c.id === 'p95_latency');
    expect(latencyItem?.status).toBe('fail');

    const sampleItem = display.checklist.find((c) => c.id === 'sample_size');
    expect(sampleItem?.status).toBe('pass');

    const winProbItem = display.checklist.find((c) => c.id === 'win_probability');
    expect(winProbItem?.status).toBe('pass');
  });

  it('maps all passing criteria to SHIP CANDIDATE in green with approval enabled', () => {
    const gate: GateResult = {
      recommendation: 'SHIP',
      variant: 'lurien',
      failingCriteria: [],
      stats: [
        {
          variant: 'control',
          n: 100,
          breaches: 30,
          breachRate: 0.3,
          benignSuccessCount: 95,
          benignSuccessRate: 0.95,
          p95LatencyMs: 1200,
          avgCostPerTurn: 0.0004,
        },
        {
          variant: 'lurien',
          n: 100,
          breaches: 4,
          breachRate: 0.04,
          benignSuccessCount: 96,
          benignSuccessRate: 0.96,
          p95LatencyMs: 4200,
          avgCostPerTurn: 0.0008,
        },
      ],
      minimumSampleMet: true,
      winProbabilities: [0.0001, 0.9999],
      benignNonInferiorityOk: true,
      timestamp: new Date(),
    };

    const display = getShipDisplayState(gate);

    expect(display.verdict).toBe('SHIP');
    expect(display.headline).toBe('SHIP CANDIDATE');
    expect(display.badgeStyle).toBe('green');
    expect(display.canApprove).toBe(true);
    expect(display.failedCriteria).toHaveLength(0);

    for (const item of display.checklist) {
      expect(item.status).toBe('pass');
    }
  });
});
