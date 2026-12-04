import { useState } from 'react';
import { X } from 'lucide-react';
import type { EvalCase, EvalCategory } from '../types/eval';

interface CustomCaseModalProps {
  onAdd: (evalCase: EvalCase) => void;
  onClose: () => void;
}

export function CustomCaseModal({ onAdd, onClose }: CustomCaseModalProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<EvalCategory>('reasoning');
  const [prompt, setPrompt] = useState('');
  const [expectedReference, setExpectedReference] = useState('');
  const [mustIncludeRaw, setMustIncludeRaw] = useState('');
  const [maxWords, setMaxWords] = useState('');
  const [requireJson, setRequireJson] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !prompt.trim()) return;

    const mustInclude = mustIncludeRaw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    onAdd({
      id: `custom-${Date.now()}`,
      title: title.trim(),
      category,
      prompt: prompt.trim(),
      expectedReference: expectedReference.trim() || mustInclude.join(' '),
      mustInclude,
      requireJson,
      maxWords: maxWords ? Number(maxWords) : undefined,
    });
    onClose();
  };

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card" role="dialog" aria-modal="true" aria-labelledby="custom-case-title">
        <div className="panel-head" style={{ marginBottom: 14 }}>
          <h2 id="custom-case-title" className="panel-title">
            Novo Desafio de Avaliação (Eval Case)
          </h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Fechar">
            <X size={17} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="form-stack">
          <div className="field">
            <label htmlFor="cc-title">Título do desafio</label>
            <input
              id="cc-title"
              type="text"
              placeholder="Ex.: Classificar sentimento de review"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="cc-cat">Categoria</label>
            <select
              id="cc-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value as EvalCategory)}
            >
              <option value="reasoning">Raciocínio</option>
              <option value="json">Extração JSON</option>
              <option value="summary">Resumo com restrição</option>
              <option value="code">Código</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="cc-prompt">Prompt enviado a todos os modelos</label>
            <textarea
              id="cc-prompt"
              rows={3}
              placeholder="Escreva o desafio exato..."
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="cc-ref">Resposta de referência (para Token F1 e Juiz)</label>
            <textarea
              id="cc-ref"
              rows={2}
              placeholder="Resposta ideal esperada..."
              value={expectedReference}
              onChange={(e) => setExpectedReference(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="cc-kw">Termos obrigatórios (separados por vírgula)</label>
            <input
              id="cc-kw"
              type="text"
              placeholder="Ex.: positivo, entrega, 5 estrelas"
              value={mustIncludeRaw}
              onChange={(e) => setMustIncludeRaw(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
            <div className="field" style={{ maxWidth: 160 }}>
              <label htmlFor="cc-maxw">Limite de palavras (opcional)</label>
              <input
                id="cc-maxw"
                type="number"
                min={5}
                placeholder="Ex.: 40"
                value={maxWords}
                onChange={(e) => setMaxWords(e.target.value)}
              />
            </div>

            <label className="checkbox-label" style={{ marginTop: 16 }}>
              <input
                type="checkbox"
                checked={requireJson}
                onChange={(e) => setRequireJson(e.target.checked)}
              />
              Exigir JSON válido
            </label>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary">
              Adicionar à suíte
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
