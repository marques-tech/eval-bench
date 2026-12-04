export type EvalCategory = 'json' | 'reasoning' | 'summary' | 'code';

export interface ModelConfig {
  id: string;
  label: string;
  tier: 'Frontier Flash' | 'Balanced' | 'Ultra-Fast Lite';
  inputPricePer1M: number; // USD per 1M input tokens
  outputPricePer1M: number; // USD per 1M output tokens
  color: string;
  description: string;
}

export interface EvalCase {
  id: string;
  title: string;
  category: EvalCategory;
  prompt: string;
  expectedReference: string;
  mustInclude: string[];
  requireJson?: boolean;
  requiredJsonKeys?: string[];
  maxWords?: number;
}

export interface DeterministicMetrics {
  jsonValid: boolean | null; // null when not applicable
  jsonKeysRatio: number | null;
  keywordCoverage: number; // 0..1
  constraintPass: boolean;
  tokenF1: number; // 0..1
  deterministicScore: number; // 0..100
}

export interface JudgeEvaluation {
  accuracy: number; // 0..5
  adherence: number; // 0..5
  clarity: number; // 0..5
  overallPct: number; // 0..100
  rationale: string;
  judgeMode: 'llm-judge' | 'rubric-sim';
}

export interface CaseRunResult {
  caseId: string;
  modelId: string;
  output: string;
  latencyMs: number;
  inputTokens: number;
  outputTokens: number;
  costUsd: number;
  metrics: DeterministicMetrics;
  judge: JudgeEvaluation;
  finalScore: number; // 0..100
  mode: 'live' | 'demo';
  error?: string;
}

export interface ModelAggregate {
  model: ModelConfig;
  avgScore: number;
  avgDeterministic: number;
  avgJudge: number;
  avgLatencyMs: number;
  p95LatencyMs: number;
  totalCostUsd: number;
  costPer1kUsd: number;
  totalTokens: number;
  passRate: number; // % of cases >= 75
  valueIndex: number; // quality per cost efficiency
}
