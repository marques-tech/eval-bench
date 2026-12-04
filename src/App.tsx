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
import type { CaseRunResult, EvalCase, ProviderKeys } from './types/eval';

const THEME_KEY = 'evalbench_theme_v1';
const KEYS_STORAGE = 'evalbench_provider_keys_v1';

function loadKeys(): ProviderKeys {
  try {
    const raw = localStorage.getItem(KEYS_STORAGE);
    if (raw) {
      const p = JSON.parse(raw);
      return {
        gemini: String(p.gemini || ''),
        openrouter: String(p.openrouter || ''),
        groq: String(p.groq || ''),
      };
    }
    const legacy = localStorage.getItem('evalbench_gemini_key_v1') || '';
    return { gemini: legacy, openrouter: '', groq: '' };
  } catch {
    return { gemini: '', openrouter: '', groq: '' };
  }
}

export function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  const [keys, setKeys] = useState<ProviderKeys>(loadKeys);
  const [keysDraft, setKeysDraft] = useState<ProviderKeys>(keys);
  const [isApiModalOpen, setIsApiModalOpen] = useState(false);
  const [isCaseModalOpen, setIsCaseModalOpen] = useState(false);

  const [cases, setCases] = useState<EvalCase[]>(DEFAULT_EVAL_CASES);
  const [selectedModelIds, setSelectedModelIds] = useState<string[]>([
    'gemini-3.8-flash',
    'openai-gpt-4o-mini',
    'anthropic-claude-haiku',
    'xai-grok-3-mini',
    'perplexity-sonar',
    'groq-llama-70b',
  ]);
  const [useLlmJudge, setUseLlmJudge] = useState(true);

  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0, label: '' });
  const [results, setResults] = useState<CaseRunResult[]>([]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  const connectedCount = [keys.gemini, keys.openrouter, keys.groq].filter((k) => k.trim()).length;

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
        if (prev.length === 1) return prev;
        return prev.filter((x) => x !== id);
      }
      return [...prev, id];
    });
  };

  const handleRunSuite = async () => {
    if (activeModels.length === 0 || cases.length === 0) return;
    setIsRunning(true);
    setProgress({
      done: 0,
      total: cases.length * activeModels.length,
      label: 'Iniciando suíte multi-provedor...',
    });
    try {
      const out = await runEvalSuite({
        cases,
        models: activeModels,
        keys,
        useLlmJudge: connectedCount > 0 && useLlmJudge,
        onProgress: (done, total, label) => setProgress({ done, total, label }),
      });
      setResults(out);
    } finally {
      setIsRunning(false);
    }
  };

  const handleSaveKeys = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned: ProviderKeys = {
      gemini: keysDraft.gemini.trim(),
      openrouter: keysDraft.openrouter.trim(),
      groq: keysDraft.groq.trim(),
    };
    setKeys(cleaned);
    localStorage.setItem(KEYS_STORAGE, JSON.stringify(cleaned));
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
              LLM Evals Multi-Provedor · Gemini, ChatGPT, Claude, Grok, Perplexity & Llama
            </p>
          </div>
        </div>

        <div className="header-right">
          <span className={`status-chip ${connectedCount > 0 ? 'live' : ''}`}>
            <span className="dot" />
            {connectedCount > 0
              ? `${connectedCount} provedor(es) conectado(s)`
              : 'Modo Demo (Offline)'}
          </span>

          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              setKeysDraft(keys);
              setIsApiModalOpen(true);
            }}
          >
            {connectedCount > 0 ? <Sparkles size={15} /> : <KeyRound size={15} />}
            Provedores & Chaves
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
              Modelos com chave conectada rodam em API Real; os demais rodam em Demo automaticamente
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
                const isLiveReady = Boolean(keys[m.provider]?.trim());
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
                        <div className="model-name">
                          {m.label}{' '}
                          <span
                            style={{
                              fontSize: 10.5,
                              fontWeight: 600,
                              color: isLiveReady ? 'var(--good)' : 'var(--text-faint)',
                              marginLeft: 4,
                            }}
                          >
                            {isLiveReady ? '● Live' : '○ Demo'}
                          </span>
                        </div>
                        <div className="model-meta">
                          {m.providerLabel} · {m.description}
                        </div>
                      </div>
                    </div>
                    <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                      {m.inputPricePer1M === 0 && m.outputPricePer1M === 0
                        ? 'Grátis'
                        : `$${m.inputPricePer1M}/${m.outputPricePer1M}`}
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
              disabled={connectedCount === 0}
              onChange={(e) => setUseLlmJudge(e.target.checked)}
            />
            Usar <strong>LLM-as-a-Judge</strong> nas chamadas reais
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
              : `Rodar Benchmark (${cases.length * activeModels.length} testes)`}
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
                Provedores & Chaves de API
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
              Conecte 1 ou mais provedores (salvos localmente no seu navegador). Modelos sem chave
              continuam rodando no <strong>Modo Demo</strong>.
            </p>
            <form onSubmit={handleSaveKeys} className="form-stack">
              <div className="field">
                <label htmlFor="key-gemini">
                  Google AI Studio (Gemini 3.8 Flash / 3.5 Lite — Grátis) ·{' '}
                  <a
                    href="https://aistudio.google.com/apikey"
                    target="_blank"
                    rel="noreferrer"
                    style={{ color: 'var(--brand)' }}
                  >
                    Gerar chave
                  </a>
                </label>
                <input
                  id="key-gemini"
                  type="password"
                  placeholder="AQ... ou AIza..."
                  value={keysDraft.gemini}
                  onChange={(e) => setKeysDraft((k) => ({ ...k, gemini: e.target.value }))}
                  autoComplete="off"
                />
              </div>

              <div className="field">
                <label htmlFor="key-openrouter">
                  OpenRouter (1 chave → ChatGPT, Claude, Grok, Perplexity + Llama :free) ·{' '}
                  <a
                    href="https://openrouter.ai/keys"
                    target="_blank"
                    rel="noreferrer"
                    style={{ color: 'var(--brand)' }}
                  >
                    Gerar chave grátis
                  </a>
                </label>
                <input
                  id="key-openrouter"
                  type="password"
                  placeholder="sk-or-v1-..."
                  value={keysDraft.openrouter}
                  onChange={(e) => setKeysDraft((k) => ({ ...k, openrouter: e.target.value }))}
                  autoComplete="off"
                />
              </div>

              <div className="field">
                <label htmlFor="key-groq">
                  Groq (Llama 3.3 70B ultrarrápido — Plano Grátis) ·{' '}
                  <a
                    href="https://console.groq.com/keys"
                    target="_blank"
                    rel="noreferrer"
                    style={{ color: 'var(--brand)' }}
                  >
                    Gerar chave grátis
                  </a>
                </label>
                <input
                  id="key-groq"
                  type="password"
                  placeholder="gsk_..."
                  value={keysDraft.groq}
                  onChange={(e) => setKeysDraft((k) => ({ ...k, groq: e.target.value }))}
                  autoComplete="off"
                />
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setIsApiModalOpen(false)}
                >
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  Salvar chaves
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
