# EvalBench — Sistema de Avaliação & Benchmark de Modelos de IA (LLM Evals)

Plataforma interativa em **React + TypeScript + Vite** construída para **testar, comparar e medir** a qualidade, o custo e a latência de diferentes modelos de IA executando exatamente os mesmos desafios.

**Live Demo:** https://marques-tech.github.io/eval-bench/

---

## O que este projeto demonstra na prática (AI Engineering)

1. **Avaliadores Determinísticos (Code-based Evals)** (`src/engine/metrics.ts`):
   - **JSON Validity & Schema Keys:** verifica se a resposta é JSON estrito válido e se contém todas as chaves esperadas.
   - **Keyword Coverage:** mede cobertura de termos obrigatórios (normalizando acentos e caixa).
   - **Constraint Adherence:** valida cumprimento de limites objetivos (ex.: máximo de palavras).
   - **Token F1 Score:** calcula precisão/revocação léxica comparando a saída do modelo com uma resposta de referência.
2. **LLM-as-a-Judge** (`src/engine/runner.ts`):
   - No modo API Real, o modelo `gemini-3.8-flash` atua como juiz estruturado, pontuando cada resposta em **Precisão (0–5)**, **Aderência (0–5)** e **Clareza (0–5)** com justificativa em JSON.
   - No modo Demo (zero setup), um avaliador de rubrica transparente permite testar todo o fluxo sem precisar de API key.
3. **Observabilidade de Custo & Latência:**
   - Mede latência real (`ms`, média e **P95**), tokens de entrada/saída (`usageMetadata`) e projeta o **custo por 1.000 requisições (USD)**.
   - Gráfico de **Fronteira Qualidade × Latência** (Pareto) + gráfico de **Custo por 1k chamadas** + **Comparação Lado a Lado** por desafio + exportação do relatório em JSON.
4. **Suíte Customizável:**
   - Já vem com 4 desafios clássicos (Extração JSON, Raciocínio de Custo, Resumo com Restrição e Código TypeScript) e permite criar novos desafios customizados direto na interface.
5. **Testes Unitários & CI/CD:**
   - Cobertura do motor de métricas com **Vitest** (`npm test`) e deploy automático via **GitHub Actions** para o **GitHub Pages**.

## Como rodar localmente

```bash
git clone https://github.com/marques-tech/eval-bench.git
cd eval-bench
npm install
npm test
npm run dev
```
