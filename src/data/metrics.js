// Definições de métricas, categorias, pesos de Overall e Impressão Digital — fut.salv.es

export const POSITIONS = [
  { id: 'GOL', label: 'Goleiro', short: 'GOL', color: '#f59e0b' },
  { id: 'ZAG', label: 'Zagueiro', short: 'ZAG', color: '#3b82f6' },
  { id: 'LAT', label: 'Lateral', short: 'LAT', color: '#06b6d4' },
  { id: 'VOL', label: 'Volante', short: 'VOL', color: '#8b5cf6' },
  { id: 'MEI', label: 'Meia', short: 'MEI', color: '#ec4899' },
  { id: 'PON', label: 'Ponta', short: 'PON', color: '#10b981' },
  { id: 'ATA', label: 'Centroavante', short: 'ATA', color: '#ef4444' },
]

export const POSITION_MAP = Object.fromEntries(POSITIONS.map((p) => [p.id, p]))

export const LEAGUES = [
  'Brasileirão Série A',
  'Brasileirão Série B',
  'Premier League',
  'La Liga',
  'Liga Argentina',
]

/**
 * 27 métricas disponíveis para todos os jogadores.
 * - isRate: true significa percentual/taxa (não é dividido por 90 minutos).
 * - invert: true significa menor valor é melhor (ex: faltas cometidas).
 */
export const METRICS = [
  // ATAQUE (7)
  { key: 'gols', label: 'Gols', short: 'Gols', category: 'Ataque', unit: '', decimals: 0, isRate: false, per90Decimals: 2 },
  { key: 'xg', label: 'Gols Esperados (xG)', short: 'xG', category: 'Ataque', unit: '', decimals: 1, isRate: false, per90Decimals: 2 },
  { key: 'finalizacoes', label: 'Finalizações', short: 'Fin.', category: 'Ataque', unit: '', decimals: 0, isRate: false, per90Decimals: 2 },
  { key: 'finalizacoesNoAlvo', label: 'Finalizações no Alvo', short: 'Fin. Alvo', category: 'Ataque', unit: '', decimals: 0, isRate: false, per90Decimals: 2 },
  { key: 'toquesNaArea', label: 'Toques na Área', short: 'Toques Área', category: 'Ataque', unit: '', decimals: 0, isRate: false, per90Decimals: 2 },
  { key: 'conversaoPct', label: 'Conversão de Chutes', short: 'Conv. %', category: 'Ataque', unit: '%', decimals: 1, isRate: true, per90Decimals: 1 },
  { key: 'acoesOfensivas', label: 'Ações de Chute Criadas', short: 'SCA', category: 'Ataque', unit: '', decimals: 0, isRate: false, per90Decimals: 2 },

  // CRIAÇÃO (7)
  { key: 'assistencias', label: 'Assistências', short: 'Ast.', category: 'Criação', unit: '', decimals: 0, isRate: false, per90Decimals: 2 },
  { key: 'xa', label: 'Assistências Esperadas (xA)', short: 'xA', category: 'Criação', unit: '', decimals: 1, isRate: false, per90Decimals: 2 },
  { key: 'chancesCriadas', label: 'Chances Criadas', short: 'Chances Cr.', category: 'Criação', unit: '', decimals: 0, isRate: false, per90Decimals: 2 },
  { key: 'grandesChancesCriadas', label: 'Grandes Chances Criadas', short: 'G. Chances', category: 'Criação', unit: '', decimals: 0, isRate: false, per90Decimals: 2 },
  { key: 'passesProgressivos', label: 'Passes Progressivos', short: 'Passes Prog.', category: 'Criação', unit: '', decimals: 0, isRate: false, per90Decimals: 2 },
  { key: 'acertoPassePct', label: 'Acerto de Passe', short: 'Passe %', category: 'Criação', unit: '%', decimals: 1, isRate: true, per90Decimals: 1 },
  { key: 'cruzamentosCertos', label: 'Cruzamentos Certos', short: 'Cruzamentos', category: 'Criação', unit: '', decimals: 0, isRate: false, per90Decimals: 2 },

  // POSSE & CONDUÇÃO (3)
  { key: 'driblesCertos', label: 'Dribles Certos', short: 'Dribles', category: 'Criação', unit: '', decimals: 0, isRate: false, per90Decimals: 2 },
  { key: 'acertoDriblePct', label: 'Acerto de Drible', short: 'Drible %', category: 'Criação', unit: '%', decimals: 1, isRate: true, per90Decimals: 1 },
  { key: 'conducoesProgressivas', label: 'Conduções Progressivas', short: 'Cond. Prog.', category: 'Criação', unit: '', decimals: 0, isRate: false, per90Decimals: 2 },

  // DEFESA (8)
  { key: 'desarmes', label: 'Desarmes', short: 'Desarmes', category: 'Defesa', unit: '', decimals: 0, isRate: false, per90Decimals: 2 },
  { key: 'interceptacoes', label: 'Interceptações', short: 'Intercep.', category: 'Defesa', unit: '', decimals: 0, isRate: false, per90Decimals: 2 },
  { key: 'duelosAereosPct', label: 'Duelos Aéreos Ganhos', short: 'Aéreo %', category: 'Defesa', unit: '%', decimals: 1, isRate: true, per90Decimals: 1 },
  { key: 'pressoes', label: 'Pressões', short: 'Pressões', category: 'Defesa', unit: '', decimals: 0, isRate: false, per90Decimals: 2 },
  { key: 'recuperacoes', label: 'Recuperações de Bola', short: 'Recup.', category: 'Defesa', unit: '', decimals: 0, isRate: false, per90Decimals: 2 },
  { key: 'bloqueios', label: 'Bloqueios', short: 'Bloqueios', category: 'Defesa', unit: '', decimals: 0, isRate: false, per90Decimals: 2 },
  { key: 'rebatidas', label: 'Rebatidas / Cortes', short: 'Cortes', category: 'Defesa', unit: '', decimals: 0, isRate: false, per90Decimals: 2 },
  { key: 'faltasCometidas', label: 'Faltas Cometidas', short: 'Faltas', category: 'Defesa', unit: '', decimals: 0, isRate: false, per90Decimals: 2, invert: true },

  // GOLEIROS (3)
  { key: 'defesasTotais', label: 'Defesas Totais', short: 'Defesas', category: 'Goleiro', unit: '', decimals: 0, isRate: false, per90Decimals: 2 },
  { key: 'defesasDificeis', label: 'Defesas Difíceis', short: 'Def. Difíceis', category: 'Goleiro', unit: '', decimals: 0, isRate: false, per90Decimals: 2 },
  { key: 'golsEvitados', label: 'Gols Evitados (PSxG-GA)', short: 'Gols Evit.', category: 'Goleiro', unit: '', decimals: 1, isRate: false, per90Decimals: 2 },
  { key: 'aproveitamentoDefesaPct', label: '% de Defesas', short: 'Defesa %', category: 'Goleiro', unit: '%', decimals: 1, isRate: true, per90Decimals: 1 },
]

export const METRIC_MAP = Object.fromEntries(METRICS.map((m) => [m.key, m]))

export const OUTFIELD_METRICS = METRICS.filter((m) => m.category !== 'Goleiro')
export const GK_METRICS = METRICS.filter(
  (m) => m.category === 'Goleiro' || ['acertoPassePct', 'passesProgressivos', 'duelosAereosPct', 'rebatidas', 'recuperacoes', 'faltasCometidas'].includes(m.key)
)

/**
 * 15 indicadores da Impressão Digital divididos em 3 blocos (Ataque, Criação, Defesa)
 */
export const FINGERPRINT_OUTFIELD = {
  Ataque: ['gols', 'xg', 'finalizacoes', 'finalizacoesNoAlvo', 'toquesNaArea'],
  Criação: ['assistencias', 'xa', 'chancesCriadas', 'driblesCertos', 'passesProgressivos'],
  Defesa: ['desarmes', 'interceptacoes', 'duelosAereosPct', 'pressoes', 'recuperacoes'],
}

export const FINGERPRINT_GK = {
  Ataque: ['acertoPassePct', 'passesProgressivos', 'conducoesProgressivas', 'recuperacoes', 'rebatidas'],
  Criação: ['defesasTotais', 'defesasDificeis', 'aproveitamentoDefesaPct', 'golsEvitados', 'duelosAereosPct'],
  Defesa: ['desarmes', 'interceptacoes', 'bloqueios', 'rebatidas', 'faltasCometidas'],
}

/**
 * Métricas padrão para o gráfico de Radar no Comparar
 */
export const RADAR_METRICS_BY_POSITION = {
  GOL: ['defesasTotais', 'defesasDificeis', 'aproveitamentoDefesaPct', 'golsEvitados', 'acertoPassePct', 'passesProgressivos'],
  ZAG: ['desarmes', 'interceptacoes', 'duelosAereosPct', 'bloqueios', 'passesProgressivos', 'acertoPassePct'],
  LAT: ['chancesCriadas', 'cruzamentosCertos', 'driblesCertos', 'passesProgressivos', 'desarmes', 'interceptacoes'],
  VOL: ['desarmes', 'interceptacoes', 'recuperacoes', 'pressoes', 'passesProgressivos', 'acertoPassePct'],
  MEI: ['assistencias', 'xa', 'chancesCriadas', 'passesProgressivos', 'driblesCertos', 'pressoes'],
  PON: ['gols', 'xg', 'assistencias', 'driblesCertos', 'chancesCriadas', 'toquesNaArea'],
  ATA: ['gols', 'xg', 'finalizacoesNoAlvo', 'toquesNaArea', 'duelosAereosPct', 'acoesOfensivas'],
}

/**
 * Pesos para cálculo dinâmico do Overall (0-99) por posição
 */
export const OVERALL_WEIGHTS = {
  GOL: {
    defesasDificeis: 0.25,
    golsEvitados: 0.25,
    aproveitamentoDefesaPct: 0.20,
    defesasTotais: 0.12,
    acertoPassePct: 0.10,
    passesProgressivos: 0.08,
  },
  ZAG: {
    duelosAereosPct: 0.18,
    desarmes: 0.18,
    interceptacoes: 0.18,
    bloqueios: 0.12,
    rebatidas: 0.10,
    acertoPassePct: 0.12,
    passesProgressivos: 0.12,
  },
  LAT: {
    desarmes: 0.16,
    interceptacoes: 0.12,
    cruzamentosCertos: 0.15,
    passesProgressivos: 0.16,
    chancesCriadas: 0.14,
    driblesCertos: 0.12,
    pressoes: 0.15,
  },
  VOL: {
    desarmes: 0.18,
    interceptacoes: 0.16,
    recuperacoes: 0.16,
    pressoes: 0.14,
    passesProgressivos: 0.18,
    acertoPassePct: 0.18,
  },
  MEI: {
    chancesCriadas: 0.20,
    xa: 0.16,
    assistencias: 0.14,
    passesProgressivos: 0.18,
    driblesCertos: 0.12,
    gols: 0.10,
    pressoes: 0.10,
  },
  PON: {
    gols: 0.16,
    xg: 0.14,
    driblesCertos: 0.18,
    chancesCriadas: 0.16,
    assistencias: 0.12,
    toquesNaArea: 0.12,
    acoesOfensivas: 0.12,
  },
  ATA: {
    gols: 0.26,
    xg: 0.22,
    finalizacoesNoAlvo: 0.14,
    toquesNaArea: 0.14,
    conversaoPct: 0.08,
    duelosAereosPct: 0.08,
    assistencias: 0.08,
  },
}

/**
 * Métricas padrão para Pontos Fortes / Atenção (sem métricas de goleiro para linha e vice-versa)
 */
export function getRelevantMetricsForPosition(posicao) {
  if (posicao === 'GOL') return GK_METRICS
  return OUTFIELD_METRICS
}

export function getFingerprintForPosition(posicao) {
  return posicao === 'GOL' ? FINGERPRINT_GK : FINGERPRINT_OUTFIELD
}
