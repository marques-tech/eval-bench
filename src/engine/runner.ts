import { DEMO_OUTPUTS } from '../data/benchmarkCases';
import type {
  CaseRunResult,
  EvalCase,
  JudgeEvaluation,
  ModelConfig,
  ProviderKeys,
} from '../types/eval';
import {
  computeCompositeScore,
  estimateCostUsd,
  evaluateDeterministic,
  simulateRubricJudge,
  stripCodeFences,
} from './metrics';

interface ProviderCallOutput {
  text: string;
  latencyMs: number;
  inputTokens: number;
  outputTokens: number;
}

async function callGeminiDirect(
  apiModel: string,
  prompt: string,
  apiKey: string,
  jsonMode = false,
): Promise<ProviderCallOutput> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    apiModel,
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

  const data = await resp.json();
  const text: string = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? '';
  const inputTokens =
    data?.usageMetadata?.promptTokenCount ?? Math.max(10, Math.round(prompt.length / 4));
  const outputTokens =
    data?.usageMetadata?.candidatesTokenCount ?? Math.max(5, Math.round(text.length / 4));

  return { text, latencyMs, inputTokens, outputTokens };
}

async function callOpenAICompatible(
  endpoint: string,
  apiModel: string,
  prompt: string,
  apiKey: string,
  extraHeaders: Record<string, string> = {},
): Promise<ProviderCallOutput> {
  const start = performance.now();
  const resp = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
      ...extraHeaders,
    },
    body: JSON.stringify({
      model: apiModel,
      temperature: 0.2,
      messages: [{ role: 'user', content: prompt }],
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

  const data = await resp.json();
  const text: string = data?.choices?.[0]?.message?.content?.trim() ?? '';
  const inputTokens =
    data?.usage?.prompt_tokens ?? Math.max(10, Math.round(prompt.length / 4));
  const outputTokens =
    data?.usage?.completion_tokens ?? Math.max(5, Math.round(text.length / 4));

  return { text, latencyMs, inputTokens, outputTokens };
}

async function callModelByProvider(
  model: ModelConfig,
  prompt: string,
  keys: ProviderKeys,
): Promise<ProviderCallOutput> {
  if (model.provider === 'gemini') {
    return callGeminiDirect(model.apiModel, prompt, keys.gemini.trim(), false);
  }
  if (model.provider === 'openrouter') {
    return callOpenAICompatible(
      'https://openrouter.ai/api/v1/chat/completions',
      model.apiModel,
      prompt,
      keys.openrouter.trim(),
      {
        'HTTP-Referer': window.location.origin,
        'X-Title': 'EvalBench',
      },
    );
  }
  return callOpenAICompatible(
    'https://api.groq.com/openai/v1/chat/completions',
    model.apiModel,
    prompt,
    keys.groq.trim(),
  );
}

async function evaluateWithLlmJudge(
  evalCase: EvalCase,
  candidateOutput: string,
  keys: ProviderKeys,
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

  let rawText = '';
  if (keys.gemini.trim()) {
    const res = await callGeminiDirect('gemini-3.8-flash', judgePrompt, keys.gemini.trim(), true);
    rawText = res.text;
  } else if (keys.groq.trim()) {
    const res = await callOpenAICompatible(
      'https://api.groq.com/openai/v1/chat/completions',
      'llama-3.3-70b-versatile',
      judgePrompt,
      keys.groq.trim(),
    );
    rawText = res.text;
  } else {
    const res = await callOpenAICompatible(
      'https://openrouter.ai/api/v1/chat/completions',
      'openai/gpt-4o-mini',
      judgePrompt,
      keys.openrouter.trim(),
      { 'HTTP-Referer': window.location.origin, 'X-Title': 'EvalBench' },
    );
    rawText = res.text;
  }

  const parsed = JSON.parse(stripCodeFences(rawText)) as {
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
    rationale: parsed.rationale || 'Avaliado via LLM-as-a-Judge.',
    judgeMode: 'llm-judge',
  };
}

export async function runEvalSuite(params: {
  cases: EvalCase[];
  models: ModelConfig[];
  keys: ProviderKeys;
  useLlmJudge: boolean;
  onProgress?: (completed: number, total: number, label: string) => void;
}): Promise<CaseRunResult[]> {
  const { cases, models, keys, useLlmJudge, onProgress } = params;
  const hasAnyJudgeKey = Boolean(keys.gemini.trim() || keys.openrouter.trim() || keys.groq.trim());
  const totalSteps = cases.length * models.length;
  let completed = 0;

  const results: CaseRunResult[] = [];

  for (const evalCase of cases) {
    for (const model of models) {
      onProgress?.(completed, totalSteps, `${model.label} · ${evalCase.title}`);
      const hasProviderKey = Boolean(keys[model.provider]?.trim());

      if (!hasProviderKey) {
        await new Promise((r) => setTimeout(r, 70));
        const demo = DEMO_OUTPUTS[model.id]?.[evalCase.id];
        const output =
          demo?.output ??
          `[Demo ${model.label}] ${evalCase.expectedReference}`;
        const latencyMs = demo?.latencyMs ?? 500;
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
          const live = await callModelByProvider(model, evalCase.prompt, keys);
          const metrics = evaluateDeterministic(live.text, evalCase);
          let judge: JudgeEvaluation;

          if (useLlmJudge && hasAnyJudgeKey) {
            try {
              judge = await evaluateWithLlmJudge(evalCase, live.text, keys);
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
