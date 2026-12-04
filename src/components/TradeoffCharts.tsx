import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import type { ModelAggregate } from '../types/eval';

interface TradeoffChartsProps {
  aggregates: ModelAggregate[];
}

export function TradeoffCharts({ aggregates }: TradeoffChartsProps) {
  const scatterData = aggregates.map((a) => ({
    name: a.model.label,
    latencyMs: a.avgLatencyMs,
    score: a.avgScore,
    costPer1k: Number(a.costPer1kUsd.toFixed(4)),
    color: a.model.color,
  }));

  const costData = aggregates.map((a) => ({
    name: a.model.label.replace('Gemini ', ''),
    costPer1k: Number(a.costPer1kUsd.toFixed(4)),
    score: a.avgScore,
    color: a.model.color,
  }));

  return (
    <section className="charts-2col" aria-label="Gráficos de trade-off">
      <div className="panel" style={{ marginBottom: 0 }}>
        <div className="panel-head">
          <div>
            <h2 className="panel-title">Fronteira Qualidade × Latência</h2>
            <p className="panel-sub">
              Canto superior esquerdo = mais inteligente e mais rápido
            </p>
          </div>
        </div>
        <div style={{ width: '100%', height: 240 }}>
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 10, right: 18, left: -12, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis
                type="number"
                dataKey="latencyMs"
                name="Latência"
                unit="ms"
                tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                type="number"
                dataKey="score"
                name="Qualidade"
                domain={[0, 100]}
                unit="%"
                tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <ZAxis range={[140, 140]} />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const item = payload[0].payload;
                  return (
                    <div className="chart-tooltip">
                      <div style={{ fontWeight: 700, marginBottom: 4 }}>{item.name}</div>
                      <div className="mono">Score: {item.score}/100</div>
                      <div className="mono">Latência: {item.latencyMs} ms</div>
                      <div className="mono">Custo/1k: ${item.costPer1k}</div>
                    </div>
                  );
                }}
              />
              <Scatter data={scatterData}>
                {scatterData.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Scatter>
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="panel" style={{ marginBottom: 0 }}>
        <div className="panel-head">
          <div>
            <h2 className="panel-title">Custo Estimado por 1.000 Chamadas (USD)</h2>
            <p className="panel-sub">
              Comparação direta de custo operacional baseado nos tokens reais
            </p>
          </div>
        </div>
        <div style={{ width: '100%', height: 240 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={costData} margin={{ top: 10, right: 14, left: -8, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
              <XAxis
                dataKey="name"
                tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => `$${v}`}
              />
              <Tooltip
                cursor={{ fill: 'var(--surface-subtle)' }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const item = payload[0].payload;
                  return (
                    <div className="chart-tooltip">
                      <div style={{ fontWeight: 700, marginBottom: 3 }}>Gemini {item.name}</div>
                      <div className="mono">${item.costPer1k} / 1k chamadas</div>
                      <div className="mono">Qualidade média: {item.score}/100</div>
                    </div>
                  );
                }}
              />
              <Bar dataKey="costPer1k" radius={[6, 6, 0, 0]} maxBarSize={48}>
                {costData.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
}
