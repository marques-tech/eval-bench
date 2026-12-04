import { DEMO_OUTPUTS } from '../data/benchmarkCases';
import type {
  CaseRunResult,
  EvalCase,
  JudgeEvaluation,
  ModelConfig,
} from '../types/eval';
import {
  computeCompositeScore,
  estimateCostUsd,
  evaluateDeterministic,
  simulateRubricJudge,
  stripCodeFences,
} from './metrics';

interface GeminiGenerateResponse {
  candidates?: Array<{
    content?: { parts?: Array<{ text?: string }> };
  }>;
  usageMetadata?: {
    promptTokenCount?: number;
    candidatesTokenCount?: number;
  };
}

async function callGeminiModel(
  modelId: string,
  prompt: string,
  apiKey: string,
  jsonMode = false,
): Promise<{
  text: string;
  latencyMs: number;
  inputTokens: number;
  outputTokens: number;
}> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    modelId,
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const start = performance.now();
  const resp = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.2,
        ...(jsonMode ? { responseMimeType: 'application/json' } : {}),
      },
    }),
  });
  const latencyMs = Math.round(performance.now() - start);

  if (!resp.ok) {
    let msg = `HTTP ${resp.status}`;
    try {
      const err = await resp.json();
      if (err?.error?.message) msg = `${resp.status}: ${err.error.message}`;
    } catch {
      // ignore
    }
    throw new Error(msg);
  }

  const data = (await resp.json()) as GeminiGenerateResponse;
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? '';
  const inputTokens =
    data.usageMetadata?.promptTokenCount ?? Math.max(10, Math.round(prompt.length / 4));
  const outputTokens =
    data.usageMetadata?.candidatesTokenCount ?? Math.max(5, Math.round(text.length / 4));

  return { text, latencyMs, inputTokens, outputTokens };
}

async function evaluateWithLlmJudge(
  evalCase: EvalCase,
  candidateOutput: string,
  apiKey: string,
): Promise<JudgeEvaluation> {
  const judgePrompt = `Você é um avaliador rigoroso de LLMs (LLM-as-a-Judge).
Avalie a resposta do modelo para o desafio abaixo usando uma escala inteira de 0 a 5 para:
- accuracy (precisão factual/lógica)
- adherence (aderência às instruções, formato JSON ou limite de palavras)
- clarity (clareza e objetividade)

Responda APENAS com JSON válido: {"accuracy": 0-5, "adherence": 0-5, "clarity": 0-5, "rationale": "justificativa curta em PT-BR"}

Desafio: ${evalCase.prompt}
Referência esperada: ${evalCase.expectedReference}
Resposta avaliada: ${candidateOutput}`;

  const res = await callGeminiModel('gemini-3.8-flash', judgePrompt, apiKey, true);
  const parsed = JSON.parse(stripCodeFences(res.text)) as {
    accuracy: number;
    adherence: number;
    clarity: number;
    rationale: string;
  };

  const clamp5 = (n: number) => Math.min(5, Math.max(0, Math.round(Number(n) || 0)));
  const accuracy = clamp5(parsed.accuracy);
  const adherence = clamp5(parsed.adherence);
  const clarity = clamp5(parsed.clarity);

  return {
    accuracy,
    adherence,
    clarity,
    overallPct: Math.round(((accuracy + adherence + clarity) / 15) * 100),
    rationale: parsed.rationale || 'Avaliado via Gemini 3.8 Flash Judge.',
    judgeMode: 'llm-judge',
  };
}

export async function runEvalSuite(params: {
  cases: EvalCase[];
  models: ModelConfig[];
  apiKey: string;
  useLlmJudge: boolean;
  onProgress?: (completed: number, total: number, label: string) => void;
}): Promise<CaseRunResult[]> {
  const { cases, models, apiKey, useLlmJudge, onProgress } = params;
  const trimmedKey = apiKey.trim();
  const isLive = Boolean(trimmedKey);
  const totalSteps = cases.length * models.length;
  let completed = 0;

  const results: CaseRunResult[] = [];

  for (const evalCase of cases) {
    for (const model of models) {
      onProgress?.(completed, totalSteps, `${model.label} · ${evalCase.title}`);

      if (!isLive) {
        // Short natural delay in demo mode so the user sees the pipeline executing
        await new Promise((r) => setTimeout(r, 90));
        const demo = DEMO_OUTPUTS[model.id]?.[evalCase.id];
        const output =
          demo?.output ??
          `[Demo ${model.label}] Resposta simulada para "${evalCase.title}": ${evalCase.expectedReference}`;
        const latencyMs = demo?.latencyMs ?? (model.id.includes('lite') ? 260 : 620);
        const inputTokens = demo?.inputTokens ?? Math.round(evalCase.prompt.length / 4);
        const outputTokens = demo?.outputTokens ?? Math.round(output.length / 4);

        const metrics = evaluateDeterministic(output, evalCase);
        const judge = simulateRubricJudge(metrics, evalCase);
        const costUsd = estimateCostUsd(inputTokens, outputTokens, model);

        results.push({
          caseId: evalCase.id,
          modelId: model.id,
          output,
          latencyMs,
          inputTokens,
          outputTokens,
          costUsd,
          metrics,
          judge,
          finalScore: computeCompositeScore(metrics, judge),
          mode: 'demo',
        });
      } else {
        try {
          const live = await callGeminiModel(model.id, evalCase.prompt, trimmedKey, false);
          const metrics = evaluateDeterministic(live.text, evalCase);
          let judge: JudgeEvaluation;

          if (useLlmJudge) {
            try {
              judge = await evaluateWithLlmJudge(evalCase, live.text, trimmedKey);
            } catch {
              judge = simulateRubricJudge(metrics, evalCase);
            }
          } else {
            judge = simulateRubricJudge(metrics, evalCase);
          }

          const costUsd = estimateCostUsd(live.inputTokens, live.outputTokens, model);
          results.push({
            caseId: evalCase.id,
            modelId: model.id,
            output: live.text,
            latencyMs: live.latencyMs,
            inputTokens: live.inputTokens,
            outputTokens: live.outputTokens,
            costUsd,
            metrics,
            judge,
            finalScore: computeCompositeScore(metrics, judge),
            mode: 'live',
          });
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Erro desconhecido';
          const emptyMetrics = evaluateDeterministic('', evalCase);
          const emptyJudge = simulateRubricJudge(emptyMetrics, evalCase);
          results.push({
            caseId: evalCase.id,
            modelId: model.id,
            output: '',
            latencyMs: 0,
            inputTokens: 0,
            outputTokens: 0,
            costUsd: 0,
            metrics: emptyMetrics,
            judge: { ...emptyJudge, rationale: `Erro na chamada: ${message}` },
            finalScore: 0,
            mode: 'live',
            error: message,
          });
        }
      }

      completed++;
      onProgress?.(completed, totalSteps, `${model.label} · ${evalCase.title}`);
    }
  }

  return results;
}
