import { Download, Trophy } from 'lucide-react';
import type { CaseRunResult, ModelAggregate } from '../types/eval';

interface LeaderboardPanelProps {
  aggregates: ModelAggregate[];
  results: CaseRunResult[];
}

function scoreTone(score: number): 'good' | 'warn' | 'bad' {
  if (score >= 82) return 'good';
  if (score >= 65) return 'warn';
  return 'bad';
}

export function LeaderboardPanel({ aggregates, results }: LeaderboardPanelProps) {
  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      leaderboard: aggregates,
      runs: results,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `evalbench-report-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="panel" aria-label="Leaderboard de modelos">
      <div className="panel-head">
        <div>
          <h2 className="panel-title">Leaderboard de Modelos</h2>
          <p className="panel-sub">
            Ranking combinado: 60% métricas determinísticas (JSON, keywords, F1, limites) + 40% Juiz (rubrica / LLM-as-a-Judge)
          </p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={handleExportJson}>
          <Download size={14} />
          Exportar Relatório JSON
        </button>
      </div>

      <div className="table-scroll">
        <table className="bench-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Modelo</th>
              <th>Score Final</th>
              <th>Determinístico</th>
              <th>Juiz</th>
              <th>Pass Rate (≥75)</th>
              <th>Latência Média</th>
              <th>P95</th>
              <th>Custo / 1k reqs</th>
            </tr>
          </thead>
          <tbody>
            {aggregates.map((row, idx) => (
              <tr key={row.model.id}>
                <td className="mono" style={{ fontWeight: 700 }}>
                  {idx === 0 ? <Trophy size={15} style={{ color: 'var(--warn)' }} /> : `#${idx + 1}`}
                </td>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span
                      style={{
                        width: 9,
                        height: 9,
                        borderRadius: 999,
                        backgroundColor: row.model.color,
                        flexShrink: 0,
                      }}
                    />
                    <div>
                      <div style={{ fontWeight: 700 }}>{row.model.label}</div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                        {row.model.tier}
                      </div>
                    </div>
                  </div>
                </td>
                <td>
                  <span className={`score-pill mono ${scoreTone(row.avgScore)}`}>
                    {row.avgScore}/100
                  </span>
                </td>
                <td className="mono">{row.avgDeterministic}%</td>
                <td className="mono">{row.avgJudge}%</td>
                <td className="mono">{row.passRate}%</td>
                <td className="mono">{row.avgLatencyMs} ms</td>
                <td className="mono" style={{ color: 'var(--text-muted)' }}>
                  {row.p95LatencyMs} ms
                </td>
                <td className="mono" style={{ fontWeight: 600 }}>
                  ${row.costPer1kUsd.toFixed(4)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
