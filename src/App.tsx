import { useEffect, useMemo, useState } from 'react';
import {
  FlaskConical,
  KeyRound,
  Moon,
  Play,
  Plus,
  Sparkles,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import { CustomCaseModal } from './components/CustomCaseModal';
import { LeaderboardPanel } from './components/LeaderboardPanel';
import { SideBySideCompare } from './components/SideBySideCompare';
import { TradeoffCharts } from './components/TradeoffCharts';
import { DEFAULT_EVAL_CASES } from './data/benchmarkCases';
import { BENCHMARK_MODELS } from './data/models';
import { aggregateByModel } from './engine/metrics';
import { runEvalSuite } from './engine/runner';
import type { CaseRunResult, EvalCase } from './types/eval';

const THEME_KEY = 'evalbench_theme_v1';
const API_KEY_STORAGE = 'evalbench_gemini_key_v1';

export function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  const [apiKey, setApiKey] = useState<string>(
    () => localStorage.getItem(API_KEY_STORAGE) ?? '',
  );
  const [apiDraft, setApiDraft] = useState('');
  const [isApiModalOpen, setIsApiModalOpen] = useState(false);
  const [isCaseModalOpen, setIsCaseModalOpen] = useState(false);

  const [cases, setCases] = useState<EvalCase[]>(DEFAULT_EVAL_CASES);
  const [selectedModelIds, setSelectedModelIds] = useState<string[]>(
    BENCHMARK_MODELS.map((m) => m.id),
  );
  const [useLlmJudge, setUseLlmJudge] = useState(true);

  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0, label: '' });
  const [results, setResults] = useState<CaseRunResult[]>([]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  const activeModels = useMemo(
    () => BENCHMARK_MODELS.filter((m) => selectedModelIds.includes(m.id)),
    [selectedModelIds],
  );

  const aggregates = useMemo(
    () => (results.length > 0 ? aggregateByModel(activeModels, results) : []),
    [activeModels, results],
  );

  const toggleModel = (id: string) => {
    setSelectedModelIds((prev) => {
      if (prev.includes(id)) {
        if (prev.length === 1) return prev; // keep at least 1 model selected
        return prev.filter((x) => x !== id);
      }
      return [...prev, id];
    });
  };

  const handleRunSuite = async () => {
    if (activeModels.length === 0 || cases.length === 0) return;
    setIsRunning(true);
    setProgress({ done: 0, total: cases.length * activeModels.length, label: 'Iniciando suíte...' });
    try {
      const out = await runEvalSuite({
        cases,
        models: activeModels,
        apiKey,
        useLlmJudge: Boolean(apiKey) && useLlmJudge,
        onProgress: (done, total, label) => setProgress({ done, total, label }),
      });
      setResults(out);
    } finally {
      setIsRunning(false);
    }
  };

  const handleSaveApiKey = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = apiDraft.trim();
    setApiKey(cleaned);
    if (cleaned) localStorage.setItem(API_KEY_STORAGE, cleaned);
    else localStorage.removeItem(API_KEY_STORAGE);
    setIsApiModalOpen(false);
  };

  const progressPct =
    progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0;

  return (
    <div className="app-wrap">
      <header className="top-header">
        <div className="brand-row">
          <div className="brand-mark" aria-hidden="true">
            <FlaskConical size={20} />
          </div>
          <div>
            <h1 className="brand-title">EvalBench</h1>
            <p className="brand-sub">
              Framework de LLM Evals · Qualidade, Custo & Latência entre Modelos
            </p>
          </div>
        </div>

        <div className="header-right">
          <span className={`status-chip ${apiKey ? 'live' : ''}`}>
            <span className="dot" />
            {apiKey ? 'API Real (Gemini)' : 'Modo Demo (Offline)'}
          </span>

          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              setApiDraft(apiKey);
              setIsApiModalOpen(true);
            }}
          >
            {apiKey ? <Sparkles size={15} /> : <KeyRound size={15} />}
            {apiKey ? 'Chave Conectada' : 'Conectar Gemini API'}
          </button>

          <button
            type="button"
            className="icon-btn"
            aria-label="Alternar tema"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          >
            {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
          </button>
        </div>
      </header>

      {/* Suite Configuration Panel */}
      <section className="panel">
        <div className="panel-head">
          <div>
            <h2 className="panel-title">Configurar Suíte de Avaliação</h2>
            <p className="panel-sub">
              Selecione os modelos e os desafios para comparar qualidade, latência e custo lado a lado
            </p>
          </div>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setIsCaseModalOpen(true)}
          >
            <Plus size={15} />
            Novo Desafio
          </button>
        </div>

        <div className="setup-grid">
          {/* Cases list */}
          <div>
            <div className="prompt-label">Desafios na Suíte ({cases.length})</div>
            <div className="model-chips">
              {cases.map((c) => (
                <div key={c.id} className="model-toggle" style={{ cursor: 'default' }}>
                  <div>
                    <div className="model-name">{c.title}</div>
                    <div className="model-meta">
                      {c.requireJson ? 'JSON estrito · ' : ''}
                      {c.maxWords ? `Máx ${c.maxWords} palavras · ` : ''}
                      {c.mustInclude.length} critérios obrigatórios
                    </div>
                  </div>
                  {cases.length > 1 && (
                    <button
                      type="button"
                      className="btn btn-ghost"
                      style={{ padding: 6 }}
                      title="Remover desafio"
                      onClick={() => setCases((prev) => prev.filter((x) => x.id !== c.id))}
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Models list */}
          <div>
            <div className="prompt-label">Modelos Comparados ({activeModels.length})</div>
            <div className="model-chips">
              {BENCHMARK_MODELS.map((m) => {
                const active = selectedModelIds.includes(m.id);
                return (
                  <button
                    key={m.id}
                    type="button"
                    className={`model-toggle ${active ? 'active' : ''}`}
                    onClick={() => toggleModel(m.id)}
                  >
                    <div className="model-left">
                      <span className="color-bar" style={{ backgroundColor: m.color }} />
                      <div>
                        <div className="model-name">{m.label}</div>
                        <div className="model-meta">{m.description}</div>
                      </div>
                    </div>
                    <span className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                      ${m.inputPricePer1M}/${m.outputPricePer1M}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="run-controls">
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={useLlmJudge}
              disabled={!apiKey}
              onChange={(e) => setUseLlmJudge(e.target.checked)}
            />
            Usar <strong>LLM-as-a-Judge</strong> (Gemini 3.8 Flash avalia cada resposta no modo API Real)
          </label>

          <button
            type="button"
            className="btn btn-primary"
            disabled={isRunning}
            onClick={handleRunSuite}
          >
            <Play size={15} />
            {isRunning
              ? 'Executando Evals...'
              : apiKey
                ? `Rodar Benchmark Real (${cases.length * activeModels.length} chamadas)`
                : `Rodar Benchmark Demo (${cases.length * activeModels.length} testes)`}
          </button>
        </div>

        {isRunning && (
          <div className="progress-wrap">
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}>
              <span style={{ color: 'var(--text-muted)' }}>{progress.label}</span>
              <span className="mono">{progressPct}%</span>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${progressPct}%` }} />
            </div>
          </div>
        )}
      </section>

      {results.length > 0 && (
        <>
          <LeaderboardPanel aggregates={aggregates} results={results} />
          <TradeoffCharts aggregates={aggregates} />
          <SideBySideCompare cases={cases} models={activeModels} results={results} />
        </>
      )}

      {isCaseModalOpen && (
        <CustomCaseModal
          onAdd={(newCase) => setCases((prev) => [...prev, newCase])}
          onClose={() => setIsCaseModalOpen(false)}
        />
      )}

      {isApiModalOpen && (
        <div
          className="modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsApiModalOpen(false);
          }}
        >
          <div className="modal-card" role="dialog" aria-modal="true" aria-labelledby="api-modal-t">
            <div className="panel-head" style={{ marginBottom: 10 }}>
              <h2 id="api-modal-t" className="panel-title">
                Conectar Google Gemini API
              </h2>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setIsApiModalOpen(false)}
                aria-label="Fechar"
              >
                <X size={17} />
              </button>
            </div>
            <p className="panel-sub" style={{ marginBottom: 14 }}>
              Cole sua chave gratuita do{' '}
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noreferrer"
                style={{ color: 'var(--brand)', fontWeight: 600 }}
              >
                Google AI Studio
              </a>{' '}
              para rodar o benchmark real medindo latência (ms), tokens reais e LLM-as-a-Judge. Fica
              salva localmente no seu navegador.
            </p>
            <form onSubmit={handleSaveApiKey} className="form-stack">
              <div className="field">
                <label htmlFor="eval-api-key">Gemini API Key</label>
                <input
                  id="eval-api-key"
                  type="password"
                  placeholder="AQ... ou AIza..."
                  value={apiDraft}
                  onChange={(e) => setApiDraft(e.target.value)}
                  autoComplete="off"
                />
              </div>
              <div className="modal-actions">
                {apiKey && (
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => {
                      setApiKey('');
                      localStorage.removeItem(API_KEY_STORAGE);
                      setIsApiModalOpen(false);
                    }}
                  >
                    Desconectar
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setIsApiModalOpen(false)}
                >
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  Salvar chave
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
