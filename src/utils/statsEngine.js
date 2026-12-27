import { METRICS, METRIC_MAP, OVERALL_WEIGHTS, getRelevantMetricsForPosition } from '../data/metrics.js'

/**
 * Retorna o valor bruto (total) ou por 90 minutos de uma métrica para um jogador.
 */
export function getMetricValue(player, metricKey, mode = 'per90') {
  const raw = Number(player?.[metricKey] ?? 0)
  const meta = METRIC_MAP[metricKey]
  if (!meta) return raw
  if (mode === 'total' || meta.isRate) return raw
  const mins = Number(player?.minutos ?? 0)
  if (mins <= 0) return 0
  return (raw / mins) * 90
}

/**
 * Formata um valor numérico de acordo com a métrica e o modo (total vs per90).
 */
export function formatMetricValue(value, metricKey, mode = 'per90') {
  const meta = METRIC_MAP[metricKey]
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—'
  const num = Number(value)
  if (!meta) return num.toFixed(1)
  if (meta.isRate) return `${num.toFixed(1)}%`
  const decimals = mode === 'total' ? meta.decimals : meta.per90Decimals
  return num.toFixed(decimals)
}

/**
 * Retorna a cor semântica (vermelho -> âmbar -> amarelo -> verde) baseada no percentil (0–100).
 */
export function getPercentileColor(pct) {
  if (pct >= 85) return { bar: '#10b981', text: 'text-emerald-400', bg: 'bg-emerald-500/15 border-emerald-500/30', badge: 'bg-emerald-500 text-slate-950' }
  if (pct >= 70) return { bar: '#34d399', text: 'text-emerald-300', bg: 'bg-emerald-500/10 border-emerald-500/25', badge: 'bg-emerald-400 text-slate-950' }
  if (pct >= 55) return { bar: '#eab308', text: 'text-yellow-400', bg: 'bg-yellow-500/15 border-yellow-500/30', badge: 'bg-yellow-400 text-slate-950' }
  if (pct >= 35) return { bar: '#f97316', text: 'text-orange-400', bg: 'bg-orange-500/15 border-orange-500/30', badge: 'bg-orange-500 text-white' }
  return { bar: '#ef4444', text: 'text-red-400', bg: 'bg-red-500/15 border-red-500/30', badge: 'bg-red-500 text-white' }
}

/**
 * Fator de dificuldade competitiva da liga (ajuste suave em pontos de Overall, SEM teto máximo).
 * A técnica e produção real do jogador comandam a nota: um fora de série em qualquer liga
 * pode atingir 90+ OVR, enquanto a dificuldade dos adversários dá um ajuste justo de contexto.
 */
export const LEAGUE_DIFFICULTY_DELTA = {
  // Elite Mundial (+4)
  'Premier League': 4,
  'UEFA Champions League': 4,
  'La Liga': 3.5,

  // Top 5 Europa (+2.5 a +3)
  'Serie A (Itália)': 3,
  'Bundesliga': 3,
  'Ligue 1': 2,
  'UEFA Europa League': 2,

  // Ligas Fortes — Referência neutra (0 a +1)
  'Brasileirão Série A': 0.5,
  'Copa Libertadores': 0.5,
  'Liga Portugal': 0.5,
  'Eredivisie (Holanda)': 0.5,
  'UEFA Conference League': 0,

  // Competitivas (-1 a -1.5)
  'Championship (Inglaterra)': -1,
  'Pro League (Bélgica)': -1,
  'Süper Lig (Turquia)': -1,
  'Liga Argentina': -1,
  'Liga MX (México)': -1.5,
  'MLS (EUA)': -1.5,
  'Saudi Pro League': -1,
  'Copa Sul-Americana': -1.5,
  'CONCACAF Champions Cup': -2,
  'AFC Champions League': -2,

  // Intermediárias / 2ªs Top (-2.5 a -3.5)
  '2. Bundesliga (Alemanha)': -2.5,
  'La Liga 2 (Espanha)': -2.5,
  'Serie B (Itália)': -2.5,
  'Ligue 2 (França)': -3,
  'J1 League (Japão)': -2.5,
  'Premiership (Escócia)': -2.5,
  'Bundesliga (Áustria)': -2.5,
  'Super League (Grécia)': -2.5,
  'Superliga (Dinamarca)': -2.5,
  'Eliteserien (Noruega)': -3,
  'Allsvenskan (Suécia)': -3,
  'Premier League (Rússia)': -2.5,
  'Liga BetPlay (Colômbia)': -3,
  'Campeonato Paulista': -2.5,
  'Campeonato Carioca': -2.5,

  // Série B Brasil / Ligas Regionais (-4)
  'Brasileirão Série B': -4,
  'Primera División (Chile)': -3.5,
  'LigaPro (Equador)': -3.5,
  'Liga 1 (Peru)': -4,
  'Primera División (Paraguai)': -4,
  'Eerste Divisie (Holanda)': -4,
  'League One (Inglaterra)': -4,
  'Super League (China)': -4,
  'A-League (Austrália)': -4,
  'Premier Division (África do Sul)': -4,
  'Primera Nacional (Argentina)': -4.5,
  'USL Championship (EUA)': -4.5,

  // 3ª/4ª divisões (-5.5)
  'League Two (Inglaterra)': -5.5,
  'Championship (Escócia)': -5.5,
  'Indian Super League': -5.5,
}

export function getLeagueDifficultyDelta(liga) {
  return LEAGUE_DIFFICULTY_DELTA[liga] ?? -2
}

/**
 * Benchmarks técnicos absolutos (por 90' ou %) para avaliar qualidade técnica real
 * independentemente de qual liga o jogador atua.
 */
const TECH_BENCHMARKS = {
  gols: 0.75,
  xg: 0.65,
  finalizacoesNoAlvo: 1.8,
  toquesNaArea: 7.0,
  conversaoPct: 24,
  assistencias: 0.35,
  xa: 0.32,
  chancesCriadas: 2.8,
  passesProgressivos: 9.0,
  acertoPassePct: 90,
  cruzamentosCertos: 1.8,
  driblesCertos: 3.5,
  conducoesProgressivas: 5.5,
  acoesOfensivas: 4.5,
  desarmes: 3.2,
  interceptacoes: 2.0,
  duelosAereosPct: 68,
  pressoes: 11.0,
  recuperacoes: 6.5,
  bloqueios: 1.4,
  rebatidas: 5.0,
  defesasTotais: 4.0,
  defesasDificeis: 1.5,
  golsEvitados: 0.25,
  aproveitamentoDefesaPct: 80,
}

/**
 * Cor para o Overall (0–99)
 */
export function getOverallStyle(ovr) {
  if (ovr >= 88) return { gradient: 'from-emerald-400 to-cyan-400', ring: 'border-emerald-400/60', text: 'text-emerald-400', bg: 'bg-emerald-500/15' }
  if (ovr >= 80) return { gradient: 'from-cyan-400 to-blue-400', ring: 'border-cyan-400/60', text: 'text-cyan-400', bg: 'bg-cyan-500/15' }
  if (ovr >= 72) return { gradient: 'from-amber-400 to-yellow-300', ring: 'border-amber-400/60', text: 'text-amber-400', bg: 'bg-amber-500/15' }
  return { gradient: 'from-slate-300 to-slate-400', ring: 'border-slate-400/40', text: 'text-slate-300', bg: 'bg-slate-500/15' }
}

/**
 * Calcula o limite mínimo de minutos (40% do líder da mesma posição ou liga/base).
 */
export function getMinMinutesThreshold(players, { liga = 'Todas', posicao = null } = {}) {
  let pool = players
  if (liga && liga !== 'Todas') {
    const byLeague = pool.filter((p) => p.liga === liga)
    if (byLeague.length > 0) pool = byLeague
  }
  if (posicao && posicao !== 'Todas') {
    const byPos = pool.filter((p) => p.posicao === posicao)
    if (byPos.length > 0) pool = byPos
  }
  const maxMins = pool.reduce((acc, p) => Math.max(acc, Number(p.minutos || 0)), 0)
  return Math.round(maxMins * 0.4)
}

/**
 * Filtra a lista de jogadores com base nos filtros globais.
 */
export function filterPlayers(players, { liga = 'Todas', temporada = 'Todas', minFilter = '40', posicao = 'Todas' } = {}) {
  let result = players
  if (liga && liga !== 'Todas') result = result.filter((p) => p.liga === liga)
  if (temporada && temporada !== 'Todas') result = result.filter((p) => p.temporada === temporada)
  if (posicao && posicao !== 'Todas') result = result.filter((p) => p.posicao === posicao)
  if (minFilter === '40') {
    const threshold = getMinMinutesThreshold(result.length ? result : players, { liga: 'Todas', posicao: 'Todas' })
    // Por posição para justiça com reservas de cada função
    const maxByPos = {}
    for (const p of players) {
      if (liga !== 'Todas' && p.liga !== liga) continue
      if (temporada !== 'Todas' && p.temporada !== temporada) continue
      maxByPos[p.posicao] = Math.max(maxByPos[p.posicao] || 0, Number(p.minutos || 0))
    }
    result = result.filter((p) => {
      const ref = maxByPos[p.posicao] || threshold
      return Number(p.minutos || 0) >= ref * 0.4
    })
  }
  return result
}

/**
 * Calcula percentil (0 a 100) de um valor dentro de um array de números.
 */
export function computePercentileRank(value, poolValues, invert = false) {
  if (!poolValues || poolValues.length === 0) return 50
  if (poolValues.length === 1) return 50
  const val = Number(value)
  let below = 0
  let equal = 0
  for (const v of poolValues) {
    const nv = Number(v)
    if (nv < val) below++
    else if (nv === val) equal++
  }
  let pct = ((below + 0.5 * equal) / poolValues.length) * 100
  if (invert) pct = 100 - pct
  return Math.max(0, Math.min(100, Math.round(pct)))
}

/**
 * Enriquece a lista de jogadores com percentis e Overall.
 * scope: 'global' (mesma posição em todas as ligas) ou 'league' (mesma posição na liga do jogador).
 */
export function computePlayerStats(allPlayers, { mode = 'per90', scope = 'global' } = {}) {
  // Agrupar valores por posição (e opcionalmente liga)
  const groups = new Map()
  for (const p of allPlayers) {
    const key = scope === 'league' ? `${p.posicao}::${p.liga}` : p.posicao
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(p)
  }

  // Pré-computar arrays de valores por grupo e métrica
  const groupMetricValues = new Map()
  for (const [key, list] of groups.entries()) {
    const metricMap = {}
    for (const m of METRICS) {
      metricMap[m.key] = list.map((pl) => getMetricValue(pl, m.key, mode))
    }
    groupMetricValues.set(key, metricMap)
  }

  // Fallback global se um grupo de liga+posição tiver menos de 2 jogadores
  const globalMetricValues = new Map()
  for (const p of allPlayers) {
    if (!globalMetricValues.has(p.posicao)) {
      const samePos = allPlayers.filter((x) => x.posicao === p.posicao)
      const metricMap = {}
      for (const m of METRICS) {
        metricMap[m.key] = samePos.map((pl) => getMetricValue(pl, m.key, mode))
      }
      globalMetricValues.set(p.posicao, metricMap)
    }
  }

  return allPlayers.map((p) => {
    const key = scope === 'league' ? `${p.posicao}::${p.liga}` : p.posicao
    const groupSize = (groups.get(key) || []).length
    const metricArrays = scope === 'league' && groupSize >= 3 ? groupMetricValues.get(key) : globalMetricValues.get(p.posicao)

    const percentiles = {}
    const displayValues = {}
    for (const m of METRICS) {
      const val = getMetricValue(p, m.key, mode)
      displayValues[m.key] = val
      percentiles[m.key] = computePercentileRank(val, metricArrays?.[m.key] || [val], Boolean(m.invert))
    }

    // Cálculo do Overall (0 a 99):
    // 55% produção técnica absoluta (por 90') + 45% percentil na posição,
    // com confiabilidade de minutos e ajuste suave de dificuldade da liga (SEM teto máximo).
    const weights = OVERALL_WEIGHTS[p.posicao] || OVERALL_WEIGHTS.MEI
    let pctSum = 0
    let techSum = 0
    let weightTotal = 0
    for (const [mKey, w] of Object.entries(weights)) {
      pctSum += (percentiles[mKey] ?? 50) * w
      const per90Val = getMetricValue(p, mKey, 'per90')
      const bench = TECH_BENCHMARKS[mKey]
      const techNorm = bench ? Math.max(0, Math.min(115, (per90Val / bench) * 100)) : (percentiles[mKey] ?? 50)
      techSum += techNorm * w
      weightTotal += w
    }
    const pctScore = weightTotal > 0 ? pctSum / weightTotal : 50
    const techScore = weightTotal > 0 ? techSum / weightTotal : 50
    const combined = techScore * 0.55 + pctScore * 0.45

    // Confiabilidade por minutos jogados (< 800 min puxa suavemente em direção à média)
    const mins = Number(p.minutos || 0)
    const reliability = Math.min(1, mins / 800)
    const reliableScore = combined * reliability + 50 * (1 - reliability)

    // Ajuste de dificuldade da liga (sem travar potencial máximo!)
    const diffDelta = getLeagueDifficultyDelta(p.liga)
    const overall = Math.round(Math.max(45, Math.min(99, 52 + reliableScore * 0.40 + diffDelta)))

    return {
      ...p,
      percentiles,
      displayValues,
      overall,
    }
  })
}

/**
 * Calcula Top 8 Pontos Fortes e Top 6 Pontos de Atenção automaticamente.
 */
export function getStrengthsAndWeaknesses(enrichedPlayer) {
  const relevant = getRelevantMetricsForPosition(enrichedPlayer.posicao)
  const items = relevant.map((m) => ({
    ...m,
    pct: enrichedPlayer.percentiles?.[m.key] ?? 50,
    val: enrichedPlayer.displayValues?.[m.key] ?? 0,
  }))
  const sortedDesc = [...items].sort((a, b) => b.pct - a.pct)
  const strengths = sortedDesc.slice(0, 8)
  const weaknesses = [...items].sort((a, b) => a.pct - b.pct).slice(0, 6)
  return { strengths, weaknesses }
}

/**
 * Similaridade de jogadores (Gêmeo / Player Twin) usando distância euclidiana + cosseno nos percentis.
 */
export function findPlayerTwins(targetPlayer, poolPlayers, { limit = 10, samePositionOnly = false } = {}) {
  const relevant = getRelevantMetricsForPosition(targetPlayer.posicao).map((m) => m.key)
  const targetVec = relevant.map((k) => targetPlayer.percentiles?.[k] ?? 50)

  const candidates = poolPlayers.filter((p) => {
    if (p.id === targetPlayer.id) return false
    if (samePositionOnly && p.posicao !== targetPlayer.posicao) return false
    return true
  })

  const scored = candidates.map((cand) => {
    const vec = relevant.map((k) => cand.percentiles?.[k] ?? 50)
    // Distância euclidiana normalizada (máximo teórico = sqrt(N * 100^2))
    let sumSq = 0
    let dot = 0
    let magA = 0
    let magB = 0
    for (let i = 0; i < relevant.length; i++) {
      const a = targetVec[i]
      const b = vec[i]
      sumSq += (a - b) ** 2
      dot += a * b
      magA += a * a
      magB += b * b
    }
    const maxDist = Math.sqrt(relevant.length * 100 * 100)
    const eucSim = 1 - Math.sqrt(sumSq) / maxDist
    const cosSim = magA > 0 && magB > 0 ? dot / (Math.sqrt(magA) * Math.sqrt(magB)) : 0
    // Combinação balanceada (65% euclidiana + 35% cosseno)
    const similarity = Math.max(0, Math.min(99.9, (eucSim * 0.65 + cosSim * 0.35) * 100))
    return { player: cand, similarity: Number(similarity.toFixed(1)), eucSim: Number((eucSim * 100).toFixed(1)), cosSim: Number((cosSim * 100).toFixed(1)) }
  })

  return scored.sort((a, b) => b.similarity - a.similarity).slice(0, limit)
}

/**
 * Encontra combinações de métricas onde apenas 1 jogador da base atinge o patamar (aba "Único").
 */
export function findUniquePlayers(enrichedPlayers, mode = 'per90') {
  const candidates = [
    ['gols', 'assistencias', 'driblesCertos'],
    ['gols', 'pressoes', 'duelosAereosPct'],
    ['passesProgressivos', 'desarmes', 'chancesCriadas'],
    ['xg', 'xa', 'recuperacoes'],
    ['driblesCertos', 'desarmes', 'passesProgressivos'],
    ['finalizacoesNoAlvo', 'chancesCriadas', 'interceptacoes'],
    ['cruzamentosCertos', 'desarmes', 'conducoesProgressivas'],
    ['bloqueios', 'passesProgressivos', 'acertoPassePct'],
    ['duelosAereosPct', 'gols', 'rebatidas'],
    ['gols', 'driblesCertos', 'interceptacoes'],
    ['defesasDificeis', 'acertoPassePct', 'passesProgressivos'],
  ]

  const thresholds = [85, 80, 75, 70]
  const found = []
  const usedPlayers = new Set()

  for (const pctMin of thresholds) {
    for (const triple of candidates) {
      const matching = enrichedPlayers.filter((p) =>
        triple.every((k) => (p.percentiles?.[k] ?? 0) >= pctMin)
      )
      if (matching.length === 1 && !usedPlayers.has(matching[0].id)) {
        usedPlayers.add(matching[0].id)
        found.push({
          player: matching[0],
          pctMin,
          metrics: triple.map((k) => ({
            key: k,
            label: METRIC_MAP[k]?.short || k,
            fullLabel: METRIC_MAP[k]?.label || k,
            value: formatMetricValue(getMetricValue(matching[0], k, mode), k, mode),
            pct: matching[0].percentiles?.[k] ?? 0,
          })),
        })
      }
      if (found.length >= 6) return found
    }
  }
  return found
}

/**
 * Normaliza nome para busca sem acentos.
 */
export function normalizeText(str = '') {
  return String(str)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}
