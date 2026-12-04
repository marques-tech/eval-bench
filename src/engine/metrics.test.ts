import { describe, expect, it } from 'vitest';
import { BENCHMARK_MODELS } from '../data/models';
import { DEFAULT_EVAL_CASES, DEMO_OUTPUTS } from '../data/benchmarkCases';
import {
  aggregateByModel,
  computeCompositeScore,
  estimateCostUsd,
  evaluateDeterministic,
  evaluateJsonValidity,
  evaluateKeywordCoverage,
  evaluateTokenF1,
  simulateRubricJudge,
} from './metrics';
import type { CaseRunResult } from '../types/eval';

describe('EvalBench metrics engine', () => {
  it('validates strict JSON and required keys accurately', () => {
    const ok = evaluateJsonValidity('{"a": 1, "b": true}', ['a', 'b']);
    expect(ok).toEqual({ valid: true, keysRatio: 1 });

    const partial = evaluateJsonValidity('{"a": 1}', ['a', 'b']);
    expect(partial).toEqual({ valid: true, keysRatio: 0.5 });

    const broken = evaluateJsonValidity('Aqui está: {"a": 1}', ['a']);
    expect(broken).toEqual({ valid: false, keysRatio: 0 });
  });

  it('computes accent-insensitive keyword coverage', () => {
    const cov = evaluateKeywordCoverage(
      'Evita regressao de qualidade, mede latencia e custo.',
      ['regressão', 'latência', 'custo'],
    );
    expect(cov).toBe(1);
  });

  it('computes token F1 similarity between candidate and reference', () => {
    const perfect = evaluateTokenF1('Total mensal 130 saida custa mais', 'Total mensal 130 saida custa mais');
    expect(perfect).toBeCloseTo(1, 5);

    const empty = evaluateTokenF1('xyz abc', 'total mensal');
    expect(empty).toBe(0);
  });

  it('calculates exact API cost from token counts and per-1M pricing', () => {
    const cost = estimateCostUsd(1_000_000, 1_000_000, {
      inputPricePer1M: 0.75,
      outputPricePer1M: 3.75,
    });
    expect(cost).toBeCloseTo(4.5, 6);
  });

  it('penalizes word limit violations and ranks models consistently', () => {
    const summaryCase = DEFAULT_EVAL_CASES.find((c) => c.id === 'case-summary')!;
    const concise = evaluateDeterministic(
      DEMO_OUTPUTS['gemini-3.8-flash']['case-summary'].output,
      summaryCase,
    );
    const verbose = evaluateDeterministic(
      DEMO_OUTPUTS['gemini-3.5-flash-lite']['case-summary'].output,
      summaryCase,
    );

    expect(concise.constraintPass).toBe(true);
    expect(verbose.constraintPass).toBe(false);
    expect(concise.deterministicScore).toBeGreaterThan(verbose.deterministicScore);
  });

  it('aggregates leaderboard metrics across all models and cases', () => {
    const results: CaseRunResult[] = [];
    for (const c of DEFAULT_EVAL_CASES) {
      for (const m of BENCHMARK_MODELS) {
        const d = DEMO_OUTPUTS[m.id][c.id];
        const metrics = evaluateDeterministic(d.output, c);
        const judge = simulateRubricJudge(metrics, c);
        results.push({
          caseId: c.id,
          modelId: m.id,
          output: d.output,
          latencyMs: d.latencyMs,
          inputTokens: d.inputTokens,
          outputTokens: d.outputTokens,
          costUsd: estimateCostUsd(d.inputTokens, d.outputTokens, m),
          metrics,
          judge,
          finalScore: computeCompositeScore(metrics, judge),
          mode: 'demo',
        });
      }
    }

    const board = aggregateByModel(BENCHMARK_MODELS, results);
    expect(board).toHaveLength(3);
    expect(board[0].avgScore).toBeGreaterThanOrEqual(board[1].avgScore);
    expect(board[0].model.id).toBe('gemini-3.8-flash');
  });
});
