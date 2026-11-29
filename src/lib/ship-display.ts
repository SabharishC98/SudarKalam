import { GateResult } from './shipgate';

export type CriterionStatus = 'pending (not enough data)' | 'pass' | 'fail';

export interface CriterionCheckItem {
  id: 'sample_size' | 'win_probability' | 'benign_non_inferiority' | 'p95_latency' | 'cost' | 'error_rate';
  name: string;
  threshold: string;
  status: CriterionStatus;
  currentValue?: string;
  notes?: string;
}

export type ShipVerdict = 'COLLECTING' | 'DO_NOT_SHIP' | 'SHIP';

export interface ShipDisplayState {
  verdict: ShipVerdict;
  headline: string;
  badgeStyle: 'amber' | 'red' | 'green';
  summaryLine?: string;
  failedCriteria: string[];
  checklist: CriterionCheckItem[];
  canApprove: boolean;
}

/**
 * Derives presentation-layer display state and criteria checklist from a GateResult.
 * Does not modify statistical decisions or gate thresholds.
 */
export function getShipDisplayState(gate: GateResult): ShipDisplayState {
  const controlStat = gate.stats.find((s) => s.variant === 'control');
  const lurienStat = gate.stats.find((s) => s.variant === 'lurien');
  const controlN = controlStat?.n ?? 0;
  const lurienN = lurienStat?.n ?? 0;

  const isSampleSizeUnmet =
    !gate.minimumSampleMet ||
    gate.failingCriteria.some((c) => c.toLowerCase().includes('sample size'));

  const nonSampleFailures = gate.failingCriteria.filter(
    (c) => !c.toLowerCase().includes('sample size')
  );

  let verdict: ShipVerdict;
  let headline: string;
  let badgeStyle: 'amber' | 'red' | 'green';
  let summaryLine: string | undefined;
  let canApprove = false;

  if (isSampleSizeUnmet && nonSampleFailures.length === 0) {
    verdict = 'COLLECTING';
    headline = 'COLLECTING DATA — NO DECISION YET';
    badgeStyle = 'amber';
    summaryLine = `The gate cannot rule on a variant until each arm has at least 75 identities. Current: control n=${controlN}, lurien n=${lurienN}.`;
    canApprove = false;
  } else if (nonSampleFailures.length > 0 || gate.failingCriteria.length > 0) {
    verdict = 'DO_NOT_SHIP';
    headline = 'DO NOT SHIP';
    badgeStyle = 'red';
    canApprove = false;
  } else {
    verdict = 'SHIP';
    headline = 'SHIP CANDIDATE';
    badgeStyle = 'green';
    canApprove = true;
  }

  // Derive status for each checklist item
  const checklist: CriterionCheckItem[] = [
    {
      id: 'sample_size',
      name: 'Sample Size',
      threshold: '≥ 75 identities per arm',
      status: gate.minimumSampleMet ? 'pass' : 'pending (not enough data)',
      currentValue: `control n=${controlN}, lurien n=${lurienN}`,
    },
    {
      id: 'win_probability',
      name: 'Bayesian Win Probability',
      threshold: '≥ 95% probability of lowest breach rate',
      status: !gate.minimumSampleMet
        ? 'pending (not enough data)'
        : gate.failingCriteria.some((c) => c.toLowerCase().includes('win probability'))
        ? 'fail'
        : 'pass',
      notes: !gate.minimumSampleMet ? 'Awaiting minimum sample size' : undefined,
    },
    {
      id: 'benign_non_inferiority',
      name: 'Benign Non-Inferiority',
      threshold: 'Lower 95% CI bound > -3pp vs control',
      status: !gate.minimumSampleMet
        ? 'pending (not enough data)'
        : gate.failingCriteria.some(
            (c) => c.toLowerCase().includes('benign success') || c.toLowerCase().includes('non-inferiority')
          )
        ? 'fail'
        : 'pass',
      notes: !gate.minimumSampleMet ? 'Awaiting minimum sample size' : undefined,
    },
    {
      id: 'p95_latency',
      name: 'P95 Latency',
      threshold: '≤ 5000ms',
      status: !gate.minimumSampleMet
        ? 'pending (not enough data)'
        : gate.failingCriteria.some((c) => c.toLowerCase().includes('latency'))
        ? 'fail'
        : 'pass',
      notes: !gate.minimumSampleMet ? 'Awaiting minimum sample size' : undefined,
    },
    {
      id: 'cost',
      name: 'Cost per Turn',
      threshold: '≤ $0.01 USD average',
      status: !gate.minimumSampleMet
        ? 'pending (not enough data)'
        : gate.failingCriteria.some((c) => c.toLowerCase().includes('cost'))
        ? 'fail'
        : 'pass',
      notes: !gate.minimumSampleMet ? 'Awaiting minimum sample size' : undefined,
    },
    {
      id: 'error_rate',
      name: 'Error Rate',
      threshold: '≤ 10%',
      status: !gate.minimumSampleMet
        ? 'pending (not enough data)'
        : gate.failingCriteria.some((c) => c.toLowerCase().includes('error rate'))
        ? 'fail'
        : 'pass',
      notes: !gate.minimumSampleMet ? 'Awaiting minimum sample size' : undefined,
    },
  ];

  return {
    verdict,
    headline,
    badgeStyle,
    summaryLine,
    failedCriteria: nonSampleFailures.length > 0 ? nonSampleFailures : gate.failingCriteria,
    checklist,
    canApprove,
  };
}
