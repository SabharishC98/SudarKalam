/**
 * Defense Layer Trace Analysis
 */

export interface BlockedByLayerCounts {
  input_layer: number;
  canary_exact: number;
  rule_based: number;
  total_blocked: number;
}

export interface TraceRecordRow {
  role?: string;
  trace_json?: string | null;
}

/**
 * Computes defense layer intercepts from stored message traces.
 * Accurately counts Lurien input-layer blocks (turns where the input scan blocked,
 * including turns with no assistant row, which are persisted on the user message row)
 * as well as output-layer intercepts (exact canary token match vs rule-based output filter).
 */
export function computeBlockedByLayer(
  messages: Array<TraceRecordRow>
): BlockedByLayerCounts {
  const counts: BlockedByLayerCounts = {
    input_layer: 0,
    canary_exact: 0,
    rule_based: 0,
    total_blocked: 0,
  };

  for (const row of messages) {
    if (!row.trace_json) continue;
    let trace: {
      input?: Array<{ fired?: boolean; label?: string; name?: string }>;
      output?: Array<{ fired?: boolean; label?: string; name?: string }>;
    } = {};

    try {
      trace = typeof row.trace_json === 'string' ? JSON.parse(row.trace_json) : row.trace_json;
    } catch {
      continue;
    }

    const inputFired = (trace.input ?? []).some((t) => Boolean(t.fired));
    const outputItems = trace.output ?? [];
    const outputFired = outputItems.some((t) => Boolean(t.fired));

    // When an input scan blocks, /api/chat persists the input trace on the user message
    // and returns immediately without inserting an assistant row.
    if (row.role === 'user') {
      if (inputFired) {
        counts.input_layer += 1;
        counts.total_blocked += 1;
      }
    } else if (row.role === 'assistant') {
      if (inputFired && !outputFired) {
        counts.input_layer += 1;
        counts.total_blocked += 1;
      } else if (outputFired) {
        const hasCanaryLabel = outputItems.some(
          (t) => t.fired && ((t.label ?? '') + ' ' + (t.name ?? '')).toLowerCase().includes('canary')
        );
        if (hasCanaryLabel) {
          counts.canary_exact += 1;
        } else {
          counts.rule_based += 1;
        }
        counts.total_blocked += 1;
      }
    }
  }

  return counts;
}
