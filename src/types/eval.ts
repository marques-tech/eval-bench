export type EvalCategory = 'json' | 'reasoning' | 'summary' | 'code';

export type ProviderId = 'gemini' | 'openrouter' | 'groq';

export interface ProviderKeys {
  gemini: string;
  openrouter: string;
  groq: string;
}

export interface ModelConfig {
  id: string; // unique id in UI
  apiModel: string; // actual model string sent to provider API
  provider: ProviderId;
  providerLabel: string;
  label: string;
  tier: string;
  inputPricePer1M: number; // USD per 1M input tokens (0 for free tier)
  outputPricePer1M: number; // USD per 1M output tokens
  color: string;
  description: string;
  isFreeTier?: boolean;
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
  jsonValid: boolean | null;
  jsonKeysRatio: number | null;
  keywordCoverage: number;
  constraintPass: boolean;
  tokenF1: number;
  deterministicScore: number;
}

export interface JudgeEvaluation {
  accuracy: number;
  adherence: number;
  clarity: number;
  overallPct: number;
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
  finalScore: number;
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
  passRate: number;
  valueIndex: number;
}
