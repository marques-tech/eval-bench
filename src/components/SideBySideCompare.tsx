import { useState } from 'react';
import type { CaseRunResult, EvalCase, ModelConfig } from '../types/eval';

interface SideBySideCompareProps {
  cases: EvalCase[];
  models: ModelConfig[];
  results: CaseRunResult[];
}

export function SideBySideCompare({ cases, models, results }: SideBySideCompareProps) {
  const [activeCaseId, setActiveCaseId] = useState<string>(cases[0]?.id ?? '');
  const currentCase = cases.find((c) => c.id === activeCaseId) ?? cases[0];
  if (!currentCase) return null;

  const caseResults = results.filter((r) => r.caseId === currentCase.id);

  return (
    <section className="panel" aria-label="Comparação lado a lado">
      <div className="panel-head">
        <div>
          <h2 className="panel-title">Comparação Lado a Lado por Desafio</h2>
          <p className="panel-sub">
            Inspecione exatamente como cada modelo respondeu ao mesmo prompt e por que recebeu aquela nota
          </p>
        </div>
      </div>

      <div className="case-tabs" role="tablist">
        {cases.map((c) => (
          <button
            key={c.id}
            type="button"
            className={`case-tab ${c.id === currentCase.id ? 'active' : ''}`}
            onClick={() => setActiveCaseId(c.id)}
          >
            {c.title}
          </button>
        ))}
      </div>

      <div className="prompt-box">
        <div className="prompt-label">Prompt do Desafio</div>
        <div>{currentCase.prompt}</div>
        <div className="metric-tags" style={{ marginTop: 10 }}>
          {currentCase.requireJson && <span className="metric-tag">Exige JSON estrito</span>}
          {currentCase.maxWords && (
            <span className="metric-tag">Máx. {currentCase.maxWords} palavras</span>
          )}
          {currentCase.mustInclude.length > 0 && (
            <span className="metric-tag">
              Termos esperados: {currentCase.mustInclude.join(', ')}
            </span>
          )}
        </div>
      </div>

      <div className="diff-grid">
        {caseResults.map((res) => {
          const model = models.find((m) => m.id === res.modelId);
          const tone = res.finalScore >= 82 ? 'good' : res.finalScore >= 65 ? 'warn' : 'bad';

          return (
            <article key={`${res.caseId}-${res.modelId}`} className="diff-card">
              <div className="diff-head">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span
                    style={{
                      width: 9,
                      height: 9,
                      borderRadius: 999,
                      backgroundColor: model?.color ?? 'var(--brand)',
                    }}
                  />
                  <strong>{model?.label ?? res.modelId}</strong>
                  <span className="metric-tag" style={{ fontSize: 10.5 }}>
                    {res.mode === 'live' ? 'API Real' : 'Demo'}
                  </span>
                </div>
                <span className={`score-pill mono ${tone}`}>{res.finalScore}/100</span>
              </div>

              {res.error ? (
                <pre className="diff-output" style={{ color: 'var(--bad)' }}>
                  Erro: {res.error}
                </pre>
              ) : (
                <pre className="diff-output">{res.output}</pre>
              )}

              <div className="metric-tags mono">
                <span className="metric-tag">{res.latencyMs} ms</span>
                <span className="metric-tag">
                  {res.inputTokens}→{res.outputTokens} tok
                </span>
                <span className="metric-tag">${(res.costUsd * 1000).toFixed(4)}/1k</span>
                {res.metrics.jsonValid !== null && (
                  <span className="metric-tag">
                    JSON: {res.metrics.jsonValid ? 'OK' : 'Falhou'}
                  </span>
                )}
                <span className="metric-tag">
                  Keywords: {Math.round(res.metrics.keywordCoverage * 100)}%
                </span>
                <span className="metric-tag">
                  F1: {Math.round(res.metrics.tokenF1 * 100)}%
                </span>
              </div>

              <div className="judge-box">
                <strong>
                  {res.judge.judgeMode === 'llm-judge' ? 'Juiz Gemini 3.8' : 'Rubrica'}:
                </strong>{' '}
                Precisão {res.judge.accuracy}/5 · Aderência {res.judge.adherence}/5 · Clareza{' '}
                {res.judge.clarity}/5 — {res.judge.rationale}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
