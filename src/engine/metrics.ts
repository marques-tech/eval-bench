import type {
  CaseRunResult,
  DeterministicMetrics,
  EvalCase,
  JudgeEvaluation,
  ModelAggregate,
  ModelConfig,
} from '../types/eval';

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function stripCodeFences(raw: string): string {
  return raw
    .trim()
    .replace(/^```(?:json|ts|typescript)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
}

export function countWords(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).length;
}

export function evaluateJsonValidity(
  output: string,
  requiredKeys: string[] = [],
): { valid: boolean; keysRatio: number } {
  const cleaned = stripCodeFences(output);
  try {
    const parsed = JSON.parse(cleaned);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { valid: false, keysRatio: 0 };
    }
    if (requiredKeys.length === 0) return { valid: true, keysRatio: 1 };
    const found = requiredKeys.filter((k) => Object.prototype.hasOwnProperty.call(parsed, k)).length;
    return { valid: true, keysRatio: found / requiredKeys.length };
  } catch {
    return { valid: false, keysRatio: 0 };
  }
}

export function evaluateKeywordCoverage(output: string, mustInclude: string[]): number {
  if (mustInclude.length === 0) return 1;
  const normOut = normalize(output);
  const hits = mustInclude.filter((kw) => normOut.includes(normalize(kw))).length;
  return hits / mustInclude.length;
}

export function evaluateTokenF1(output: string, reference: string): number {
  const tokenize = (s: string) =>
    normalize(s)
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length > 1);

  const pred = tokenize(output);
  const ref = tokenize(reference);
  if (pred.length === 0 || ref.length === 0) return 0;

  const refCounts = new Map<string, number>();
  for (const tok of ref) refCounts.set(tok, (refCounts.get(tok) ?? 0) + 1);

  let overlap = 0;
  for (const tok of pred) {
    const rem = refCounts.get(tok) ?? 0;
    if (rem > 0) {
      overlap++;
      refCounts.set(tok, rem - 1);
    }
  }

  if (overlap === 0) return 0;
  const precision = overlap / pred.length;
  const recall = overlap / ref.length;
  return (2 * precision * recall) / (precision + recall);
}

export function estimateCostUsd(
  inputTokens: number,
  outputTokens: number,
  model: Pick<ModelConfig, 'inputPricePer1M' | 'outputPricePer1M'>,
): number {
  return (
    (inputTokens / 1_000_000) * model.inputPricePer1M +
    (outputTokens / 1_000_000) * model.outputPricePer1M
  );
}

export function evaluateDeterministic(output: string, evalCase: EvalCase): DeterministicMetrics {
  const keywordCoverage = evaluateKeywordCoverage(output, evalCase.mustInclude);
  const tokenF1 = evaluateTokenF1(output, evalCase.expectedReference);
  const constraintPass = evalCase.maxWords
    ? countWords(output) <= evalCase.maxWords
    : true;

  let jsonValid: boolean | null = null;
  let jsonKeysRatio: number | null = null;

  if (evalCase.requireJson) {
    const res = evaluateJsonValidity(output, evalCase.requiredJsonKeys ?? []);
    jsonValid = res.valid;
    jsonKeysRatio = res.keysRatio;
  }

  // Weighted deterministic score (0..100)
  let score: number;
  if (evalCase.requireJson) {
    const jsonPart = (jsonValid ? 0.45 : 0) + (jsonKeysRatio ?? 0) * 0.2;
    score = (jsonPart + keywordCoverage * 0.25 + tokenF1 * 0.1) * 100;
  } else {
    const constraintPart = constraintPass ? 0.25 : 0;
    score = (keywordCoverage * 0.5 + tokenF1 * 0.25 + constraintPart) * 100;
  }

  return {
    jsonValid,
    jsonKeysRatio,
    keywordCoverage,
    constraintPass,
    tokenF1,
    deterministicScore: Math.round(Math.min(100, Math.max(0, score))),
  };
}

export function simulateRubricJudge(
  metrics: DeterministicMetrics,
  evalCase: EvalCase,
): JudgeEvaluation {
  const accuracy = Math.min(5, Math.max(1, Math.round((metrics.keywordCoverage * 0.65 + metrics.tokenF1 * 0.35) * 5)));
  const adherence = evalCase.requireJson
    ? metrics.jsonValid
      ? 5
      : 2
    : metrics.constraintPass
      ? 5
      : 2;
  const clarity = metrics.constraintPass ? 5 : 3;
  const overallPct = Math.round(((accuracy + adherence + clarity) / 15) * 100);

  const notes: string[] = [];
  if (evalCase.requireJson && !metrics.jsonValid) {
    notes.push('Quebrou o formato JSON estrito (incluiu texto extra ou sintaxe inválida).');
  }
  if (!metrics.constraintPass && evalCase.maxWords) {
    notes.push(`Ultrapassou o limite de ${evalCase.maxWords} palavras.`);
  }
  if (metrics.keywordCoverage < 1) {
    notes.push(`Cobriu ${Math.round(metrics.keywordCoverage * 100)}% dos critérios obrigatórios.`);
  }
  if (notes.length === 0) {
    notes.push('Cumpriu todos os critérios objetivos, formato e concisão esperados.');
  }

  return {
    accuracy,
    adherence,
    clarity,
    overallPct,
    rationale: notes.join(' '),
    judgeMode: 'rubric-sim',
  };
}

export function computeCompositeScore(
  deterministic: DeterministicMetrics,
  judge: JudgeEvaluation,
): number {
  return Math.round(deterministic.deterministicScore * 0.6 + judge.overallPct * 0.4);
}

export function aggregateByModel(
  models: ModelConfig[],
  results: CaseRunResult[],
): ModelAggregate[] {
  return models
    .map((model) => {
      const rows = results.filter((r) => r.modelId === model.id && !r.error);
      if (rows.length === 0) {
        return {
          model,
          avgScore: 0,
          avgDeterministic: 0,
          avgJudge: 0,
          avgLatencyMs: 0,
          p95LatencyMs: 0,
          totalCostUsd: 0,
          costPer1kUsd: 0,
          totalTokens: 0,
          passRate: 0,
          valueIndex: 0,
        };
      }

      const avg = (arr: number[]) => arr.reduce((s, v) => s + v, 0) / arr.length;
      const avgScore = Math.round(avg(rows.map((r) => r.finalScore)));
      const avgDeterministic = Math.round(avg(rows.map((r) => r.metrics.deterministicScore)));
      const avgJudge = Math.round(avg(rows.map((r) => r.judge.overallPct)));
      const latencies = rows.map((r) => r.latencyMs).sort((a, b) => a - b);
      const avgLatencyMs = Math.round(avg(latencies));
      const p95LatencyMs = latencies[Math.min(latencies.length - 1, Math.floor(latencies.length * 0.95))];
      const totalCostUsd = rows.reduce((s, r) => s + r.costUsd, 0);
      const costPer1kUsd = (totalCostUsd / rows.length) * 1000;
      const totalTokens = rows.reduce((s, r) => s + r.inputTokens + r.outputTokens, 0);
      const passRate = Math.round((rows.filter((r) => r.finalScore >= 75).length / rows.length) * 100);
      const valueIndex = costPer1kUsd > 0 ? Number((avgScore / (costPer1kUsd * 10)).toFixed(1)) : avgScore;

      return {
        model,
        avgScore,
        avgDeterministic,
        avgJudge,
        avgLatencyMs,
        p95LatencyMs,
        totalCostUsd,
        costPer1kUsd,
        totalTokens,
        passRate,
        valueIndex,
      };
    })
    .sort((a, b) => b.avgScore - a.avgScore);
}
