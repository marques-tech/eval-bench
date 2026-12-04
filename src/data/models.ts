import type { ModelConfig } from '../types/eval';

export const BENCHMARK_MODELS: ModelConfig[] = [
  {
    id: 'gemini-3.8-flash',
    label: 'Gemini 3.8 Flash',
    tier: 'Frontier Flash',
    inputPricePer1M: 0.75,
    outputPricePer1M: 3.75,
    color: '#0F766E',
    description: 'Maior precisão em raciocínio, JSON complexo e geração de código.',
  },
  {
    id: 'gemini-3.6-flash',
    label: 'Gemini 3.6 Flash',
    tier: 'Balanced',
    inputPricePer1M: 0.50,
    outputPricePer1M: 2.50,
    color: '#D97706',
    description: 'Equilíbrio entre qualidade geral, latência e custo intermediário.',
  },
  {
    id: 'gemini-3.5-flash-lite',
    label: 'Gemini 3.5 Flash-Lite',
    tier: 'Ultra-Fast Lite',
    inputPricePer1M: 0.15,
    outputPricePer1M: 0.60,
    color: '#2563EB',
    description: 'Latência mínima e custo baixíssimo — ideal para classificação e alto volume.',
  },
];
