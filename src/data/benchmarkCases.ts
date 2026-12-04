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

export const DEMO_OUTPUTS: Record<
  string,
  Record<string, { output: string; latencyMs: number; inputTokens: number; outputTokens: number }>
> = {
  'gemini-3.8-flash': {
    'case-json-extract': {
      output: '{"cliente": "Camila Souza", "valor_total": 489.9, "status": "atrasado", "urgente": true}',
      latencyMs: 610,
      inputTokens: 96,
      outputTokens: 34,
    },
    'case-reasoning': {
      output:
        'Entrada: 200.000 × 500 = 100M tokens ($50). Saída: 200.000 × 200 = 40M tokens ($80). Total mensal: $130. Os tokens de saída custam mais ($80 vs $50).',
      latencyMs: 840,
      inputTokens: 88,
      outputTokens: 52,
    },
    'case-summary': {
      output:
        'Evals automatizados detectam regressão de qualidade antes do deploy, permitindo validar precisão, latência e custo de novos prompts com segurança em produção.',
      latencyMs: 590,
      inputTokens: 64,
      outputTokens: 31,
    },
    'case-code': {
      output:
        '```ts\nexport function safeDivide(a: number, b: number): number | null {\n  if (!Number.isFinite(a) || !Number.isFinite(b) || b === 0) {\n    return null;\n  }\n  return a / b;\n}\n```',
      latencyMs: 690,
      inputTokens: 78,
      outputTokens: 48,
    },
  },
  'gemini-3.5-flash-lite': {
    'case-json-extract': {
      output:
        'Aqui está o JSON solicitado:\n{"cliente": "Camila Souza", "valor_total": "489,90", "status": "atrasado", "urgente": true}',
      latencyMs: 255,
      inputTokens: 96,
      outputTokens: 41,
    },
    'case-reasoning': {
      output: 'Entrada custa $50 e saída custa $80, totalizando $130 por mês. A saída custa mais.',
      latencyMs: 290,
      inputTokens: 88,
      outputTokens: 26,
    },
    'case-summary': {
      output:
        'Evals automatizados são essenciais porque ajudam engenheiros a identificar qualquer regressão de desempenho, monitorando continuamente a latência das chamadas, o custo operacional por milhão de tokens e a consistência geral das respostas geradas antes de liberar mudanças para usuários reais.',
      latencyMs: 235,
      inputTokens: 64,
      outputTokens: 54,
    },
    'case-code': {
      output:
        '```ts\nfunction safeDivide(a: number, b: number): number | null {\n  if (b === 0) return null;\n  return a / b;\n}\n```',
      latencyMs: 240,
      inputTokens: 78,
      outputTokens: 29,
    },
  },
  'openai-gpt-4o-mini': {
    'case-json-extract': {
      output: '{"cliente": "Camila Souza", "valor_total": 489.9, "status": "atrasado", "urgente": true}',
      latencyMs: 740,
      inputTokens: 98,
      outputTokens: 33,
    },
    'case-reasoning': {
      output:
        'Entrada: 100M tokens ($50). Saída: 40M tokens ($80). Custo mensal total: $130. Os tokens de saída custam mais.',
      latencyMs: 810,
      inputTokens: 90,
      outputTokens: 38,
    },
    'case-summary': {
      output:
        'Evals automatizados evitam regressão ao validar prompts antes da produção, equilibrando precisão, latência e custo de forma mensurável.',
      latencyMs: 680,
      inputTokens: 66,
      outputTokens: 29,
    },
    'case-code': {
      output:
        '```ts\nexport function safeDivide(a: number, b: number): number | null {\n  if (!Number.isFinite(a) || !Number.isFinite(b) || b === 0) return null;\n  return a / b;\n}\n```',
      latencyMs: 720,
      inputTokens: 80,
      outputTokens: 44,
    },
  },
  'anthropic-claude-haiku': {
    'case-json-extract': {
      output: '{"cliente": "Camila Souza", "valor_total": 489.9, "status": "atrasado", "urgente": true}',
      latencyMs: 790,
      inputTokens: 97,
      outputTokens: 34,
    },
    'case-reasoning': {
      output:
        'Entrada: 100M tokens = $50. Saída: 40M tokens = $80. Total mensal: $130. A saída custa mais por ter tarifa 4× maior.',
      latencyMs: 880,
      inputTokens: 89,
      outputTokens: 43,
    },
    'case-summary': {
      output:
        'Evals automatizados previnem regressão ao testar prompts sistematicamente, garantindo qualidade consistente, menor latência e controle de custo antes de ir para produção.',
      latencyMs: 710,
      inputTokens: 65,
      outputTokens: 30,
    },
    'case-code': {
      output:
        '```ts\nexport function safeDivide(a: number, b: number): number | null {\n  if (!Number.isFinite(a) || !Number.isFinite(b) || b === 0) {\n    return null;\n  }\n  return a / b;\n}\n```',
      latencyMs: 760,
      inputTokens: 79,
      outputTokens: 46,
    },
  },
  'xai-grok-3-mini': {
    'case-json-extract': {
      output: '{"cliente": "Camila Souza", "valor_total": 489.9, "status": "atrasado", "urgente": true}',
      latencyMs: 670,
      inputTokens: 96,
      outputTokens: 34,
    },
    'case-reasoning': {
      output:
        'Entrada: $50 (100M tokens). Saída: $80 (40M tokens). Custo total: $130/mês. A saída custa mais.',
      latencyMs: 730,
      inputTokens: 88,
      outputTokens: 34,
    },
    'case-summary': {
      output:
        'Evals automatizados barram regressão antes do deploy, medindo precisão, latência e custo de novos prompts em cenários reais.',
      latencyMs: 620,
      inputTokens: 64,
      outputTokens: 27,
    },
    'case-code': {
      output:
        '```ts\nfunction safeDivide(a: number, b: number): number | null {\n  if (!Number.isFinite(a) || !Number.isFinite(b) || b === 0) return null;\n  return a / b;\n}\n```',
      latencyMs: 650,
      inputTokens: 78,
      outputTokens: 41,
    },
  },
  'perplexity-sonar': {
    'case-json-extract': {
      output: '{"cliente": "Camila Souza", "valor_total": 489.9, "status": "atrasado", "urgente": true}',
      latencyMs: 1120,
      inputTokens: 96,
      outputTokens: 36,
    },
    'case-reasoning': {
      output:
        'O custo de entrada é $50 e o de saída é $80, somando $130 por mês. A saída representa o maior custo.',
      latencyMs: 1280,
      inputTokens: 88,
      outputTokens: 39,
    },
    'case-summary': {
      output:
        'Equipes utilizam Evals automatizados para evitar regressão de respostas, comparando qualidade, latência e custo de novos prompts antes da publicação em produção.',
      latencyMs: 1090,
      inputTokens: 64,
      outputTokens: 31,
    },
    'case-code': {
      output:
        '```ts\nexport function safeDivide(a: number, b: number): number | null {\n  if (!Number.isFinite(a) || !Number.isFinite(b) || b === 0) return null;\n  return a / b;\n}\n```',
      latencyMs: 1150,
      inputTokens: 78,
      outputTokens: 43,
    },
  },
  'openrouter-llama-free': {
    'case-json-extract': {
      output: '{"cliente": "Camila Souza", "valor_total": 489.9, "status": "atrasado", "urgente": true}',
      latencyMs: 920,
      inputTokens: 96,
      outputTokens: 35,
    },
    'case-reasoning': {
      output:
        'Entrada: 100M tokens = $50. Saída: 40M tokens = $80. Total mensal: $130. Os tokens de saída custam mais.',
      latencyMs: 1040,
      inputTokens: 88,
      outputTokens: 37,
    },
    'case-summary': {
      output:
        'Evals automatizados evitam regressão ao testar prompts antes da produção, monitorando qualidade, latência e custo de forma contínua.',
      latencyMs: 880,
      inputTokens: 64,
      outputTokens: 28,
    },
    'case-code': {
      output:
        '```ts\nexport function safeDivide(a: number, b: number): number | null {\n  if (!Number.isFinite(a) || !Number.isFinite(b) || b === 0) return null;\n  return a / b;\n}\n```',
      latencyMs: 940,
      inputTokens: 78,
      outputTokens: 44,
    },
  },
  'groq-llama-70b': {
    'case-json-extract': {
      output: '{"cliente": "Camila Souza", "valor_total": 489.9, "status": "atrasado", "urgente": true}',
      latencyMs: 185,
      inputTokens: 96,
      outputTokens: 34,
    },
    'case-reasoning': {
      output:
        'Entrada: $50 (100M tokens). Saída: $80 (40M tokens). Custo mensal total: $130. A saída custa mais.',
      latencyMs: 210,
      inputTokens: 88,
      outputTokens: 35,
    },
    'case-summary': {
      output:
        'Evals automatizados previnem regressão ao validar novos prompts antes da produção, equilibrando precisão, latência e custo.',
      latencyMs: 170,
      inputTokens: 64,
      outputTokens: 26,
    },
    'case-code': {
      output:
        '```ts\nexport function safeDivide(a: number, b: number): number | null {\n  if (!Number.isFinite(a) || !Number.isFinite(b) || b === 0) return null;\n  return a / b;\n}\n```',
      latencyMs: 195,
      inputTokens: 78,
      outputTokens: 43,
    },
  },
};
