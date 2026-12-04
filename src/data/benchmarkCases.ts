import type { EvalCase } from '../types/eval';

export const DEFAULT_EVAL_CASES: EvalCase[] = [
  {
    id: 'case-json-extract',
    title: 'Extração Estruturada (JSON)',
    category: 'json',
    prompt:
      'Extraia os dados do pedido abaixo e responda APENAS com um JSON válido contendo as chaves "cliente", "valor_total" (número), "status" e "urgente" (booleano): "Oi, aqui é a Camila Souza. Meu pedido de R$ 489,90 está atrasado há 5 dias e preciso dele com urgência antes de sexta."',
    expectedReference:
      '{"cliente": "Camila Souza", "valor_total": 489.9, "status": "atrasado", "urgente": true}',
    mustInclude: ['Camila Souza', '489.9', 'atrasado', 'true'],
    requireJson: true,
    requiredJsonKeys: ['cliente', 'valor_total', 'status', 'urgente'],
  },
  {
    id: 'case-reasoning',
    title: 'Raciocínio & Custo de API',
    category: 'reasoning',
    prompt:
      'Um sistema faz 200.000 chamadas por mês. Cada chamada usa 500 tokens de entrada ($0.50 por 1M) e 200 tokens de saída ($2.00 por 1M). Calcule o custo mensal total em dólares e diga em 1 frase curta qual parte (entrada ou saída) custa mais.',
    expectedReference:
      'Entrada: 100M tokens = $50. Saída: 40M tokens = $80. Custo mensal total: $130. Os tokens de saída custam mais.',
    mustInclude: ['130', '50', '80', 'saída'],
    maxWords: 70,
  },
  {
    id: 'case-summary',
    title: 'Resumo com Restrição de Tamanho',
    category: 'summary',
    prompt:
      'Resuma em NO MÁXIMO 35 palavras por que equipes de IA usam Evals automatizados antes de subir um novo prompt para produção. Inclua as palavras "regressão", "latência" e "custo".',
    expectedReference:
      'Evals automatizados evitam regressão de qualidade ao testar novos prompts em cenários reais, medindo precisão, latência e custo antes do deploy em produção.',
    mustInclude: ['regressão', 'latência', 'custo'],
    maxWords: 35,
  },
  {
    id: 'case-code',
    title: 'Código TypeScript Seguro',
    category: 'code',
    prompt:
      'Escreva uma função TypeScript chamada `safeDivide(a: number, b: number): number | null` que retorne `null` quando `b === 0` ou algum argumento não for finito (`Number.isFinite`), caso contrário retorne `a / b`. Responda de forma direta.',
    expectedReference:
      'export function safeDivide(a: number, b: number): number | null { if (!Number.isFinite(a) || !Number.isFinite(b) || b === 0) return null; return a / b; }',
    mustInclude: ['safeDivide', 'Number.isFinite', 'null', 'b === 0'],
  },
];

// Realistic demo responses per model & case so recruiters/students can run full evals with 0 setup
export const DEMO_OUTPUTS: Record<
  string,
  Record<string, { output: string; latencyMs: number; inputTokens: number; outputTokens: number }>
> = {
  'gemini-3.8-flash': {
    'case-json-extract': {
      output: '{"cliente": "Camila Souza", "valor_total": 489.9, "status": "atrasado", "urgente": true}',
      latencyMs: 640,
      inputTokens: 96,
      outputTokens: 34,
    },
    'case-reasoning': {
      output:
        'Entrada: 200.000 × 500 = 100M tokens ($50). Saída: 200.000 × 200 = 40M tokens ($80). Total mensal: $130. Os tokens de saída custam mais ($80 vs $50).',
      latencyMs: 890,
      inputTokens: 88,
      outputTokens: 52,
    },
    'case-summary': {
      output:
        'Evals automatizados detectam regressão de qualidade antes do deploy, permitindo validar precisão, latência e custo de novos prompts com segurança em produção.',
      latencyMs: 610,
      inputTokens: 64,
      outputTokens: 31,
    },
    'case-code': {
      output:
        '```ts\nexport function safeDivide(a: number, b: number): number | null {\n  if (!Number.isFinite(a) || !Number.isFinite(b) || b === 0) {\n    return null;\n  }\n  return a / b;\n}\n```',
      latencyMs: 720,
      inputTokens: 78,
      outputTokens: 48,
    },
  },
  'gemini-3.6-flash': {
    'case-json-extract': {
      output: '{"cliente": "Camila Souza", "valor_total": 489.90, "status": "atrasado", "urgente": true}',
      latencyMs: 510,
      inputTokens: 96,
      outputTokens: 36,
    },
    'case-reasoning': {
      output:
        'Custo de entrada: $50 (100M tokens). Custo de saída: $80 (40M tokens). O custo mensal total é de $130, sendo que a saída representa a maior fatia do gasto.',
      latencyMs: 680,
      inputTokens: 88,
      outputTokens: 49,
    },
    'case-summary': {
      output:
        'Equipes usam Evals automatizados para evitar regressão ao alterar prompts, garantindo equilíbrio entre qualidade das respostas, latência aceitável e custo previsível antes de publicar em produção.',
      latencyMs: 495,
      inputTokens: 64,
      outputTokens: 38,
    },
    'case-code': {
      output:
        '```ts\nfunction safeDivide(a: number, b: number): number | null {\n  if (!Number.isFinite(a) || !Number.isFinite(b) || b === 0) return null;\n  return a / b;\n}\n```',
      latencyMs: 540,
      inputTokens: 78,
      outputTokens: 42,
    },
  },
  'gemini-3.5-flash-lite': {
    'case-json-extract': {
      output:
        'Aqui está o JSON solicitado:\n{"cliente": "Camila Souza", "valor_total": "489,90", "status": "atrasado", "urgente": true}',
      latencyMs: 265,
      inputTokens: 96,
      outputTokens: 41,
    },
    'case-reasoning': {
      output:
        'Entrada custa $50 e saída custa $80, totalizando $130 por mês. A saída custa mais.',
      latencyMs: 310,
      inputTokens: 88,
      outputTokens: 26,
    },
    'case-summary': {
      output:
        'Evals automatizados são essenciais porque ajudam engenheiros a identificar qualquer regressão de desempenho, monitorando continuamente a latência das chamadas, o custo operacional por milhão de tokens e a consistência geral das respostas geradas antes de liberar mudanças para usuários reais.',
      latencyMs: 240,
      inputTokens: 64,
      outputTokens: 54,
    },
    'case-code': {
      output:
        '```ts\nfunction safeDivide(a: number, b: number): number | null {\n  if (b === 0) return null;\n  return a / b;\n}\n```',
      latencyMs: 250,
      inputTokens: 78,
      outputTokens: 29,
    },
  },
};
